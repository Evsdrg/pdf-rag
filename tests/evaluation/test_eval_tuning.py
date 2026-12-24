"""检索评测 CLI：真实临时全文索引、同进程多次对照，不发送查询和手册。"""
from contextlib import redirect_stderr, redirect_stdout
import io
import json
from pathlib import Path
import socket
import tempfile
import unittest
from unittest.mock import patch
import lancedb
import eval_retrieval
from backend import config, ingest, retrieval
from tests.fixtures import integration


@integration
class EvalTuningTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.multiple(config, DB_PATH=str(root / 'db'), SETTINGS_FILE=root / 'settings.json',
                                         _loaded=False, _overrides={}))
        self.settings = dict(snippet_width=900, query_cache_ttl=77, page_peak_per_channel=True,
                             substring_bonus_rank=5, display_top_width=1300, rerank_pool_mult=8, rerank_pool_floor=64)
        self.original = json.dumps(self.settings).encode()
        config.SETTINGS_FILE.write_bytes(self.original)
        self.report = root / 'result.json'
        row = dict(file='test.pdf', page=2, uid='u1', category='test', md5='1' * 32, model_no='QA812',
                   c_id='', title='', version='', text='notes ' * 90 + 'supply voltage 2.75 V')
        self.table = lancedb.connect(config.DB_PATH).create_table('chunks', data=[row], schema=ingest.schema())
        ingest.ensure_fts_index(self.table)
        self.enterContext(patch.object(eval_retrieval, 'load_queries', return_value=[
            dict(query='supply voltage', expect=[row['file']], must_contain=['2.75 V'])]))
        self.network = self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('offline')))
        self.http = self.enterContext(patch.object(retrieval, '_post_retry', side_effect=AssertionError('offline')))
        self.render = retrieval._build_results
        self.enterContext(redirect_stdout(io.StringIO()))
        self.enterContext(redirect_stderr(io.StringIO()))
        self.addCleanup(retrieval.reset_cache)

    def tearDown(self):
        self.http.assert_not_called()
        self.network.assert_not_called()
        self.assertIs(retrieval._build_results, self.render)
        self.assertEqual(config.current_overrides(), self.settings)
        self.assertEqual(config.SETTINGS_FILE.read_bytes(), self.original)

    def evaluate(self, *args, rerank=False):
        argv = ['--mode', 'fts', '--json', str(self.report), *args]
        if not rerank:
            argv.append('--no-rerank')
        eval_retrieval.main(argv)
        return json.loads(self.report.read_text(encoding='utf-8'))

    def test_tuning_records_effective_values_and_timings_without_persisting(self):
        result = self.evaluate('--no-page-peak-per-channel', '--display-top-width', '0',
                               '--substring-bonus-rank', '0', '--rerank-pool-mult', '4', '--rerank-pool-floor', '24')
        self.assertEqual(result['tuning'], dict(page_peak_per_channel=False, display_top_width=0,
                                               substring_bonus_rank=0, rerank_pool_floor=24,
                                               rerank_pool_mult=4, snippet_width=900))
        self.assertEqual(result['degraded_queries'], 0)
        self.assertEqual(result['timing']['requests'], 1)
        self.assertEqual(result['timing']['upstream'], {})
        record = result['records'][0]
        self.assertEqual(record['candidates'], 1)
        self.assertEqual(result['timing']['total_ms']['p95'], round(record['search_ms'], 1))
        self.assertEqual((record['top1_page'], result['grounded_snippet_at_1']), (3, 1))
        again = self.evaluate('--page-peak-per-channel', '--display-top-width', '1200')
        self.assertEqual(again['tuning'], dict(page_peak_per_channel=True, display_top_width=1200,
                                              substring_bonus_rank=5, rerank_pool_floor=64,
                                              rerank_pool_mult=8, snippet_width=900))

    def test_auto_reports_actual_route_instead_of_assuming_reranking(self):
        with patch.object(eval_retrieval, 'load_queries', return_value=[
                dict(query='QA812', expect=['test.pdf'], must_contain=['2.75 V'])]) as load:
            result = self.evaluate('--mode', 'auto', '--dataset', 'custom.json', rerank=True)
        load.assert_called_once_with(Path('custom.json'))
        self.assertIsNone(result['rerank'])
        self.assertEqual(result['records'][0]['strategy'], dict(intent='lookup', mode='fts', rerank=False))
        self.assertEqual(result['degraded_queries'], 0)

    def test_legacy_only_changes_scoring_not_reranking_references_or_next_run(self):
        with patch.object(retrieval, '_call_reranker', return_value=[.9]) as rank:
            legacy = self.evaluate('--legacy-snippet', rerank=True)
            self.assertIs(retrieval._build_results, self.render)
            current = self.evaluate(rerank=True)
        self.assertEqual(rank.call_count, 2)
        self.assertEqual(rank.call_args_list[0], rank.call_args_list[1])
        self.assertEqual((legacy['grounded_snippet_at_1'], current['grounded_snippet_at_1']), (0, 1))
        self.assertEqual((legacy['grounded_page_at_k'], current['grounded_page_at_k']), (1, 1))
        hit, = retrieval.search(self.table, 'supply voltage', mode='fts', rerank=False)
        self.assertIn('2.75 V', hit['snippet'])
        self.assertEqual(hit['snippet_ref']['chunk_id'], 'u1')

    def test_invalid_parameters_stop_before_search_and_write(self):
        with patch.object(retrieval, 'search') as search:
            for name, value in [('--display-top-width', '3001'), ('--rerank-pool-floor', '0'),
                                ('--rerank-pool-mult', '-1'), ('--substring-bonus-rank', '61'), ('--k', '0')]:
                with self.subTest(name=name), self.assertRaises(SystemExit) as exc:
                    self.evaluate(name, value)
                self.assertEqual(exc.exception.code, 2)
            search.assert_not_called()
            self.assertFalse(self.report.exists())

    def test_failed_legacy_query_restores_configuration_and_renderer(self):
        with patch.object(retrieval, '_build_results', side_effect=RuntimeError('fixture')) as render:
            with self.assertRaisesRegex(RuntimeError, 'fixture'):
                self.evaluate('--legacy-snippet', '--display-top-width', '1200')
            self.assertIs(retrieval._build_results, render)
        self.assertFalse(self.report.exists())


if __name__ == "__main__":
    unittest.main()
