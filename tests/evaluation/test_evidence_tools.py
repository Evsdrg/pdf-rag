"""Grouped evaluation tests; original test cases and fixtures retained."""
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from tools import prepare_evidence_answer_trial as trial
from backend import evidence_probe
from tests.fixtures.evidence import binding_row
from tools import eval_evidence_efficiency as efficiency_evaluator
from backend import agent_api, agent_documents, agent_paging, library
from tools import eval_evidence_protocol_cost as protocol_evaluator


# evidence_answer_trial
# 回答对照包只离线准备;任务字段不混入gold,同证据不等同模型效果已验证。

class AnswerTrialPreparationTest(unittest.TestCase):
    def question(self):
        return {"id": "X", "query": "ABC123 voltage max under mode=low", "model": "ABC123",
                "source_terms": [], "revision": "", "needs": [{"parameter": "Voltage", "role": "max", "condition": "mode=low"}],
                "targets": [{"file": "secret-gold-file", "page": 999, "required": ["GOLD-MARKER"]}], "negative": False}

    def test_task_input_whitelist_does_not_include_gold_or_negativity(self):
        task = trial.task_input(self.question())
        self.assertEqual(set(task), set(trial.TASK_FIELDS))
        self.assertNotIn("GOLD-MARKER", str(task))
        self.assertNotIn("secret-gold-file", str(task))
        self.assertNotIn("negative", task)

    def test_two_packets_preserve_evidence_and_context_but_are_not_sent(self):
        hit = {"file": "A.pdf", "page": 1, "model_no": "ABC123", "snippet": "Voltage 3 V at mode=low",
               "retrieval_trace": {"kind": "entity_direct"}}
        binding = {"need": 0, "conditions": "mode=low", "values": {"max": "3"},
                   "source": {"file": "A.pdf", "page": 1}}
        turn = {"results": [hit], "bindings": [binding], "missing": []}
        result = {**turn, "source": {"status": "resolved"}, "_turns": [turn]}
        rows = [{"file": "A.pdf", "page": 0, "text": "Common condition TA=25°C. Voltage 3 V at mode=low"}]
        with patch.object(trial.evidence_probe, "run", return_value=result):
            packets = trial.prepare_case(self.question(), SimpleNamespace(version=1), rows)
        self.assertEqual([packet["variant"] for packet in packets], ["full", "compact"])
        self.assertEqual(packets[0]["page_context_sha256"], packets[1]["page_context_sha256"])
        self.assertEqual(packets[0]["task_sha256"], packets[1]["task_sha256"])
        self.assertNotEqual(packets[0]["messages_sha256"], packets[1]["messages_sha256"])
        for packet in packets:
            self.assertEqual(packet["status"], "prepared_not_sent")
            self.assertEqual(packet["messages_sha256"], trial.digest(packet["messages"]))
            self.assertIn("TA=25°C", packet["messages"][1]["content"])
            self.assertNotIn("GOLD-MARKER", packet["messages"][1]["content"])
            self.assertNotIn("secret-gold-file", packet["messages"][1]["content"])

    def test_prepared_files_are_never_silently_overwritten(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "packet.json"
            trial.write_once(path, {"status": "prepared_not_sent"})
            with self.assertRaises(FileExistsError):
                trial.write_once(path, {"status": "sent"})
            self.assertIn("prepared_not_sent", path.read_text())


# evidence_efficiency
# 紧凑层逐字与上下文成本验证,不使用模型裁判。

class EvidenceMetricTest(unittest.TestCase):
    def test_verifier_rejects_wrong_role_unit_and_changed_reference(self):
        row = binding_row()
        need = {"parameter": "Voltage", "role": "max", "condition": "mode=low"}
        bindings, _ = evidence_probe.bind_rows([row], [need])
        binding = bindings[0]
        self.assertTrue(efficiency_evaluator.binding_valid(binding, need, [row]))
        self.assertFalse(efficiency_evaluator.binding_valid({**binding, "unit": "mV"}, need, [row]))
        self.assertFalse(efficiency_evaluator.binding_valid({**binding, "values": {"max": "2"}}, need, [row]))
        self.assertFalse(efficiency_evaluator.binding_valid({**binding, "source": {**binding["source"], "index_md5": "changed"}}, need, [row]))
        self.assertFalse(efficiency_evaluator.binding_valid({**binding, "source": {**binding["source"], "start_offset": -1}}, need, [row]))

    def test_page_context_is_equal_for_full_and_compact_and_not_silently_cut(self):
        row = binding_row()
        binding = evidence_probe.bind_rows([row], [{"parameter": "Voltage", "role": "max", "condition": "mode=low"}])[0][0]
        result = {"results": [], "bindings": [binding]}
        pages = {(row["file"], row["page"]+1): [row]}
        full = efficiency_evaluator.context_turns(result, pages, max_chars=40)
        compact = efficiency_evaluator.context_turns(evidence_probe.compact_payload(result), pages, max_chars=40)
        self.assertEqual(full, compact)
        self.assertEqual("".join(turn["text"] for turn in full), row["text"])
        self.assertGreater(len(full), 1)
        self.assertFalse(full[-1]["truncated"])


# evidence_protocol_cost
# 正式序列化预算、补充研究包及详情情境的离线验收。

class ProtocolCostTest(unittest.TestCase):
    def test_packet_cursors_preserve_every_record_and_bind_scope_and_version(self):
        hits = [{"file": f"{i}.pdf", "page": 1, "model_no": "ABC123", "snippet": "证据条件\"\\" * 300}
                for i in range(25)]
        payload = {"status": "row_evidence", "results": hits, "bindings": [], "missing": [2]}
        events = protocol_evaluator.packet_events(payload, scope=("q1", "full"), revision="v1")
        self.assertGreater(len(events), 1)
        recovered = [entry for event in events for entry in event["response"]["entries"]]
        self.assertEqual(recovered, protocol_evaluator.packet_entries(payload))
        self.assertTrue(all(agent_paging.json_size(event["response"]) <= 32000 for event in events))
        cursor = events[0]["response"]["next_cursor"]
        for scope, revision, code in ((("q2", "full"), "v1", "INVALID_CURSOR"),
                                      (("q1", "full"), "v2", "STALE_CURSOR")):
            with self.assertRaises(library.LibraryError) as caught:
                agent_paging.bounded_items([], "entries", {}, scope, revision, 100, cursor)
            self.assertEqual(caught.exception.code, code)

    def test_real_read_api_continuation_reconstructs_same_indexed_text(self):
        text = ("条件/值/单位\"\\\n" * 2500) + "最后的共同条件"
        rows = [{"file": "a.pdf", "page": 0, "text": text}]
        reader = protocol_evaluator.indexed_reader_factory(rows, 1)
        with patch.object(agent_documents, "Reader", side_effect=reader):
            events, recovered = protocol_evaluator.read_events("a.pdf", 1)
            with self.assertRaises(library.LibraryError) as error:
                agent_api.read_page("a.pdf", 1, expected_md5="a" * 32)
            self.assertEqual(error.exception.code, "SOURCE_UNVERIFIED")
        self.assertEqual(recovered, text)
        self.assertGreater(len(events), 1)
        self.assertTrue(all(event["response"]["schema_version"] == 2 for event in events))
        self.assertTrue(all(agent_paging.json_size(event["response"]) <= 32000 for event in events))

    def test_compact_formal_keeps_warnings_identity_and_truncation(self):
        hit = {"file": "a.pdf", "page": 1, "model_no": "ABC123", "snippet": "value 3 V under mode=low",
               "snippet_ref": {"chunk_id": "u", "start_offset": 0, "end_offset": 25},
               "retrieval_trace": {"kind": "entity_direct"}}
        payload = agent_api.response(results=[hit], warnings=[{"code": "MODEL_IDENTITY_UNCONFIRMED"}],
            identity=[{"status": "unconfirmed"}], degraded=["fts"], truncated=True, omitted_results=2)
        compact = protocol_evaluator.compact_formal(payload)
        for key in ("schema_version", "warnings", "identity", "degraded", "truncated", "omitted_results"):
            self.assertEqual(compact[key], payload[key])
        self.assertEqual(compact["results"][0]["snippet"], hit["snippet"])
        self.assertEqual(compact["results"][0]["snippet_ref"], hit["snippet_ref"])

    def test_request_and_extra_details_count_in_cumulative_cost(self):
        event = {"request": {"tool": "lookup", "arguments": {"query": "ABC123"}},
                 "response": {"text": "evidence"}}
        task = {"query": "ABC123 voltage"}
        one = protocol_evaluator.transcript_cost([event], task)
        two = protocol_evaluator.transcript_cost([event, event], task)
        unit = agent_paging.json_size(event["request"]) + agent_paging.json_size(event["response"])
        self.assertEqual(one["cumulative_input_bytes_proxy"], agent_paging.json_size(task) + unit)
        self.assertEqual(two["cumulative_input_bytes_proxy"], 2 * agent_paging.json_size(task) + 3 * unit)
        self.assertEqual(two["response_bytes"], 2 * one["response_bytes"])

    def test_formal_search_truncation_remains_visible(self):
        hits = [{"file": f"{i}.pdf", "page": 1, "model_no": "ABC123", "snippet": "证据" * 2500}
                for i in range(20)]
        with patch.object(agent_api, "require_table", return_value=object()), \
             patch.object(agent_api, "check_category"), \
             patch.object(agent_api.retrieval, "search", return_value=hits):
            payload = agent_api.search("ABC123", top_k=20, mode="fts", rerank=False)
        compact = evidence_probe.compact_payload(payload)
        self.assertTrue(payload["truncated"])
        self.assertGreater(payload["omitted_results"], 0)
        self.assertEqual(compact["omitted_results"], payload["omitted_results"])
        self.assertLessEqual(agent_paging.json_size(payload), 32000)


if __name__ == "__main__":
    unittest.main()
