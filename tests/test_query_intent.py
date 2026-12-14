"""基于意图的检索只决定一次请求，不能改下一次请求的模式和召回预算。"""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from backend import config, query_intent, retrieval
from tests.support import override_config


class QueryIntentTest(unittest.TestCase):
    def test_routing(self):
        for query, scoped, intent, channel, rerank in (
            ('LM1117-3.3V', False, 'lookup', 'fts', False),
            ('VDD IO', False, 'lookup', 'fts', False),
            ('Device_ID', True, 'lookup', 'fts', False),
            ('AT+MODE', False, 'lookup', 'fts', False),
            ('MODE', True, 'lookup', 'fts', False),
            ('FB', True, 'lookup', 'fts', False),
            ('PS/SYNC', False, 'lookup', 'fts', False),
            ('power save mode', True, 'semantic', 'mixed', True),
            ('单节锂电供电，3.8V 输出，要求高效率和开关控制', False, 'semantic', 'mixed', True),
            ('TMP102 的 I2C 地址是什么', False, 'parameter', 'fts', True),
            ('供电电压范围', True, 'parameter', 'fts', True),
            ('QMC6309 VDD=3.0V VDD=4.5V VOH 对比', False, 'comparison', 'mixed', True),
            ('LM1117 和 TLV1117 输出电压', False, 'comparison', 'mixed', True),
            ('哪些器件支持长期低功耗待机？', False, 'semantic', 'mixed', True),
            ('如何确保时钟同步', True, 'semantic', 'mixed', True),
            ('3.3V', False, 'semantic', 'mixed', True),
        ):
            with self.subTest(query=query):
                resolved = query_intent.resolve(query, 'auto', None, scoped=scoped)
                self.assertEqual((resolved.intent, resolved.mode, resolved.rerank), (intent, channel, rerank))
                for forced in (True, False):
                    self.assertIs(query_intent.resolve(query, 'auto', forced, scoped=scoped).rerank, forced)
                for mode in ('fts', 'mixed', 'vector'):
                    self.assertEqual(query_intent.resolve(query, mode, None, scoped=scoped),
                                     query_intent.Strategy(mode, True))

    def test_auto_no_rerank_uses_hybrid_unless_scoped(self):
        q = 'TMP102 CR1 CR0 默认频率'
        self.assertEqual(query_intent.resolve(q, 'auto', False, scoped=False).mode, 'mixed')
        self.assertEqual(query_intent.resolve(q, 'auto', True, scoped=False).intent, 'parameter')
        self.assertEqual(query_intent.resolve(q, 'auto', False, scoped=True).mode, 'fts')

    def test_substring_honors_request_rank_not_global_rank(self):
        with override_config(substring_bonus_rank=5), patch.object(retrieval, '_substring_recall', return_value=[
                dict(file='one.pdf', page=0), dict(file='one.pdf', page=1)]):
            cands = retrieval._Candidates(60, 0)
            retrieval._channel_substring(None, 'ABC123', 10, None, None, cands, [])
            self.assertEqual(list(cands.scores.values()), [1/60, 1/61])

    def test_no_rerank_preserves_model_weight_and_display_setting_even_on_zero_hits(self):
        with override_config(substring_bonus_rank=5, display_top_width=0, page_peak_per_channel=False), \
                patch.object(retrieval, '_recall_channels'):
            diag = {}
            self.assertEqual(retrieval.search(SimpleNamespace(version=1), 'ABC123 VDD', mode='auto',
                                              rerank=False, files=['a.pdf'], diagnostics=diag), [])
        self.assertTrue(diag['tuning']['page_peak_per_channel'])
        self.assertEqual(diag['tuning']['substring_bonus_rank'], 5)
        self.assertEqual(diag['tuning']['display_top_width'], 0)
        self.assertEqual(diag['tuning']['rerank_pool'], 0)

    def test_parallel_explicit_and_auto_have_independent_cache_keys(self):
        table = SimpleNamespace(version=123)
        self.addCleanup(retrieval.reset_cache)
        retrieval.reset_cache()
        self.enterContext(override_config(query_cache_ttl=60, query_cache_size=16,
                                         rerank_pool_mult=4, rerank_pool_floor=24,
                                         page_peak_per_channel=False, substring_bonus_rank=5))
        original = config.current_overrides()

        def recall(table, query, limit, category, file, cands, degraded):
            for i in range(40):
                cands.add(dict(uid=str(i), file='QA.pdf', page=i, model_no='QA123', c_id='',
                               category='qa', md5='a' * 32, version='', text=f'QA123 VDD {i} V'), i)

        def search(mode):
            diag = {}
            retrieval.search(table, 'QA123 VDD', mode=mode, diagnostics=diag)
            return diag

        with patch.object(retrieval, '_channel_fts', side_effect=recall), \
                patch.object(retrieval, '_channel_substring'), patch.object(retrieval, '_vector_partitions') as vec, \
                patch.object(retrieval, '_call_reranker', side_effect=lambda q, docs: [1.] * len(docs)) as rank:
            with ThreadPoolExecutor(max_workers=4) as pool:
                auto, explicit, *_ = pool.map(search, ['auto', 'fts'] * 2)
            self.assertEqual(auto['strategy'], {'mode': 'fts', 'rerank': True, 'intent': 'parameter'})
            self.assertIs(auto['tuning']['page_peak_per_channel'], False)
            self.assertEqual(auto['tuning']['rerank_pool'], 16)
            self.assertNotIn('strategy', explicit)
            cached = search('auto')
            self.assertTrue(cached['cached'])
            self.assertEqual(cached['tuning'], auto['tuning'])
            self.assertTrue(search('fts')['cached'])
            self.assertEqual(sorted(len(c.args[1]) for c in rank.call_args_list), [16, 24])
            vec.assert_not_called()
        self.assertEqual(config.current_overrides(), original)

    def test_empty_exact_scope_has_no_upstream_or_vector_access(self):
        diag = {}
        with patch.object(retrieval, '_vector_partitions') as parts, patch.object(retrieval, '_post_retry') as http:
            self.assertEqual(retrieval.search(None, '自然语言问题', mode='auto', files=[], diagnostics=diag), [])
            parts.assert_not_called()
            http.assert_not_called()
        self.assertEqual(diag['counts']['returned'], 0)
        self.assertEqual(diag['strategy']['mode'], 'mixed')
