"""检索质量、并发召回、grep 下推与入库去碎片化的回归测试。"""
import threading
import unittest
from concurrent.futures import Future as _Future, ThreadPoolExecutor
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from backend import agent_api, library, retrieval, search_cache, vecstore
from tests.fixtures import override_config, reset_retrieval_cache
from tests.fixtures import integration


@integration
class ParallelMixedRecallTest(unittest.TestCase):
    tearDown = reset_retrieval_cache

    def test_mixed_mode_runs_vector_in_parallel_and_preserves_context_metrics(self):
        fts_started = threading.Event()
        vec_started = threading.Event()
        both_overlapped = False

        def fake_fts(table, query, limit, category, file, cands, degraded):
            nonlocal both_overlapped
            fts_started.set()
            if vec_started.wait(timeout=1.0):
                both_overlapped = True
            cands.add({"uid": "f1", "file": "a.pdf", "page": 0, "category": "c",
                       "model_no": "M1", "c_id": "", "version": "", "md5": "m",
                       "text": "Supply voltage 3.3V"}, 0)

        def fake_vec(table, query, limit, category, file, cands, degraded, diag):
            vec_started.set()
            fts_started.wait(timeout=1.0)
            retrieval.embed_query(query)
            diag["vector_partitions"] = ["p1"]
            cands.add({"uid": "v1", "file": "b.pdf", "page": 1, "category": "c",
                       "model_no": "M2", "c_id": "", "version": "", "md5": "m2",
                       "text": "Operating voltage 1.8V"}, 0)

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.1] * 4}]}

        diag = {}
        with patch.object(retrieval, "_channel_fts", side_effect=fake_fts), \
             patch.object(retrieval, "_channel_substring"), \
             patch.object(retrieval, "_channel_vector", side_effect=fake_vec), \
             patch.object(retrieval, "_post_retry", return_value=FakeResp()), \
             override_config(query_cache_ttl=0, embed_cache_size=8, embed_dimensions=4):
            hits = retrieval.search(SimpleNamespace(version=1), "voltage", mode="mixed",
                                    rerank=False, diagnostics=diag)

        self.assertTrue(both_overlapped, "mixed 模式下向量通道应与本地 FTS 并发执行")
        self.assertEqual({h["file"] for h in hits}, {"a.pdf", "b.pdf"})
        self.assertEqual(diag["vector_partitions"], ["p1"])
        self.assertEqual(diag["upstream"]["embedding_cache_misses"], 1)

    def test_embed_query_normalizes_whitespace_for_cache(self):
        calls = []

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.2] * 4}]}

        def fake_post(url, payload):
            calls.append(payload["input"][0])
            return FakeResp()

        with patch.object(retrieval, "_post_retry", side_effect=fake_post), \
             override_config(embed_cache_size=8, embed_dimensions=4):
            v1 = retrieval.embed_query("  QMC6309   供电电压 ")
            v2 = retrieval.embed_query("QMC6309 供电电压")
        self.assertEqual(v1, v2)
        self.assertEqual(calls, ["QMC6309 供电电压"])


def _tracking_future_type(waiters: threading.Event, expected: int = 7):
    lock = threading.Lock()
    joined = [0]

    class TrackingFuture(_Future):
        def result(self, timeout=None):
            with lock:
                joined[0] += 1
                if joined[0] >= expected:
                    waiters.set()
            return super().result(timeout)

    return TrackingFuture


@integration
class SingleFlightTest(unittest.TestCase):
    setUp = reset_retrieval_cache

    tearDown = reset_retrieval_cache

    @staticmethod
    def _launch_eight(fn):
        barrier = threading.Barrier(8)

        def run():
            barrier.wait(timeout=3)
            return fn()

        with ThreadPoolExecutor(max_workers=8) as pool:
            futures = [pool.submit(run) for _ in range(8)]
            return [future.result(timeout=5) for future in futures]

    def test_service_url_isolates_inflight_and_cached_embeddings_and_results(self):
        started, release = threading.Event(), threading.Event()
        first, second = "https://a.invalid/v1", "https://b.invalid/v1"
        table = SimpleNamespace(version=1)

        def post(url, payload):
            if url == first + "/embeddings":
                started.set()
                self.assertTrue(release.wait(5))
            return SimpleNamespace(json=lambda: {"data": [{"embedding": [1.0 if url.startswith(first) else 2.0]}]})

        def recall(table, query, *args):
            return [{"vector": retrieval.embed_query(query)}], True

        with patch.object(retrieval, "_post_retry", side_effect=post) as upstream, \
             patch.object(retrieval, "_search_uncached", side_effect=recall) as search, \
             override_config(embed_base_url=first + "/", embed_dimensions=1, query_cache_ttl=60,
                             query_cache_size=8, embed_cache_size=8), \
             ThreadPoolExecutor(max_workers=2) as pool:
            old = pool.submit(retrieval.search, table, "same")
            try:
                self.assertTrue(started.wait(3))
                with override_config(embed_base_url=second):
                    new = pool.submit(retrieval.search, table, "same")
                    self.assertEqual(new.result(timeout=3), [{"vector": [2.0]}])
            finally:
                release.set()
            self.assertEqual(old.result(timeout=3), [{"vector": [1.0]}])
            for url, expected in ((first, 1.0), (second + "/", 2.0)):
                with override_config(embed_base_url=url):
                    self.assertEqual(retrieval.search(table, "same"), [{"vector": [expected]}])
                    self.assertEqual(retrieval.embed_query("same"), [expected])
        self.assertEqual(search.call_count, 2)
        self.assertEqual([call.args[0] for call in upstream.call_args_list],
                         [first + "/embeddings", second + "/embeddings"])

    def test_reset_wakes_search_waiter_and_late_leader_cannot_refill_same_version(self):
        started, joined, release = threading.Event(), threading.Event(), threading.Event()
        old = SimpleNamespace(version=7, name="old")
        new = SimpleNamespace(version=7, name="new")

        def recall(table, *args):
            if table is old:
                started.set()
                self.assertTrue(release.wait(5))
            return [{"file": table.name}], True

        with patch.object(search_cache, "Future", _tracking_future_type(joined, expected=1)), \
             patch.object(retrieval, "_search_uncached", side_effect=recall) as search, \
             override_config(query_cache_ttl=60, query_cache_size=8), \
             ThreadPoolExecutor(max_workers=2) as pool:
            leader = pool.submit(retrieval.search, old, "same")
            try:
                self.assertTrue(started.wait(3))
                waiter = pool.submit(retrieval.search, old, "same")
                self.assertTrue(joined.wait(3))
                retrieval.reset_cache()
                with self.assertRaises(retrieval.SearchInvalidated):
                    waiter.result(timeout=3)
                self.assertEqual(retrieval.search(new, "same"), [{"file": "new"}])
            finally:
                release.set()
            self.assertEqual(leader.result(timeout=3), [{"file": "old"}])
            self.assertEqual(retrieval.search(new, "same"), [{"file": "new"}])
        self.assertEqual([call.args[0] for call in search.call_args_list], [old, new])
        self.assertFalse(search_cache.results.inflight)

    def test_reset_of_shared_embedding_aborts_mixed_search_instead_of_degrading(self):
        started, joined, release = threading.Event(), threading.Event(), threading.Event()
        table = SimpleNamespace(version=9)
        part = MagicMock()
        part.schema.field.return_value.type.list_size = 4
        part.search.return_value.distance_type.return_value.limit.return_value.to_list.return_value = []

        def post(url, payload):
            first = not started.is_set()
            if first:
                started.set()
                self.assertTrue(release.wait(5))
            return SimpleNamespace(json=lambda: {"data": [{"embedding": [1.0 if first else 2.0] * 4}]})

        # 两次搜索 mode 不同,只共享嵌入。走真实 mixed 并行通道和 _search_partition。
        with patch.object(search_cache, "Future", _tracking_future_type(joined, expected=1)), \
             patch.object(retrieval, "_post_retry", side_effect=post) as upstream, \
             patch.object(retrieval, "_channel_fts"), patch.object(retrieval, "_channel_substring"), \
             patch.object(library, "get_table", return_value=table), \
             patch.object(library, "get_db", return_value=object()), \
             patch.object(vecstore, "select_partitions", return_value=[{"slug": "s", "dim": 4}]), \
             patch.object(vecstore, "open_partition", return_value=part), \
             patch.object(vecstore, "has_vector_index", return_value=False), \
             override_config(embed_cache_size=8, embed_dimensions=4, vector_coverage_min=0), \
             ThreadPoolExecutor(max_workers=2) as pool:
            leader = pool.submit(retrieval.search, table, "same", mode="vector")
            try:
                self.assertTrue(started.wait(3))
                waiter = pool.submit(agent_api.invoke, agent_api.search, "same", mode="mixed")
                self.assertTrue(joined.wait(3))
                retrieval.reset_cache()
                payload, status = waiter.result(timeout=3)
                self.assertEqual(status, 409)
                self.assertEqual(payload["error"]["code"], "SEARCH_INVALIDATED")
                self.assertEqual(retrieval.embed_query("same"), [2.0] * 4)
            finally:
                release.set()
            self.assertEqual(leader.result(timeout=3), [])
            self.assertEqual(retrieval.embed_query("same"), [2.0] * 4)
        self.assertEqual(upstream.call_count, 2)
        self.assertFalse(search_cache.embeddings.inflight)
        self.assertFalse(search_cache.results.inflight)

    def test_reset_after_publish_still_rejects_delayed_waiter(self):
        joined = threading.Event()

        class DelayedFuture(_Future):
            def result(self, timeout=None):
                joined.set()
                try:
                    return super().result(timeout)
                finally:
                    retrieval.reset_cache()  # 已摘除 Future,等待线程尚未交付结果或异常。

        def post(url, payload):
            self.assertTrue(joined.wait(3))
            if payload["input"] == ["error"]:
                raise RuntimeError("old failure")
            return SimpleNamespace(json=lambda: {"data": [{"embedding": [1.0]}]})

        with patch.object(search_cache, "Future", DelayedFuture), \
             patch.object(retrieval, "_post_retry", side_effect=post), \
             override_config(embed_dimensions=1), \
             ThreadPoolExecutor(max_workers=2) as pool:
            for query, leader_error in (("ok", type(None)), ("error", RuntimeError)):
                with self.subTest(query=query):
                    joined.clear()
                    calls = [pool.submit(retrieval.embed_query, query) for _ in range(2)]
                    errors = [type(future.exception(timeout=5)) for future in calls]
                    self.assertCountEqual(errors, [leader_error, retrieval.SearchInvalidated])
                    self.assertFalse(search_cache.embeddings.entries)

    def test_eight_cold_embeddings_share_one_upstream_call(self):
        waiters = threading.Event()
        calls = []

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.25] * 4}]}

        def fake_post(url, payload):
            calls.append(payload)
            self.assertTrue(waiters.wait(timeout=3), "embedding waiters did not join")
            return FakeResp()

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_post_retry", side_effect=fake_post), \
             override_config(embed_cache_size=8, embed_dimensions=4):
            vectors = self._launch_eight(lambda: retrieval.embed_query("shared cold query"))

        self.assertEqual(len(calls), 1)
        self.assertTrue(all(vector == vectors[0] for vector in vectors))

    def test_embedding_exception_reaches_waiters_and_next_call_recovers(self):
        waiters = threading.Event()
        calls = []

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.5] * 4}]}

        def fake_post(url, payload):
            calls.append(payload)
            if len(calls) == 1:
                self.assertTrue(waiters.wait(timeout=3), "embedding waiters did not join")
                raise RuntimeError("offline mock failure")
            return FakeResp()

        def capture():
            try:
                return retrieval.embed_query("retryable query")
            except RuntimeError as error:
                return error

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_post_retry", side_effect=fake_post), \
             override_config(embed_cache_size=8, embed_dimensions=4):
            results = self._launch_eight(capture)
            self.assertTrue(all(isinstance(result, RuntimeError) for result in results))
            self.assertTrue(all(str(result) == "offline mock failure" for result in results))
            recovered = retrieval.embed_query("retryable query")

        self.assertEqual(len(calls), 2)
        self.assertEqual(recovered, [0.5] * 4)

    def test_eight_same_cold_searches_run_recall_once(self):
        waiters = threading.Event()
        calls = []
        row = {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
               "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
               "text": "QMC6309 supply voltage 3.3V"}

        def fake_fts(table, query, limit, category, file, cands, degraded):
            calls.append(query)
            self.assertTrue(waiters.wait(timeout=3), "search waiters did not join")
            cands.add(row, 0)

        table = SimpleNamespace(version=11)
        diagnostics = [{} for _ in range(8)]
        index_lock = threading.Lock()
        next_index = [0]

        def request():
            with index_lock:
                index = next_index[0]
                next_index[0] += 1
            return retrieval.search(table, "QMC6309 voltage", mode="fts", rerank=False,
                                    diagnostics=diagnostics[index])

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_channel_fts", side_effect=fake_fts), \
             patch.object(retrieval, "_channel_substring"), \
             override_config(query_cache_ttl=0):
            results = self._launch_eight(request)

        self.assertEqual(len(calls), 1)
        self.assertTrue(all(result == results[0] for result in results))
        self.assertEqual(len({id(diag["degraded"]) for diag in diagnostics}), 8)
        self.assertTrue(all(diag["cached"] is False for diag in diagnostics))

    def test_search_exception_reaches_waiters_and_next_call_recovers(self):
        waiters = threading.Event()
        calls = []
        row = {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
               "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
               "text": "QMC6309 supply voltage 3.3V"}

        def fake_recall(table, query, limit, category, file, mode, structured, cands,
                        degraded, diag, timings, *, lexical, files=None):
            calls.append(query)
            if len(calls) == 1:
                self.assertTrue(waiters.wait(timeout=3), "search waiters did not join")
                raise RuntimeError("retrieval mock failure")
            cands.add(row, 0)

        table = SimpleNamespace(version=12)

        def capture():
            try:
                return retrieval.search(table, "QMC6309 voltage", mode="fts", rerank=False)
            except RuntimeError as error:
                return error

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_recall_channels", side_effect=fake_recall), \
             override_config(query_cache_ttl=60):
            results = self._launch_eight(capture)
            self.assertTrue(all(isinstance(result, RuntimeError) for result in results))
            self.assertTrue(all(str(result) == "retrieval mock failure" for result in results))
            self.assertFalse(search_cache.results.entries)
            recovered = retrieval.search(table, "QMC6309 voltage", mode="fts", rerank=False)

        self.assertEqual(len(calls), 2)
        self.assertEqual([hit["file"] for hit in recovered], ["cat/QMC6309.pdf"])


if __name__ == "__main__":
    unittest.main()
