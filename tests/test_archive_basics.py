"""通用知识库/档案第一阶段优化：多级目录分类过滤与 Markdown frontmatter 解析。"""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import lancedb

from backend import agent_api, config, doc_utils, ingest, library, retrieval


class SubcategoryFilterTest(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = str(Path(self.tmpdir.name) / "index.lance")
        self.db = lancedb.connect(self.db_path)
        rows = [
            {
                "uid": "u1",
                "file": "01_MCU/WCH/CH592.pdf",
                "page": 0,
                "category": "01_MCU",
                "model_no": "CH592",
                "c_id": "",
                "version": "1.9",
                "title": "CH592",
                "md5": "m1",
                "text": "CH592 低功耗睡眠模式电流 1.5uA",
            },
            {
                "uid": "u2",
                "file": "01_MCU/WCH2/CH999.pdf",
                "page": 0,
                "category": "01_MCU",
                "model_no": "CH999",
                "c_id": "",
                "version": "1.0",
                "title": "CH999",
                "md5": "m2",
                "text": "CH999 低功耗睡眠模式电流 9.9uA",
            },
            {
                "uid": "u3",
                "file": "01_MCU/ESP32/ESP32-C3.pdf",
                "page": 0,
                "category": "01_MCU",
                "model_no": "ESP32-C3",
                "c_id": "",
                "version": "1.0",
                "title": "ESP32-C3",
                "md5": "m3",
                "text": "ESP32-C3 低功耗睡眠模式电流 5.0uA",
            },
            {
                "uid": "u4",
                "file": "notes/readme.md",
                "page": 0,
                "category": "notes",
                "model_no": "",
                "c_id": "",
                "version": "",
                "title": "README",
                "md5": "m4",
                "text": "通用知识库说明文档",
            },
        ]
        self.table = self.db.create_table("chunks", rows, schema=ingest.schema())
        ingest.ensure_fts_index(self.table)
        library.reset_table()
        library._META_CACHE.clear()
        retrieval.reset_cache()

    def tearDown(self):
        retrieval.reset_cache()
        library._META_CACHE.clear()
        library.reset_table()
        self.tmpdir.cleanup()

    def test_category_tree_and_subcategory_filtering(self):
        tree = library.category_tree(self.table)
        self.assertEqual(tree["01_MCU"], ["01_MCU/ESP32", "01_MCU/WCH", "01_MCU/WCH2"])
        self.assertEqual(tree["notes"], [])
        self.assertIn("01_MCU/WCH", library.category_prefixes(self.table))

        with patch.object(library, "get_table", return_value=self.table), \
             patch.object(config, "DB_PATH", self.db_path):
            cats = agent_api.list_categories()
            self.assertEqual(cats["categories"], ["01_MCU", "notes"])
            self.assertEqual(cats["subcategories"]["01_MCU"], ["01_MCU/ESP32", "01_MCU/WCH", "01_MCU/WCH2"])

            listed = agent_api.list_files(category="01_MCU/WCH/")
            self.assertEqual([f["file"] for f in listed["files"]], ["01_MCU/WCH/CH592.pdf"])

            with self.assertRaises(library.LibraryError) as ctx:
                agent_api.list_files(category="01_MCU/MISSING")
            self.assertEqual(ctx.exception.code, "CATEGORY_NOT_FOUND")

            fts_hits = agent_api.search("低功耗睡眠模式", category="01_MCU/WCH", mode="fts", rerank=False)
            self.assertEqual([r["file"] for r in fts_hits["results"]], ["01_MCU/WCH/CH592.pdf"])

            sub_hits = agent_api.search("CH592", category="01_MCU/WCH", mode="fts", rerank=False)
            self.assertEqual([r["file"] for r in sub_hits["results"]], ["01_MCU/WCH/CH592.pdf"])

            grep_hits = agent_api.grep("睡眠模式", category="01_MCU/WCH")
            self.assertEqual([r["file"] for r in grep_hits["results"]], ["01_MCU/WCH/CH592.pdf"])


class MarkdownFrontmatterTest(unittest.TestCase):
    def test_split_frontmatter_and_ignore_yaml_comments_in_outline(self):
        raw = (
            "\ufeff---\n"
            "# YAML comment should not become an H1 heading\n"
            "title: \"研发归档规范\"\n"
            "version: '2.1'\n"
            "category: standards\n"
            "tags:\n"
            "  - internal\n"
            "nested:\n"
            "  title: ignored_nested_title\n"
            "---\n"
            "# 正文总则\n"
            "正文内容包含关键字段。\n"
        )
        meta, body = doc_utils.split_md_frontmatter(raw)
        self.assertEqual(meta["title"], "研发归档规范")
        self.assertEqual(meta["version"], "2.1")
        self.assertEqual(meta["category"], "standards")
        self.assertTrue(body.startswith("# 正文总则"))

        unclosed_meta, unclosed_body = doc_utils.split_md_frontmatter("---\ntitle: broken\n# Heading")
        self.assertEqual(unclosed_meta, {})
        self.assertIn("title: broken", unclosed_body)

        with tempfile.TemporaryDirectory() as tmpdir:
            md_path = Path(tmpdir) / "spec.md"
            md_path.write_text(raw, encoding="utf-8")

            outline = doc_utils.md_outline(str(md_path))
            self.assertEqual(outline, [{"level": 1, "title": "正文总则", "page": 1}])

            pages = doc_utils.md_pages(str(md_path))
            self.assertEqual(len(pages), 1)
            self.assertNotIn("YAML comment", pages[0])
            self.assertNotIn("tags:", pages[0])
            self.assertIn("正文内容包含关键字段", pages[0])

            extracted_meta, chunks = ingest.extract_chunks(str(md_path), "spec.md", "", tmpdir)
            self.assertEqual(extracted_meta["title"], "研发归档规范")
            self.assertEqual(extracted_meta["version"], "2.1")
            self.assertEqual(extracted_meta["category"], "standards")
            self.assertTrue(any("正文内容包含关键字段" in text for text, _ in chunks))


if __name__ == "__main__":
    unittest.main()
