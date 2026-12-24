"""Grouped evaluation tests; original test cases and fixtures retained."""
import shutil
import tempfile
import unittest
from pathlib import Path
import lancedb
from backend import ingest, vecstore
from tools import migrate_paths
import json
import pathlib
import subprocess
import sys
from tools import rename_manuals
from tests.fixtures import REPO_ROOT
from tests.fixtures import integration


# migrate_paths
# 索引路径免重算迁移工具的回归测试。

@integration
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


# rename_tools
# 手册重命名工具的离线测试(只碰临时目录,不读真实手册库)。
#
# 命名方案与执行器都是写入路径的辅助工具,出错代价高(改错名要重跑索引、
# 覆盖可能丢文件),所以这里把 2026-11 那批 424 个文件暴露过的形态逐条钉住。

ROOT = REPO_ROOT


sys.path.insert(0, str(ROOT))


def plan(rel: str) -> str | None:
    row = rename_manuals.plan_one(rel)
    return row[1] if row else None


class SkipTest(unittest.TestCase):
    """已经清晰的命名不该被"统一风格"改掉 —— 改名要重跑索引。"""

    def test_lichuang_c_id_untouched(self):
        self.assertIsNone(plan(
            "04_电源管理/C18190088_线性稳压器(LDO)_AMS1117-3.3V-JSM_规格书_WJ1199429.PDF"))

    def test_plain_part_number_untouched(self):
        for rel in ("09_MCU与SoC/BH1750FVI-TR.PDF", "04_电源管理/MPU-9250.pdf"):
            self.assertIsNone(plan(rel), rel)

    def test_separator_only_difference_is_not_worth_reindex(self):
        # 只差 - 与 _ 时跳过:收益低,却要重跑整个文件的索引
        self.assertIsNone(plan("02_存储/XT25BF128F-W.pdf"))


class ModelTest(unittest.TestCase):
    def test_sequence_and_vendor_prefix_is_recognised(self):
        # 序号+厂商会被 parse_meta 当成料号,必须先判为"需要改名"
        self.assertTrue(rename_manuals.needs_rename("01-Quectel_EG800Z_V1.0"))
        self.assertEqual(plan("03_无线模块/01-Quectel_EG800Z_V1.0.pdf"),
                         "03_无线模块/Quectel_EG800Z_V1.0.pdf")

    def test_project_number_is_dropped(self):
        self.assertEqual(plan("09_MCU与SoC/1018265944-MSM8916原理图设计指南V1-0-1.pdf"),
                         "09_MCU与SoC/MSM8916_原理图设计指南_V1-0-1.pdf")


class VersionTest(unittest.TestCase):
    def test_version_kept_verbatim(self):
        # 只去空格,不改大小写、不补零
        for rel, expected in (
            ("02_存储/XTX_SPI_NOR_XT25BF128F-W_Rev 1.1.pdf",
             "02_存储/XTX_XT25BF128F-W_NOR+FLASH_SPI_Rev1.1.pdf"),
            ("09_MCU与SoC/DS_HC32F334系列数据手册_Rev1.10.pdf",
             "09_MCU与SoC/HC32F334_数据手册_Rev1.10.pdf"),
        ):
            self.assertEqual(plan(rel), expected, rel)

    def test_version_glued_to_doc_word_is_not_split(self):
        # `HPM67006400ErrataV24` 的 V24 紧贴 Errata,是文档名的一部分;
        # 拆成 Errata_V24 会让人误以为是独立版本字段。
        self.assertEqual(plan("09_MCU与SoC/HPM67006400ErrataV24.pdf"),
                         "09_MCU与SoC/HPM67006400_ErrataV24.pdf")

    def test_split_version_requires_separator(self):
        self.assertEqual(rename_manuals.split_version("ErrataV24"), ("ErrataV24", ""))
        self.assertEqual(rename_manuals.split_version("手册_Rev M"),
                         ("手册", "RevM"))


class VendorTest(unittest.TestCase):
    def test_vendor_is_kept(self):
        # 目录已表达厂商,但文件名里的厂商仍是有效区分信息(用户确认保留)
        out = plan("08_分立器件与无源/KEMET T491 钽电容 规格书.pdf")
        self.assertIsNotNone(out)
        self.assertTrue(out.startswith("08_分立器件与无源/KEMET_"), out)
        self.assertIn("T491", out)

    def test_vendor_is_not_duplicated(self):
        # 型号本身已含厂商缩写时,不能再叠一层厂商前缀
        out = plan("02_存储/XTX_SPI_NOR_XT25BF128F-W_Rev 1.1.pdf")
        self.assertEqual(out.count("XTX"), 1, out)


class CategoryTest(unittest.TestCase):
    def test_storage_category_is_normalised(self):
        out = plan("02_存储/W25Q256JV SPI RevR 05042026 Plus.pdf")
        self.assertEqual(out, "02_存储/W25Q256JV_NOR+FLASH_SPI_RevR.pdf")

    def test_spi_stays_descriptive_outside_storage(self):
        # LTE-EC71X 的 SPI 是开发主题,不能当器件类别
        out = plan("03_无线模块/Tastek LTE-EC71X SPI 开发指导_V1.2.pdf")
        self.assertIsNotNone(out)
        self.assertNotIn("NOR", out)


class GenericDocTest(unittest.TestCase):
    def test_generic_doc_uses_registered_meta(self):
        self.assertEqual(plan("10_开发板资料/CH592/EVT/PUB/CH592评估版说明书.pdf"),
                         "10_开发板资料/CH592/EVT/PUB/CH592_评估板说明书.pdf")

    def test_generic_doc_never_borrows_directory_model(self):
        # 通用文档继承目录型号会造出不存在的料号(实测 6 个沁恒文档被标成 CH592)。
        # 目录名里出现 CH592 是正常的,这里只校验**文件名**不含型号。
        out = plan("10_开发板资料/CH592/EVT/EXAM/I2C/I2C接口使用指南.PDF")
        self.assertIsNotNone(out)
        filename = pathlib.PurePosixPath(out).name
        self.assertNotIn("CH592", filename, out)
        self.assertIn("I2C", filename, out)


@integration
class ApplyRenameTest(unittest.TestCase):
    def test_dry_run_does_not_touch_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp) / "manuals"
            (root / "02_存储").mkdir(parents=True)
            src = root / "02_存储" / "W25Q256JV SPI RevR.pdf"
            src.write_bytes(b"%PDF-1.4 fake")
            plan_file = pathlib.Path(tmp) / "plan.tsv"
            plan_file.write_text(
                "02_存储/W25Q256JV SPI RevR.pdf\t02_存储/W25Q256JV_RevR.pdf\n",
                encoding="utf-8")

            result = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "apply_rename.py"),
                 "--root", str(root), "--plan", str(plan_file),
                 "--backup", str(pathlib.Path(tmp) / "bk")],
                capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertTrue(src.exists(), "演练不该动文件")
            self.assertFalse((root / "02_存储" / "W25Q256JV_RevR.pdf").exists())

    def test_execute_then_rollback_restores_original(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp) / "manuals"
            (root / "02_存储").mkdir(parents=True)
            src = root / "02_存储" / "W25Q256JV SPI RevR.pdf"
            src.write_bytes(b"%PDF-1.4 fake")
            plan_file = pathlib.Path(tmp) / "plan.tsv"
            plan_file.write_text(
                "02_存储/W25Q256JV SPI RevR.pdf\t02_存储/W25Q256JV_RevR.pdf\n",
                encoding="utf-8")
            backup = pathlib.Path(tmp) / "bk"

            result = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "apply_rename.py"),
                 "--root", str(root), "--plan", str(plan_file),
                 "--backup", str(backup), "--execute"],
                capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            renamed = root / "02_存储" / "W25Q256JV_RevR.pdf"
            self.assertTrue(renamed.exists())
            self.assertFalse(src.exists())

            manifest = json.loads((backup / "rename-manifest.json").read_text())
            self.assertEqual(len(manifest["entries"]), 1)
            self.assertEqual(renamed.read_bytes(), b"%PDF-1.4 fake")

            self.assertTrue((backup / "rollback.sh").exists())
            subprocess.run([sys.executable, str(backup / "rollback.py")],
                           check=True, capture_output=True)
            self.assertTrue(src.exists())
            self.assertFalse(renamed.exists())

    def test_existing_target_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp) / "manuals"
            root.mkdir()
            src = root / "a b.pdf"
            src.write_bytes(b"source")
            dst = root / "ab.pdf"
            dst.write_bytes(b"existing")
            plan_file = pathlib.Path(tmp) / "plan.tsv"
            plan_file.write_text("a b.pdf\tab.pdf\n", encoding="utf-8")

            result = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "apply_rename.py"),
                 "--root", str(root), "--plan", str(plan_file),
                 "--backup", str(pathlib.Path(tmp) / "bk"), "--execute"],
                capture_output=True, text=True)
            # 前置校验就该拒绝,而不是覆盖
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(dst.read_bytes(), b"existing")
            self.assertTrue(src.exists())


if __name__ == "__main__":
    unittest.main()
