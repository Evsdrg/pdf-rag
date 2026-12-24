"""模型响应必须完整对应原请求。不联网，不将不可信内容写入检索缓存或索引。"""
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import httpx
from backend import ingest, retrieval
from tests.fixtures import override_config


def response(payload):
    return SimpleNamespace(json=lambda: payload)


class ModelOutputTest(unittest.TestCase):
    def setUp(self):
        retrieval.reset_cache()
        self.addCleanup(retrieval.reset_cache)
        self.enterContext(override_config(embed_dimensions=2, embed_cache_size=8, embed_attempts=1, retry_attempts=1))

    def rerank(self, rows):
        with patch.object(retrieval, '_post_retry', return_value=response({'results': rows})):
            return retrieval._call_reranker('query', ['a', 'b'])

    def test_scores_are_mapped_by_index_and_not_limited_to_probabilities(self):
        rows = [{'index': 1, 'relevance_score': 1.1}, {'index': 0, 'relevance_score': -2.0}]
        self.assertEqual(self.rerank(rows), [-2.0, 1.1])

    def test_invalid_score_sets_are_not_applied(self):
        first = {'index': 0, 'relevance_score': 1.0}
        for second in [None, *({'index': i, 'relevance_score': .2} for i in (0, 2, -1, True, 1.0)),
                       *({'index': 1, 'relevance_score': s} for s in (False, float('nan'), float('inf'), '0.2'))]:
            with self.subTest(second=second), self.assertRaises(ValueError):
                self.rerank([first, second] if second is not None else [first])

    def test_invalid_rerank_keeps_original_order_and_skips_cache(self):
        def recall(table, query, limit, category, file, cands, degraded):
            for page in (0, 1):
                cands.add(dict(file='QA.pdf', uid=str(page), page=page, md5='m', category='QA',
                               text='test', c_id='', model_no='QA', version=''), page)
        bad = response({'results': [{'index': 1, 'relevance_score': n} for n in (0, 1)]})
        valid = response({'results': [{'index': n, 'relevance_score': n} for n in (0, 1)]})
        table = SimpleNamespace(version=1)
        with patch.object(retrieval, '_channel_fts', side_effect=recall), \
                patch.object(retrieval, '_channel_substring'), \
                patch.object(retrieval, '_post_retry', side_effect=[bad, valid]) as post:
            diag = {}
            hits = retrieval.search(table, 'test', mode='fts', diagnostics=diag)
            self.assertIn('rerank', diag['degraded'])
            self.assertEqual([r['page'] for r in hits], [1, 2])
            self.assertNotIn('rerank_score', hits[0])
            retry = retrieval.search(table, 'test', mode='fts')
            self.assertEqual([r['page'] for r in retry], [2, 1])
            self.assertEqual(post.call_count, 2)

    def test_invalid_query_vector_does_not_poison_cache(self):
        valid = response({'data': [{'embedding': [0.25, 0.75]}]})
        for i, bad in enumerate(([1], [], [0, 0], [1e90, 2], [1, float('nan')], [1, True], [1, '2'])):
            invalid = response({'data': [{'embedding': bad}]})
            with self.subTest(bad=bad), patch.object(retrieval, '_post_retry', side_effect=[invalid, valid]):
                with self.assertRaises(ValueError):
                    retrieval.embed_query(str(i))
                self.assertEqual(retrieval.embed_query(str(i)), [.25, .75])

    def test_batch_validates_rows_before_publishing(self):
        a = {'index': 0, 'embedding': [.2, .3]}
        b = {'index': 1, 'embedding': [.3, .2]}
        for data in ([a], [a, a], [a, {**b, 'index': True}], [a, {**b, 'embedding': [1e90, .3]}]):
            with self.subTest(data=data), httpx.Client(transport=httpx.MockTransport(
                    lambda request: httpx.Response(200, json={'data': data}))) as client, \
                    self.assertRaises((ValueError, RuntimeError)):
                ingest.embed_batch(client, ['a', 'b'])
        with httpx.Client(transport=httpx.MockTransport(lambda request: httpx.Response(200, json={'data': [b, a]}))) as client:
            self.assertEqual(ingest.embed_batch(client, ['a', 'b']), [a['embedding'], b['embedding']])

    def test_nonretryable_status_and_last_attempt_never_sleep(self):
        for status, count in ((400, 1), (401, 1), (429, 2), (503, 2)):
            with self.subTest(status=status), override_config(retry_attempts=2, embed_attempts=2), \
                    httpx.Client(transport=httpx.MockTransport(lambda request: httpx.Response(status))) as client, \
                    patch.object(retrieval, '_client', return_value=client), patch('time.sleep') as pause:
                for call in (lambda: retrieval._post_retry('https://example.invalid/rerank', {}),
                             lambda: ingest.embed_batch(client, ['one'])):
                    pause.reset_mock()
                    with patch.object(client, 'post', wraps=client.post) as post, self.assertRaises(RuntimeError):
                        call()
                    self.assertEqual(post.call_count, count)
                    self.assertEqual(pause.call_count, count - 1)


if __name__ == "__main__":
    unittest.main()
