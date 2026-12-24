"""Grouped documents tests; original test cases and fixtures retained."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import lancedb
from backend import agent_api, config, doc_utils, ingest, library
import os
import hashlib
from types import SimpleNamespace
from fastapi.testclient import TestClient
from backend import agent_documents, main
from tests.fixtures import integration


# archive_basics
# 通用知识库/档案第一阶段优化：多级目录分类过滤与 Markdown frontmatter 解析。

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


# paths
# 路径边界防护:resolve_under 是所有读页/原文端点的安全闸门。

class ResolveUnderTest(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()
        os.makedirs(os.path.join(self.root, "01_x"))
        with open(os.path.join(self.root, "01_x", "a.pdf"), "w") as f:
            f.write("x")

    def test_normal_relative_path(self):
        full = doc_utils.resolve_under(self.root, "01_x/a.pdf")
        self.assertEqual(full, os.path.realpath(os.path.join(self.root, "01_x", "a.pdf")))

    def test_root_itself_allowed(self):
        self.assertEqual(doc_utils.resolve_under(self.root, "."), os.path.realpath(self.root))

    def test_absolute_path_rejected(self):
        # os.path.join 遇绝对路径会丢前缀,不设防等于任意文件读
        with self.assertRaises(FileNotFoundError):
            doc_utils.resolve_under(self.root, "/etc/passwd")

    def test_dotdot_traversal_rejected(self):
        with self.assertRaises(FileNotFoundError):
            doc_utils.resolve_under(self.root, "../../etc/passwd")

    def test_mixed_separator_traversal_rejected(self):
        # Linux 把 ..\..\x 当普通文件名,归一为 / 后必须按穿越拦截(fail-closed)
        with self.assertRaises(FileNotFoundError):
            doc_utils.resolve_under(self.root, "..\\..\\x")

    def test_backslash_separator_normalized(self):
        # 语料路径是正斜杠;Windows 风格输入归一后应能命中同一文件
        full = doc_utils.resolve_under(self.root, "01_x\\a.pdf")
        self.assertEqual(full, os.path.realpath(os.path.join(self.root, "01_x", "a.pdf")))

    def test_deep_inside_still_allowed(self):
        os.makedirs(os.path.join(self.root, "a", "b", "c"))
        full = doc_utils.resolve_under(self.root, "a/b/c/../..")
        self.assertTrue(full.startswith(os.path.realpath(self.root) + os.sep))


# source_versions
# Cross-generation library handles and version-pinned reads of live sources.

@integration
class SourceVersionTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / 'db'
        self.enterContext(patch.multiple(config, PDF_ROOT=str(self.root), DB_PATH=str(self.db_path)))
        for reset in (library.reset_table, agent_documents.clear_cache):
            reset()
            self.addCleanup(reset)

    def test_same_path_same_version_swap_reopens_table_without_manual_reset(self):
        incoming = self.root / 'new'
        for path, value in ((self.db_path, 'A'), (incoming, 'B')):
            lancedb.connect(str(path)).create_table('chunks', data=[{'file': value}])
        old = library.get_table()
        identity = library.table_identity(old)
        self.assertIsNotNone(identity)
        self.assertEqual(identity, library.table_identity(lancedb.connect(str(self.db_path)).open_table('chunks')))
        self.db_path.rename(self.root / 'previous')
        incoming.rename(self.db_path)
        current = library.get_table()
        self.assertIsNot(current, old)
        self.assertEqual(old.version, current.version)
        self.assertNotEqual(identity, library.table_identity(current))
        self.assertEqual(library.scan_columns(current, ['file']), [{'file': 'B'}])
        self.assertIsNone(library.table_identity(SimpleNamespace(version=1)))

    def test_markdown_code_is_neither_a_page_nor_a_heading(self):
        path = self.root / 'guide.md'
        text = ('# Setup\n````sh\n# not a section\n```\n## still code\n````\n'
                '## Data\nValue\n~~~\n# also code\n~~~\n# Usage\nDone')
        path.write_text(text, encoding='utf-8')
        outline = agent_api.get_outline('guide.md')
        self.assertEqual(outline['total_pages'], 2)
        self.assertEqual([(entry['title'], entry['page']) for entry in outline['outline']],
                         [('Setup', 1), ('Data', 1), ('Usage', 2)])
        self.assertIn('# not a section', agent_api.read_page('guide.md', 1)['text'])

    def test_external_category_uses_logical_file_prefix(self):
        table = SimpleNamespace(version=1)
        row = {'category': 'LCSC', 'file': 'external/LCSC/C123/guide.pdf'}
        with patch.object(library, 'files_index', return_value=[row]), \
                patch.object(library, 'categories', return_value=['LCSC']):
            self.assertIn('external/LCSC/C123', library.category_prefixes(table))
            self.assertTrue(library.category_matches('LCSC', row['file'], 'external/LCSC/C123'))

    def test_expected_hash_pins_all_reads_and_reuses_digest_across_pages(self):
        path = self.root / 'guide.md'
        path.write_text('# VDD\n2.7 V\n# Current\n1 mA', encoding='utf-8')
        expected = hashlib.md5(path.read_bytes()).hexdigest()
        with patch('hashlib.file_digest', wraps=hashlib.file_digest) as digest:
            first = agent_api.read_page('guide.md', 1, expected_md5=expected)
            self.assertEqual(first['source_md5'], expected)
            agent_api.read_pages('guide.md', '1,2', expected_md5=expected.upper())
            self.assertEqual(digest.call_count, 1)
        section = agent_api.get_outline('guide.md')['outline'][0]['section_id']
        path.write_text('# VDD\n1.2 V\n# Current\n1 mA', encoding='utf-8')
        for fn, arg in [(agent_api.read_page, 1), (agent_api.read_pages, '1-2'),
                        (agent_api.read_section, section)]:
            result, status = agent_api.invoke(fn, 'guide.md', arg, expected_md5=expected)
            self.assertEqual((status, result['error']['code']), (409, 'SOURCE_CHANGED'))
        self.assertIn('1.2 V', agent_api.read_page('guide.md', 1)['text'])

    def test_pinned_reader_rejects_replacement_during_extraction(self):
        path = self.root / 'guide.md'
        path.write_text('# Initial\n2.7 V', encoding='utf-8')
        expected = hashlib.md5(path.read_bytes()).hexdigest()
        with self.assertRaises(agent_documents.SourceChanged):
            with agent_documents.Reader('guide.md', expected) as reader:
                path.write_text('# New\n1.2 V', encoding='utf-8')
                reader.page(1)

    def test_rest_mismatch_and_all_out_of_range_are_actionable(self):
        (self.root / 'guide.md').write_text('# First\nTest', encoding='utf-8')
        with TestClient(main.app) as client:
            params = {'file': 'guide.md', 'page': 1, 'expected_md5': '0' * 32}
            r = client.get('/api/v2/page', params=params)
            self.assertEqual((r.status_code, r.json()['error']['code']), (409, 'SOURCE_CHANGED'))
            params['expected_md5'] = 'invalid'
            self.assertEqual(client.get('/api/v2/page', params=params).status_code, 400)
            batch = client.get('/api/v2/pages', params={'file': 'guide.md', 'pages': '2,3'})
            self.assertEqual((batch.status_code, batch.json()['error']['code']), (400, 'PAGE_OUT_OF_RANGE'))
            mixed = client.get('/api/v2/pages', params={'file': 'guide.md', 'pages': '1,3'}).json()
            self.assertEqual(mixed['pages'][1]['error']['code'], 'PAGE_OUT_OF_RANGE')


if __name__ == "__main__":
    unittest.main()
