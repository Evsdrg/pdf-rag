"""索引路径免重算迁移工具的回归测试。"""
import shutil
import tempfile
import unittest
from pathlib import Path

import lancedb

from backend import ingest, vecstore
from tools import migrate_paths


class MigratePathsTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.dir, True)
        self.db_path = self.dir / "index.lance"
        self.db = lancedb.connect(str(self.db_path))

        rows_main = []
        rows_vec = []
        for old_file, cat, text in (
            ("01_传感器/HLW8032.pdf", "01_传感器", "HLW8032 电能计量 220V"),
            ("04_电源管理/AMS1117.pdf", "04_电源管理", "AMS1117 LDO 3.3V"),
        ):
            uid = vecstore.make_uid(old_file, 0, 0)
            rows_main.append({
                "text": text, "file": old_file, "page": 0, "category": cat,
                "model_no": "M", "c_id": "", "version": "", "title": "T",
                "md5": "abc", "uid": uid,
            })
            rows_vec.append({
                "uid": uid, "file": old_file, "page": 0, "category": cat,
                "md5": "abc", "vector": [0.1, 0.2, 0.3, 0.4],
            })
        tbl = self.db.create_table("chunks", data=rows_main, schema=ingest.schema())
        ingest.ensure_fts_index(tbl)
        part = vecstore.ensure_partition(self.db, "m__4__", 4)
        part.add(rows_vec)

    def test_dry_run_and_execute_preserve_rows_and_recompute_uids(self):
        mapping = {
            "01_传感器/HLW8032.pdf": "06_传感器/电能计量/HLW8032.pdf",
            "04_电源管理/AMS1117.pdf": "07_电源转换/LDO线性稳压/AMS1117.pdf",
        }
        dry = migrate_paths.migrate(self.db_path, mapping, execute=False)
        self.assertEqual(dry["main_changed"], 2)
        self.assertEqual(dry["partitions"]["vec_m__4__"]["changed"], 2)

        done = migrate_paths.migrate(self.db_path, mapping, execute=True)
        self.assertEqual(done["main_changed"], 2)

        db = lancedb.connect(str(self.db_path))
        main_rows = {r["file"]: r for r in db.open_table("chunks").to_arrow().to_pylist()}
        vec_rows = {r["file"]: r for r in db.open_table("vec_m__4__").to_arrow().to_pylist()}
        self.assertEqual(set(main_rows), set(mapping.values()))
        self.assertEqual(set(vec_rows), set(mapping.values()))
        for new_file in mapping.values():
            expected_uid = vecstore.make_uid(new_file, 0, 0)
            self.assertEqual(main_rows[new_file]["uid"], expected_uid)
            self.assertEqual(vec_rows[new_file]["uid"], expected_uid)
            self.assertEqual(main_rows[new_file]["category"], new_file.split("/")[0])
        # FTS 索引仍然可用
        hits = db.open_table("chunks").search("HLW8032", query_type="fts").limit(5).to_list()
        self.assertEqual(hits[0]["file"], "06_传感器/电能计量/HLW8032.pdf")


if __name__ == "__main__":
    unittest.main()
