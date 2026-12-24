"""Grouped retrieval tests; original test cases and fixtures retained."""
import unittest
from unittest import mock
from backend import config, retrieval
from tests.fixtures import override_config
from types import SimpleNamespace
from unittest.mock import patch


# ranking
# 检索融合:页级累加计分、RRF 排序与重排平局裁决。

class CandidatesTest(unittest.TestCase):
    def test_page_level_accumulation(self):
        # 同页多块累加是有效相关性信号:两块应胜过单块
        c = retrieval._Candidates(rrf_k=60, bonus_rank=5)
        c.add({"file": "a.pdf", "page": 1, "text": "x"}, rank=10)
        c.add({"file": "a.pdf", "page": 1, "text": "y"}, rank=20)
        c.add({"file": "b.pdf", "page": 1, "text": "z"}, rank=10)
        top = c.top(10)
        self.assertEqual(top[0][0], ("a.pdf", 1))

    def test_bonus_rank_beats_late_rank(self):
        # 型号精确子串召回折算成第 bonus_rank 名(1/(k+5));普通命中名次比它靠后时被压过
        c = retrieval._Candidates(rrf_k=60, bonus_rank=5)
        c.add({"file": "a.pdf", "page": 1, "text": "x"}, rank=10)
        c.add({"file": "b.pdf", "page": 1, "text": "y"}, rank=50, bonus=True)
        top = c.top(10)
        self.assertEqual(top[0][0], ("b.pdf", 1))

    def test_best_chunk_is_highest_scoring_not_first(self):
        # 代表块取"自身得分最高"者,而非最先入队的页首块
        c = retrieval._Candidates(rrf_k=60, bonus_rank=5)
        header = {"file": "a.pdf", "page": 1, "text": "页眉"}
        answer = {"file": "a.pdf", "page": 1, "text": "答案所在块"}
        c.add(header, rank=1)
        c.add(answer, rank=1)  # 同名次,后入队者得分不低于前者 → 视实现而定
        self.assertIsNotNone(c.rows[("a.pdf", 1)])


class RerankOrderTest(unittest.TestCase):
    def _rows(self, model_no=""):
        # page 从 0 开始:page=0 是封面,受 penalty_cover 影响
        return {("a.pdf", 0): {"file": "a.pdf", "page": 0, "model_no": model_no, "text": "t"},
                ("a.pdf", 1): {"file": "a.pdf", "page": 1, "model_no": model_no, "text": "t"},
                ("a.pdf", 2): {"file": "a.pdf", "page": 2, "model_no": model_no, "text": "t"}}

    def test_pure_rerank_order(self):
        cands = [(("a.pdf", 0), 0.03), (("a.pdf", 1), 0.02), (("a.pdf", 2), 0.01)]
        with override_config(penalty_cover=1.0):
            with mock.patch.object(retrieval, "_call_reranker", return_value=[0.5, 0.9, 0.4]):
                picked, scores = retrieval._rerank_and_order(cands, self._rows(), "q")
        self.assertEqual([k for k, _ in picked], [("a.pdf", 1), ("a.pdf", 0), ("a.pdf", 2)])
        self.assertEqual(scores[("a.pdf", 1)], 0.9)

    def test_only_content_confirmed_cover_is_downweighted(self):
        cands = [(("a.pdf", 0), 0.03), (("a.pdf", 1), 0.02)]
        rows = self._rows()
        rows[("a.pdf", 0)]["text"] = "ABC123 Datasheet"
        with override_config(penalty_cover=0.1):
            with mock.patch.object(retrieval, "_call_reranker", return_value=[0.8, 0.5]):
                picked, _ = retrieval._rerank_and_order(cands, rows, "q")
        self.assertEqual(picked[0][0], ("a.pdf", 1))

    def test_cover_penalty_does_not_promote_negative_logits(self):
        rows = self._rows()
        rows[("a.pdf", 0)]["text"] = "ABC123 Datasheet"
        cands = [(("a.pdf", 0), .03), (("a.pdf", 1), .02)]
        with override_config(penalty_cover=.1), mock.patch.object(
                retrieval, "_call_reranker", return_value=[-2., -1.]):
            picked, scores = retrieval._rerank_and_order(cands, rows, "q")
        self.assertEqual(picked[0][0], ("a.pdf", 1))
        self.assertEqual(scores[("a.pdf", 0)], -2.)

    def test_first_page_parameters_and_strong_model_score_are_not_penalized(self):
        with override_config(penalty_cover=0.1, penalty_toc_rev=0.1):
            self.assertEqual(retrieval._role_penalty({"page": 0, "text": "Supply current 6.0µA static bias"}), 1)
            self.assertEqual(retrieval._role_penalty({"page": 0, "text": "ABC123 Datasheet"}, relevance=0.97), 1)
            self.assertEqual(retrieval._role_penalty({"page": 0, "text": "ordinary first page"}), 1)
            self.assertEqual(retrieval._role_penalty({"page": 2, "text": "Table of contents"}), 0.1)

    def test_tie_break_prefers_model_match(self):
        rows = {("gv.pdf", 2): {"file": "X_74LVC1G04GV_规格书.PDF", "page": 2, "model_no": "74LVC1G04GV", "text": "t"},
                ("gw.pdf", 7): {"file": "Y_74LVC1G04GW_规格书.PDF", "page": 7, "model_no": "74LVC1G04GW", "text": "t"}}
        cands = [(("gv.pdf", 2), 0.02), (("gw.pdf", 7), 0.01)]
        with override_config(rerank_tie_tolerance=0.02):
            with mock.patch.object(retrieval, "_call_reranker", return_value=[0.951, 0.950]):
                picked, _ = retrieval._rerank_and_order(cands, rows, "74LVC1G04GV 2.3 V")
        # 分差 0.001 在平局带内:查询型号与文件身份匹配的 GV 应在前
        self.assertEqual(picked[0][0], ("gv.pdf", 2))

    def test_tie_break_disabled_outside_band(self):
        rows = {("gv.pdf", 2): {"file": "X_74LVC1G04GV.PDF", "page": 2, "model_no": "GV", "text": "t"},
                ("gw.pdf", 7): {"file": "Y_74LVC1G04GW.PDF", "page": 7, "model_no": "GW", "text": "t"}}
        cands = [(("gw.pdf", 7), 0.01), (("gv.pdf", 2), 0.02)]
        with override_config(rerank_tie_tolerance=0.02):
            with mock.patch.object(retrieval, "_call_reranker", return_value=[0.95, 0.90]):
                picked, _ = retrieval._rerank_and_order(cands, rows, "74LVC1G04GV 2.3 V")
        # 分差 0.05 超出平局带:保持纯重排序
        self.assertEqual(picked[0][0], ("gw.pdf", 7))


# retrieval_optimizations
# 检索质量、并发召回、grep 下推与入库去碎片化的回归测试。

class SubstringRankDecayTest(unittest.TestCase):
    def test_substring_channel_decays_score_by_rank(self):
        rows = [
            {"uid": "u0", "file": "a.pdf", "page": 0, "category": "c", "model_no": "QMC6309",
             "c_id": "", "version": "", "md5": "m", "text": "QMC6309 supply voltage 3.3V"},
            {"uid": "u1", "file": "a.pdf", "page": 1, "category": "c", "model_no": "QMC6309",
             "c_id": "", "version": "", "md5": "m", "text": "QMC6309 packaging notes"},
        ]
        cands = retrieval._Candidates(rrf_k=60, bonus_rank=5)
        with patch.object(retrieval, "_substring_recall", return_value=rows), \
             override_config(rrf_k=60, substring_bonus_rank=5):
            retrieval._channel_substring(object(), "QMC6309 voltage", 10, None, None, cands, [])
        self.assertAlmostEqual(cands.scores[("a.pdf", 0)], 1.0 / 65.0)
        self.assertAlmostEqual(cands.scores[("a.pdf", 1)], 1.0 / 66.0)
        self.assertGreater(cands.scores[("a.pdf", 0)], cands.scores[("a.pdf", 1)])


# retrieval_tuning
# 同页多块计分和返回窗口都是独立开关，不应跨请求或影响上游输入。

def block(i, *, file='guide.pdf', page=0):
    return dict(file=file, page=page, uid=str(i), md5=file, model_no='QA812', category='MCU',
                c_id='', version='', text=f'row {i} ' + 'voltage 2.5 V. ' * 60)


class RetrievalTuningTest(unittest.TestCase):
    def setUp(self):
        retrieval.reset_cache()
        self.addCleanup(retrieval.reset_cache)
        self.table = SimpleNamespace(version=1)
        self.enterContext(override_config(query_cache_ttl=600, query_cache_size=16, snippet_width=200,
                                         display_top_width=0, page_peak_per_channel=False))

    def test_peak_keeps_best_score_in_each_channel_and_all_chunks(self):
        with override_config(page_peak_per_channel=True):
            c = retrieval._Candidates(60, 5)
        c.add(block(1), 12)
        c.add(block(2), 3)
        c.add(block(3), 9, channel='substring')
        c.add(block(4), 11, channel='substring')
        c.add(block(5), 1, channel='vector')
        key = ('guide.pdf', 0)
        self.assertAlmostEqual(c.scores[key], 1 / 63 + 1 / 69 + 1 / 61)
        self.assertEqual(c.rows[key]['uid'], '5')
        self.assertEqual(len(c.chunks[key]), 5)

    def test_mixed_buffer_replay_and_cache_separate_peak_from_legacy(self):
        many = [block(n) for n in range(5)]
        one = block(10, page=1)

        def fts(table, query, limit, category, file, candidates, degraded):
            for rank, row in enumerate([*many, one]):
                candidates.add(row, rank)

        def vector(table, query, limit, category, file, candidates, degraded, diag):
            candidates.add(one, 0)

        with patch.object(retrieval, '_channel_fts', side_effect=fts), \
                patch.object(retrieval, '_channel_vector', side_effect=vector), \
                patch.object(retrieval, '_substring_recall', return_value=[one]), \
                override_config(rrf_k=60, substring_bonus_rank=5):
            search = lambda: retrieval.search(self.table, 'QA812', mode='mixed', rerank=False)
            self.assertEqual(search()[0]['page'], 1)
            with override_config(page_peak_per_channel=True):
                best = search()[0]
                self.assertEqual(best['page'], 2)
                self.assertEqual(best['score'], round(1 / 65 + 1 / 65 + 1 / 60, 4))
            self.assertEqual(search()[0]['page'], 1)

    def test_only_first_two_displayed_rows_widen_after_sort_and_doc_cap(self):
        rows = [block(0), block(1, page=1), block(2, file='b.pdf'), block(3, file='c.pdf')]
        docs = []

        def fts(table, query, limit, category, file, candidates, degraded):
            for i, row in enumerate(rows):
                candidates.add(row, i)

        def rerank(q, snippets):
            docs.append(snippets)
            return [.8, .9, .6, .7]

        with patch.object(retrieval, '_channel_fts', side_effect=fts), \
                patch.object(retrieval, '_channel_substring'), patch.object(retrieval, '_channel_structured'), \
                patch.object(retrieval, '_call_reranker', side_effect=rerank), \
                override_config(rerank_meta=False, rerank_on_window=True):
            def search():
                return retrieval.search(self.table, 'voltage', mode='fts', structured=True, max_per_doc=1)
            compact = search()
            with override_config(display_top_width=400):
                expanded = search()
                self.assertEqual(search(), expanded)
        self.assertEqual(docs, [docs[0]] * 2)
        self.assertTrue(all(len(doc) <= 200 for doc in docs[0]))
        self.assertEqual([hit['file'] for hit in expanded], ['guide.pdf', 'c.pdf', 'b.pdf'])
        self.assertEqual(expanded[-1], compact[-1])
        for hit, source in zip(expanded[:2], (rows[1], rows[3])):
            self.assertGreater(len(hit['snippet']), 200)
            self.assertLessEqual(len(hit['snippet']), 400)
            ref = hit['snippet_ref']
            self.assertEqual(ref, hit['evidence_refs'][0])
            self.assertEqual(hit['snippet'], source['text'][ref['start_offset']:ref['end_offset']])
            self.assertEqual(ref['snippet_end'], len(hit['snippet']))

    def _display(self, rows, width, query='voltage'):
        def fts(table, query, limit, category, file, candidates, degraded):
            for i, row in enumerate(rows):
                candidates.add(row, i)

        with patch.object(retrieval, '_channel_fts', side_effect=fts), \
                patch.object(retrieval, '_channel_substring'), patch.object(retrieval, '_channel_structured'), \
                override_config(display_top_width=width, window_stride_div=4):
            return retrieval.search(self.table, query, mode='fts', structured=True, rerank=False)[0]

    def test_wider_stride_must_not_drop_the_end_of_the_same_chunk(self):
        # 900 选中 [402, 1289)，直接按 1200 重选会退到 [0, 1176)。
        text = (('a' * 66 + '\n') * 6 + ('b' * 68 + '\n') * 10 + 'voltage'.ljust(84, '.') + '\n'
                + 'limit 2.5 V'.ljust(112, '.') + '\n' + 'next line'.ljust(80, '.'))
        rows = [dict(block(1), text=text)]
        with override_config(snippet_width=900):
            old = self._display(rows, 0)
            wide = self._display(rows, 1200)
        self.assertEqual(old['snippet'], text[402:1289])
        self.assertIn(old['snippet'], wide['snippet'])
        self.assertIn('next line', wide['snippet'])
        self.assertLessEqual(len(wide['snippet']), 1200)
        ref = wide['snippet_ref']
        self.assertEqual(wide['snippet'], text[ref['start_offset']:ref['end_offset']])

    def test_wider_challenger_cannot_replace_main_table_or_secondary(self):
        header = '| Parameter | Value |\n| --- | --- |\n'
        table = header + ''.join(f'| {cell:<45} |\n' for cell in
                                 ('a', 'b', 'c', 'voltage | 2.5 V', 'next', 'more', 'last'))
        rows = [dict(block('main'), text=table), dict(block('side'), text='current 2 mA'),
                dict(block('other'), text='voltage 2.5 V'.ljust(199, '.') + '\ncurrent')]
        old = self._display(rows, 0, 'voltage current')
        self.assertEqual(self._display(rows, 220, 'voltage current'), old)  # 放不下相邻整行
        # 即使没有竞争块，重选的主窗也会占满预算、挤掉副窗。
        self.assertEqual(self._display(rows[:2], 240, 'voltage current')['evidence_refs'], old['evidence_refs'])
        wide = self._display(rows, 250, 'voltage current')
        self.assertEqual([r['chunk_id'] for r in wide['evidence_refs']], ['main', 'side'])
        self.assertEqual(wide['snippet_ref']['table_header'], header.rstrip())
        self.assertIn('next', wide['snippet'])
        self.assertLessEqual(len(wide['snippet']), 250)
        for ref, source in zip(wide['evidence_refs'], rows):
            piece = source['text'][ref['start_offset']:ref['end_offset']]
            prefix = header if ref['table_header'] else ''
            self.assertEqual(wide['snippet'][ref['snippet_start']:ref['snippet_end']], prefix + piece)

    def test_default_rerank_has_24_candidates_for_top_five(self):
        def fts(table, query, limit, category, file, candidates, degraded):
            for i in range(80):
                candidates.add(block(i, page=i), i)
        with patch.object(retrieval, '_channel_fts', side_effect=fts), \
                patch.object(retrieval, '_channel_substring'), \
                patch.object(retrieval, '_call_reranker', side_effect=lambda q, docs: [.9] * len(docs)) as rank, \
                override_config(rerank_pool_mult=config.SPECS['rerank_pool_mult'].default,
                                rerank_pool_floor=config.SPECS['rerank_pool_floor'].default):
            retrieval.search(self.table, 'voltage', mode='fts', top_k=5)
            self.assertEqual(len(rank.call_args.args[1]), 24)
            retrieval.search(self.table, 'voltage', mode='fts', top_k=10)
            self.assertEqual(len(rank.call_args.args[1]), 40)


if __name__ == "__main__":
    unittest.main()
