"""同位置换文档/换库时,向量、检索缓存和实体桥须与主表同代。"""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import lancedb

from backend import config, entity, library, retrieval, vecstore
from tests.support import override_config


def chunk(file="cat/sub/a.pdf", page=0, md5="new", text="QMC6309 VDD 3.3 V"):
    return {"uid": vecstore.make_uid(file, page, 0), "file": file, "page": page,
            "category": "cat", "model_no": "QMC6309", "md5": md5, "text": text,
            "title": "", "c_id": "", "version": ""}


def vector(row, values=(1.0, 0.0)):
    return {key: row[key] for key in ("uid", "file", "page", "category", "md5")} | {"vector": list(values)}


class RetrievalFreshnessTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.path = root / "db"
        self.db = lancedb.connect(str(self.path))
        self.enterContext(patch.object(config, "SETTINGS_FILE", root / "settings.json"))
        self.enterContext(patch.object(library, "get_db", new=lambda: self.db))
        self.enterContext(patch.object(library, "_META_CACHE", {}))
        self.embed = self.enterContext(patch.object(retrieval, "embed_query", return_value=[1.0, 0.0]))
        self.enterContext(override_config(vector_models_priority="first,second", vector_models_exclude="",
                                          vector_coverage_min=1, query_cache_size=8, query_cache_ttl=60))
        retrieval.reset_cache()
        self.addCleanup(retrieval.reset_cache)

    def partition(self, slug, rows):
        vecstore.upsert_partition_meta(self.db, slug, model=slug, dim=2)
        return self.db.create_table(vecstore.partition_table_name(slug), data=rows,
                                    schema=vecstore._vec_schema(2))

    def replace(self, table, rows):
        # 独立重建,不是 overwrite(会推进原表版本)。只替换目标表,其余表保留。
        name, schema = table.name, table.schema
        previous = table.uri, table.version
        (self.path / f"{name}.lance").rename(self.path.parent / "previous.lance")
        self.db = lancedb.connect(str(self.path))
        new = self.db.create_table(name, data=rows, schema=schema)
        self.assertEqual(previous, (new.uri, new.version))
        return new

    def search(self, main, query="VDD"):
        diag = {}
        hits = retrieval.search(main, query, mode="vector", rerank=False, diagnostics=diag)
        return hits, diag

    def test_stale_hit_is_rejected_even_with_coverage_disabled(self):
        main = self.db.create_table("chunks", data=[chunk()])
        self.partition("first", [vector(chunk(md5="old"))])
        with override_config(vector_coverage_min=0), patch.object(vecstore, "coverage") as coverage:
            hits, diag = self.search(main)
        coverage.assert_not_called()
        self.assertEqual(hits, [])
        self.assertEqual(diag["degraded"], ["vector:stale_md5"])
        self.assertEqual(diag["vector_stale_hits"], 1)
        self.assertEqual(diag["warnings"][0]["code"], "VECTOR_STALE_MD5")
        self.assertIn("MD5", diag["notice"])

    def test_stale_hit_does_not_claim_uid_before_later_partition(self):
        a, b = chunk(), chunk("cat/sub/b.pdf", md5="b")
        main = self.db.create_table("chunks", data=[a, b])
        self.partition("first", [vector(chunk(md5="old"))])
        self.partition("second", [vector(b), vector(a, (0.0, 1.0))])
        hits, diag = self.search(main)
        self.assertEqual([h["file"] for h in hits], [b["file"], a["file"]])
        self.assertIn("vector:stale_md5", diag["degraded"])
        self.assertIn("vector:low_coverage", diag["degraded"])

    def test_coverage_counts_only_matching_pairs_including_duplicate_uids(self):
        b = chunk("cat/sub/b.pdf", md5="b")
        main = self.db.create_table("chunks", data=[chunk(), chunk(page=1), b])
        self.partition("first", [vector(chunk(md5="old")), vector(chunk(page=1)),
                                  vector(chunk(page=1, md5="old")), vector(dict(b, md5="")),
                                  vector(chunk("cat/gone.pdf"))])
        cov = vecstore.coverage(self.db, main, "first")
        self.assertEqual((cov["blocks_covered"], cov["blocks_total"], cov["ratio"]), (1, 3, 1 / 3))
        self.assertEqual((cov["files_covered"], cov["files_total"], cov["files_partial"]), (1, 2, 1))
        hits, _ = self.search(main)
        self.assertEqual([(h["file"], h["page"]) for h in hits], [(chunk()["file"], 2)])

    def test_legacy_missing_md5_only_matches_another_missing_md5(self):
        row = chunk()
        legacy = vector(row)
        del legacy["md5"]
        vecstore.upsert_partition_meta(self.db, "first", model="first", dim=2)
        schema = vecstore._vec_schema(2)
        self.db.create_table("vec_first", data=[legacy], schema=schema.remove(schema.get_field_index("md5")))
        main = self.db.create_table("chunks", data=[row])
        self.assertEqual(vecstore.coverage(self.db, main, "first")["ratio"], 0)
        self.assertEqual(self.search(main)[0], [])
        del row["md5"]
        old_main = self.db.create_table("legacy", data=[row])
        self.assertEqual(vecstore.coverage(self.db, old_main, "first")["ratio"], 1)
        self.assertEqual(len(self.search(old_main)[0]), 1)

    def test_unchanged_coverage_is_reused_but_partition_writes_invalidate_results(self):
        main = self.db.create_table("chunks", data=[chunk()])
        part = self.partition("first", [vector(chunk())])
        with patch.object(library, "scan_arrow", wraps=library.scan_arrow) as scan:
            self.assertTrue(self.search(main)[0])
            self.assertTrue(self.search(main)[1]["cached"])
            self.assertTrue(self.search(main, "voltage")[0])
            self.assertEqual([c.args[0].name for c in scan.call_args_list], ["chunks", "vec_first"])
            part.update(values={"md5": "old"})
            hits, diag = self.search(main)
            self.assertEqual(hits, [])
            self.assertIn("vector:low_coverage", diag["degraded"])
            self.assertEqual([c.args[0].name for c in scan.call_args_list], ["chunks", "vec_first", "vec_first"])

    def test_mixed_uses_one_partition_handle_and_refreshes_query_contract(self):
        main = self.db.create_table("chunks", data=[chunk()])
        self.partition("first", [vector(chunk())])
        with patch.object(retrieval, "_channel_fts"), \
             patch.object(vecstore, "open_partition", wraps=vecstore.open_partition) as opened:
            self.assertTrue(retrieval.search(main, "VDD", mode="mixed", rerank=False))
            self.assertEqual(opened.call_count, 1)
            vecstore.upsert_partition_meta(self.db, "first", input_type_query="changed")
            self.assertTrue(retrieval.search(main, "VDD", mode="mixed", rerank=False))
            self.assertEqual(self.embed.call_args.kwargs["input_type_override"], "changed")
        with patch.object(library, "get_db", side_effect=AssertionError("FTS 不应读分区")), \
             patch.object(retrieval, "_channel_fts"):
            retrieval.search(main, "VDD", mode="fts", rerank=False)

    def test_same_version_replacement_invalidates_results_and_coverage(self):
        main = self.db.create_table("chunks", data=[chunk()])
        self.partition("first", [vector(chunk())])
        self.assertTrue(self.search(main)[0])
        new = self.replace(main, [chunk(md5="replacement")])
        hits, diag = self.search(new)
        self.assertEqual(hits, [])
        self.assertIn("vector:low_coverage", diag["degraded"])

    def test_same_version_partition_replacement_invalidates_results_and_coverage(self):
        main = self.db.create_table("chunks", data=[chunk()])
        part = self.partition("first", [vector(chunk())])
        self.assertTrue(self.search(main)[0])
        self.replace(part, [vector(chunk(md5="old"))])
        hits, diag = self.search(main)
        self.assertEqual(hits, [])
        self.assertIn("vector:low_coverage", diag["degraded"])

    def test_entity_snapshot_survives_reopen_not_replacement(self):
        main = self.db.create_table("chunks", data=[chunk()])
        self.assertEqual(entity.search(main, "VDD").index_source, "build")
        entity.reset_cache()
        reopened = lancedb.connect(str(self.path)).open_table("chunks")
        self.assertEqual(entity.search(reopened, "VDD").index_source, "snapshot")
        entity.reset_cache()
        new = self.replace(main, [chunk(md5="replacement", text="I2C address 0x6a")])
        result = entity.search(new, "I2C address")
        self.assertEqual(result.index_source, "build")
        self.assertEqual(result.direct_uids, (chunk()["uid"],))

    def test_entity_nested_category_applies_to_seeds_and_neighbors(self):
        rows = [chunk("cat/sub-extra/b.pdf"), chunk(), chunk("cat/sub/deeper/c.pdf")]
        main = self.db.create_table("chunks", data=rows)
        result = entity.search(main, "QMC6309 VDD", category="/cat\\sub/", seed_rows=rows, limit=2)
        self.assertEqual(result.seeds, 2)
        self.assertEqual(result.direct_uids, (rows[1]["uid"],))
        self.assertEqual(result.expanded_uids, (rows[2]["uid"],))
