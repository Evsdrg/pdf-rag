"""本地快照改名重放；严禁用新索引反推已丢失的旧正文摘要。"""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import lancedb
from tools import eval_relations as er, migrate_relations as migration
from tests.fixtures import integration


@integration
class RelationMigrationTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.rows = [
            dict(file="old/A.pdf", model_no="A00", md5="a" * 32, page=1, uid="a1",
                 text="额定 VDD 3.3 V at 10mA\n5.0 V at 20mA"),
            dict(file="old/B.pdf", model_no="B00", md5="b" * 32, page=0, uid="b1",
                 text="额定 VDD 1.8 V at 10mA"),
            dict(file="old/sibling.pdf", model_no="A00", md5="c" * 32, page=0, uid="c1",
                 text="VDD 2.7 V at 10mA"),
        ]
        self.old = self.table("old", self.rows)
        self.renamed = [dict(row, file=row["file"].replace("old/", "new's/"), uid="new-" + row["uid"])
                        for row in self.rows]
        self.new = self.table("new", self.renamed)
        targets = [dict(file=r["file"], page=r["page"] + 1, model_no=r["model_no"],
                        literals=[literal], cond=["10mA"], parameter_terms=["VDD"],
                        source_policy="exact", review_note="row verified", review_status="reviewed",
                        evidence=dict(chunk_id=r["uid"], index_md5=r["md5"], start_offset=0,
                                      end_offset=len(r["text"].splitlines()[0]), offset_basis="indexed_chunk",
                                      review_basis="indexed_parameter_context"))
                   for r, literal in zip(self.rows, ["3.3V", "1.8V"])]
        targets[0].update(wrong=["5.0V"], identity_terms=["额定"], source_policy="content")
        targets[1]["review_status"] = "quarantined"
        forbidden = [dict(file="old/sibling.pdf", page=1, literals=["2.7V"], reason="other vendor")]
        self.dataset = {"version": 2, "questions": [dict(id="Q1", query="VDD", category="condition",
                                                       targets=targets, forbidden_variants=forbidden)]}

    def table(self, name, rows):
        return lancedb.connect(str(self.root / name)).create_table("chunks", data=rows)

    def anchored(self):
        result, report = migration.migrate(self.dataset, self.old, self.old)
        self.assertEqual(report["pending_review"], [])
        return result

    def test_trusted_bootstrap_then_rename_with_no_old_index(self):
        original = deepcopy(self.dataset)
        anchored = self.anchored()
        self.assertEqual(self.dataset, original)
        self.assertTrue(er.validate(anchored, self.new))  # 正式校验不按 SHA 回退。
        migrated, report = migration.migrate(anchored, self.new)
        self.assertEqual(er.validate(migrated, self.new), [])
        self.assertEqual(report["quarantined_questions"], ["Q1"])
        self.assertEqual(report["pending_review"], [])
        self.assertEqual(er.quarantined_questions(migrated), ["Q1"])
        q = migrated["questions"][0]
        for target, row in zip(q["targets"] + q["forbidden_variants"], self.renamed, strict=True):
            self.assertEqual(target["file"], row["file"])
            self.assertEqual(target["evidence"]["chunk_id"], row["uid"])
            self.assertEqual(target["evidence"]["chunk_sha256"], hashlib.sha256(row["text"].encode()).hexdigest())
        self.assertEqual((q["targets"][0]["wrong"], q["targets"][0]["source_policy"]), (["5.0V"], "content"))
        self.assertEqual(q["forbidden_variants"][0]["reason"], "other vendor")
        self.assertEqual(migration.migrate(self.dataset, self.new, self.old)[0], migrated)
        for item in q["targets"] + q["forbidden_variants"]:
            with patch.dict(item["evidence"], chunk_sha256="0" * 64):
                self.assertTrue(er.validate(migrated, self.new))
            with patch.dict(item["evidence"], chunk_id="old-uid"):
                self.assertTrue(er.validate(migrated, self.new))

    def test_no_trust_only_candidates_even_when_uid_still_valid(self):
        for table in (self.old, self.new):
            draft, report = migration.migrate(self.dataset, table)
            self.assertEqual(draft["questions"], self.dataset["questions"])
            self.assertTrue(any("复核" in msg for msg, _ in er.validate(draft, table)))
            with self.assertRaises(ValueError):
                er.evaluate(draft, table)
            first = report["questions"][0]["targets"][0]
            self.assertEqual(first["reason"], "missing_old_chunk_sha256")
            self.assertEqual(len(first["candidates"]), 1)
            self.assertEqual(report["pending_review"], ["Q1"])
            with self.assertRaises(ValueError):
                migration.migrate(draft, self.new, self.old)

    def test_changed_anchor_component_or_duplicate_cannot_move_even_one_target(self):
        anchored = self.anchored()
        for key, value in [("model_no", "a00"), ("page", 2), ("md5", "d" * 32),
                           ("text", self.rows[0]["text"] + " "), ("uid", "duplicate"), ("file", "alias.pdf")]:
            with self.subTest(key=key):
                rows = deepcopy(self.renamed)
                if key in ("uid", "file"):
                    rows.append(dict(rows[0], **{key: value}))
                    reason = "ambiguous"
                else:
                    rows[0][key] = value
                    reason = "no_match"
                draft, report = migration.migrate(anchored, self.table(key, rows))
                self.assertEqual(report["questions"][0]["targets"][0]["reason"], reason)
                self.assertEqual(draft["questions"], anchored["questions"])

    def test_strict_offset_condition_identity_counterexample_and_old_index_checks(self):
        anchored = self.anchored()
        for change in (dict(cond=["20mA"]), dict(wrong=["6V"]), dict(identity_terms=["invalid"]),
                       dict(parameter_terms=["VOUT"]), dict(accepted_pages=[2])):
            with self.subTest(change=change), patch.dict(anchored["questions"][0]["targets"][0], change):
                _, report = migration.migrate(anchored, self.new)
                self.assertTrue(report["questions"][0]["validation_errors"])
        target = self.dataset["questions"][0]["targets"][0]
        for change in (dict(start_offset=True), dict(chunk_id="other"), dict(chunk_sha256="0" * 64)):
            with patch.dict(target["evidence"], change):
                _, report = migration.migrate(self.dataset, self.new, self.old)
                self.assertTrue(report["questions"][0]["old_errors"])
        duplicate = self.table("old-duplicate", self.rows + [dict(self.rows[2], uid="c2")])
        _, report = migration.migrate(self.dataset, self.new, duplicate)
        self.assertEqual(report["questions"][0]["forbidden_variants"][0]["reason"], "old_chunk_not_unique")
        forbidden = anchored["questions"][0]["forbidden_variants"][0]
        forbidden["literals"] = ["9V"]
        _, report = migration.migrate(anchored, self.new)
        self.assertTrue(any("forbidden" in error for error in report["questions"][0]["validation_errors"]))

    def test_cli_exclusive_outputs_and_status(self):
        dataset, output, review = (self.root / name for name in ("original.json", "out.json", "review.json"))
        before = json.dumps(self.dataset)
        dataset.write_text(before, encoding="utf-8")
        args = ["--dataset", str(dataset), "--index", str(self.root / "new"), "--output", str(output),
                "--review", str(review)]
        with patch.object(er, "block_network") as guard:
            self.assertEqual(migration.main(args + ["--output", str(dataset)]), 2)
            self.assertEqual(migration.main(args + ["--review", str(output)]), 2)
            self.assertFalse(output.exists() or review.exists())
            self.assertEqual(migration.main(args + ["--trusted-old-index", str(self.root / "old")]), 0)
            self.assertEqual(er.validate(er.load_dataset(output), self.new), [])
            self.assertEqual(migration.main(args), 2)
            self.assertEqual(json.loads(review.read_text(encoding="utf-8"))["pending_review"], [])
            self.assertEqual(migration.main(args + ["--output", str(self.root / "draft.json"),
                                                    "--review", str(self.root / "pending.json")]), 1)
            guard.assert_called()
        self.assertEqual(dataset.read_text(encoding="utf-8"), before)


if __name__ == "__main__":
    unittest.main()
