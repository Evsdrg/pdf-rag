"""Independent static adapter tests; no network or user corpus required."""
import hashlib
import json
from pathlib import Path
import tempfile
import struct
import unittest
from unittest.mock import patch
import warnings
import zipfile
from tests.fixtures import symlink_or_skip
from backend import document_contract as dc
from tests.fixtures import integration


NS = "http://www.w3.org/1999/xhtml"


CONT = '''<?xml version="1.0"?>
<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
<rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>'''


def xhtml(body):
    return f'<html xmlns="{NS}" xmlns:epub="http://www.idpf.org/2007/ops" lang="zh"><head><title>不该入正文</title></head><body>{body}</body></html>'


def members(epub2=False):
    navitem = '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>' if epub2 else '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
    package = f'''<?xml version="1.0"?>
    <package xmlns="http://www.idpf.org/2007/opf" version="{'2.0' if epub2 else '3.0'}" unique-identifier="uid">
    <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>虚构书 Title</dc:title><dc:identifier id="uid">urn:example:testbook</dc:identifier><dc:creator>虚构作者</dc:creator><dc:language>zh</dc:language></metadata>
    <manifest>
      <item id="b" href="Text/b.xhtml" media-type="application/xhtml+xml"/>
      <item id="a" href="Text/a%20chapter.xhtml" media-type="application/xhtml+xml"/>
      <item id="noise" href="Text/noise.xhtml" media-type="application/xhtml+xml"/>
      <item id="notes" href="Text/notes.xhtml" media-type="application/xhtml+xml"/>
      {navitem}
    </manifest><spine {'toc="ncx"' if epub2 else ''}><itemref idref="a"/><itemref idref="b"/><itemref idref="notes" linear="no"/><itemref idref="b"/></spine>
    </package>'''
    nav = xhtml('''<nav epub:type="toc"><ol><li><a href="Text/a%20chapter.xhtml#chapter">第一章</a><ol><li><a href="Text/a%20chapter.xhtml#detail">细节</a></li></ol></li><li><a href="Text/b.xhtml">第二章</a></li></ol></nav>''')
    ncx = '''<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
    <ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap><navPoint id="p1"><navLabel><text>第一章</text></navLabel><content src="Text/a%20chapter.xhtml#chapter"/>
    <navPoint id="p2"><navLabel><text>细节</text></navLabel><content src="Text/a%20chapter.xhtml#detail"/></navPoint>
    </navPoint><navPoint id="p3"><navLabel><text>第二章</text></navLabel><content src="Text/b.xhtml"/></navPoint></navMap></ncx>'''
    a = xhtml('''<section id="chapter"><h1>第一章</h1><p id="b1">正文 <strong>alpha</strong> 与<ruby>漢<rp>(</rp><rt>かん</rt><rp>)</rp></ruby>字。<a epub:type="noteref" href="notes.xhtml#n1">注一</a></p><h2 id="detail">细节</h2><p lang="en">Beta gamma<br/>Second line.</p>
    <table><caption>虚构参数</caption><tr><th>参数</th><th>值</th></tr><tr><td>容量</td><td>12 uF</td></tr></table>
    <p>安全链接<a href="https://example.invalid/not-fetch">外部</a></p><script>SECRET_SCRIPT</script><style>SECRET_CSS</style><p hidden="hidden">HIDDEN</p><figure><img src="missing.png" alt="示意图"/><figcaption>示意图注</figcaption></figure></section>''')
    b = xhtml('<h1 id="b">第二章</h1><p>重复的资源，每次 spine 定位不同。</p>')
    notes=xhtml('<aside epub:type="footnote" id="n1"><p>注一：合成样本。</p><p><a href="a%20chapter.xhtml#b1">回到正文</a></p></aside>')
    return {
        "mimetype":b"application/epub+zip","META-INF/container.xml":CONT,"OEBPS/package.opf":package,
        "OEBPS/nav.xhtml":nav, "OEBPS/toc.ncx":ncx, "OEBPS/Text/a chapter.xhtml":a,"OEBPS/Text/b.xhtml":b,
        "OEBPS/Text/noise.xhtml":xhtml("<p>NONSPINE_NOISE</p>"),"OEBPS/Text/notes.xhtml":notes}


@integration
class DocumentContractTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def make_epub(self, data=None):
        path = self.root / "test.epub"
        with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as z:
            for k, v in (members() if data is None else data).items():
                z.writestr(k, v, compress_type=zipfile.ZIP_STORED if k == "mimetype" else None)
        return path

    def records(self, path, **kw):
        rows = list(dc.iter_document(path, **kw))
        self.assertEqual(rows[0]["type"], "document")
        self.assertEqual(rows[0]["source_sha256"], hashlib.sha256(path.read_bytes()).hexdigest())
        self.assertEqual(rows[0]["source_md5"], hashlib.md5(path.read_bytes(), usedforsecurity=False).hexdigest())
        json.dumps(rows, ensure_ascii=False)
        return rows

    def assert_roundtrip(self, path, rows):
        blocks = [row for row in rows if row["type"] == "block"]
        self.assertTrue(blocks)
        keys = set()
        for row in blocks:
            loc = row["locator"]
            self.assertEqual(loc["normalized_end"] - loc["normalized_start"], len(row["text"]))
            self.assertLessEqual(len(row["text"]), loc["max_chars"])
            self.assertEqual(loc["text_sha256"], hashlib.sha256(row["text"].encode()).hexdigest())
            key = (loc["spine_index"], loc["block_index"])
            self.assertNotIn(key, keys)
            keys.add(key)
            self.assertEqual(dc.read_locator(path, json.loads(json.dumps(loc))), row["text"])
        return blocks

    def test_epub3_spine_nav_notes_and_chunks(self):
        path = self.make_epub()
        rows = self.records(path, max_chars=23)
        self.assertEqual(rows[0]["format"], "epub")
        self.assertEqual(rows[0]["title"], "虚构书 Title")
        self.assertEqual(rows[0]["page_basis"], "epub_spine")
        self.assertEqual(rows[0]["total_units"], 4)
        self.assertEqual(rows, self.records(path, max_chars=23))
        nav = [r for r in rows if r["type"] == "navigation"]
        self.assertEqual(nav[1]["path"], ["第一章", "细节"])
        blocks = self.assert_roundtrip(path, rows)
        self.assertEqual(sorted({b["locator"]["spine_index"] for b in blocks}), [1, 2, 3, 4])
        joined = "".join(b["text"] for b in blocks)
        for noise in ("NONSPINE_NOISE", "SECRET_SCRIPT", "SECRET_CSS", "HIDDEN", "不该入正文"):
            self.assertNotIn(noise, joined)
        self.assertIn("容量 | 12 uF", joined)
        self.assertTrue(any(b.get("note") and not b["linear"] for b in blocks))
        self.assertTrue(any(b.get("language") == "en" for b in blocks))
        self.assertTrue(any(any(x.get("fragment") == "n1" for x in b.get("links", [])) for b in blocks))
        repeats = [b for b in blocks if b["text"] == "第二章"]
        self.assertEqual([b["locator"]["spine_index"] for b in repeats], [2, 4])

    def test_epub2_ncx_and_xml_external_dtd_never_loaded(self):
        path = self.make_epub(members(True))
        rows = self.records(path)
        self.assertEqual(rows[0]["version"], "2.0")
        self.assertEqual([r["path"] for r in rows if r["type"] == "navigation"][1], ["第一章", "细节"])

    def test_html_static_and_inferred_chapter(self):
        path = self.root / "book.html"
        path.write_text('<html lang="zh"><head><title>书</title></head><body><p>第一回 试验标题<br/>' +
                        "原文。" * 55 +
                        '</p><p>下一段</p><script>NO_SCRIPT</script><a href="https://example.invalid">外链</a></body></html>',
                        encoding="utf-8")
        rows = self.records(path, max_chars=30)
        self.assertEqual(rows[0]["format"], "html")
        self.assertEqual(rows[0]["title"], "书")
        blocks = self.assert_roundtrip(path, rows)
        self.assertTrue(any(b.get("chapter_hint_source") == "inferred_line" and "第一回" in b["chapter_hint"] for b in blocks))
        self.assertTrue(all("NO_SCRIPT" not in b["text"] for b in blocks))
        self.assertTrue(any(any(link["external"] for link in b.get("links", [])) for b in blocks))
        self.assertTrue(all(b["locator"]["page_basis"] == "html_document" for b in blocks))

    def test_txt_stream_segments_and_bom(self):
        path = self.root / "long.txt"
        original = "第一回 试验\n" + "AB中文。" * 30 + "\n\n附录\n" + "末" * 30
        path.write_text(original, encoding="utf-16")
        rows = self.records(path, max_chars=20)
        self.assertEqual(rows[0]["metadata"]["encoding"], "utf-16")
        blocks = self.assert_roundtrip(path, rows)
        self.assertTrue(any(b.get("chapter_hint") == "第一回 试验" for b in blocks))
        self.assertIn("附录", "".join(b["text"] for b in blocks))
        self.assertTrue(all(b["locator"]["page_basis"] == "text_segment" for b in blocks))

    def test_txt_large_line_is_bounded(self):
        path = self.root / "line.txt"
        path.write_text("文" * (dc.TEXT_SEGMENT_CHARS + 13), encoding="utf-8")
        rows = self.records(path, max_chars=1013)
        bs = [r for r in rows if r["type"]=="block"]
        self.assertEqual({b["locator"]["spine_index"] for b in bs}, {1, 2})
        self.assertEqual(sum(len(b["text"]) for b in bs), dc.TEXT_SEGMENT_CHARS + 13)
        self.assertTrue(all(len(b["text"]) <= 1013 for b in bs))
        self.assertEqual(dc.read_locator(path, bs[-1]["locator"]), bs[-1]["text"])

    def test_md_matches_legacy_h1_and_offsets(self):
        from backend import doc_utils
        path = self.root / "source.markdown"
        raw = '---\ntitle: 书名\n---\n# 一\n**正文** [链接](https://example.invalid)\n```\n# 非章节\n```\n## 小节\n第二段\n# 二\n尾部'
        path.write_text(raw, encoding="utf-8")
        rows = self.records(path, max_chars=24)
        self.assertEqual(rows[0]["title"], "书名")
        self.assertEqual(rows[0]["page_basis"], "h1_section")
        old_pages = doc_utils.md_pages_from_text(raw)
        self.assertEqual(rows[0]["total_units"], len(old_pages))
        for b in self.assert_roundtrip(path, rows):
            loc = b["locator"]
            self.assertEqual(b["text"], old_pages[loc["spine_index"]-1][loc["normalized_start"]:loc["normalized_end"]])
        toc = [r["title"] for r in rows if r["type"] == "navigation"]
        self.assertEqual(toc, ["一", "小节", "二"])

    def test_pdf_native_physical_and_empty_page_no_ocr(self):
        import pymupdf
        path = self.root / "source.pdf"
        with pymupdf.open() as doc:
            page = doc.new_page()
            page.insert_text((72, 72), "native text in physical page")
            doc.new_page()
            doc.set_metadata({"title": "Synthetic PDF"})
            doc.save(path)
        rows = self.records(path, max_chars=17)
        self.assertEqual(rows[0]["title"], "Synthetic PDF")
        self.assertEqual(rows[0]["page_basis"], "physical")
        self.assertEqual(rows[0]["total_units"], 2)
        self.assertTrue(any(r.get("code") == "PAGE_TEXT_EMPTY" and r["physical_page"] == 2 for r in rows))
        blocks = self.assert_roundtrip(path, rows)
        self.assertTrue(all(b["locator"]["physical_page"] == 1 for b in blocks))

    def test_source_change_rejected_and_locator_fields_not_trusted(self):
        path = self.root / "source.txt"
        path.write_text("alpha repeated beta", encoding="utf-8")
        block = next(r for r in self.records(path) if r["type"] == "block")
        loc = block["locator"]
        for field, value, expected in (("fragment", "../../etc/passwd", "INVALID_LOCATOR"),
                                       ("normalized_start", 1, "INVALID_LOCATOR"),
                                       ("text_sha256", "1"*64, "INVALID_LOCATOR"),
                                       ("parser_version", "unknown", "LOCATOR_VERSION_MISMATCH"),
                                       ("spine_index", True, "INVALID_LOCATOR"),
                                       ("source_sha256", "0"*64, "SOURCE_CHANGED")):
            with self.subTest(field=field):
                changed = {**loc, field: value}
                with self.assertRaises(dc.DocumentError) as caught:
                    dc.read_locator(path, changed)
                self.assertEqual(caught.exception.code, expected)
        path.write_text("ALPHA repeated beta", encoding="utf-8")
        with self.assertRaises(dc.DocumentError) as caught:
            dc.read_locator(path, loc)
        self.assertEqual(caught.exception.code, "SOURCE_CHANGED")

    def test_midstream_mutation_does_not_complete(self):
        path = self.root / "changing.txt"
        path.write_text("before\n\nafter", encoding="utf-8")
        iterator = dc.iter_document(path)
        next(iterator)  # snapshot already made
        path.write_text("replacement", encoding="utf-8")
        with self.assertRaises(dc.DocumentError) as caught:
            list(iterator)
        self.assertEqual(caught.exception.code, "SOURCE_CHANGED")

    def test_unsafe_zip_and_encryption_fail_closed(self):
        for name, data, code in (
            ("traversal", {**members(), "../escape": "bad"}, "DOCUMENT_UNREADABLE"),
            ("ratio", {**members(), "bomb.txt": b"a"*3_000_000}, "DOCUMENT_UNREADABLE"),
            ("drm", {**members(), "META-INF/rights.xml": "<rights/>"}, "DOCUMENT_ENCRYPTED"),
            ("encryption", {**members(), "META-INF/encryption.xml":
                '<encryption><EncryptedData><EncryptionMethod Algorithm="unknown"/><CipherData><CipherReference URI="OEBPS/Text/b.xhtml"/></CipherData></EncryptedData></encryption>'},
                "DOCUMENT_ENCRYPTED"),
            ("entity", {**members(), "OEBPS/package.opf": '<!DOCTYPE x [<!ENTITY boom "x">]><x>&boom;</x>'}, "DOCUMENT_UNREADABLE"),
        ):
            with self.subTest(name=name):
                path = self.make_epub(data)
                with self.assertRaises(dc.DocumentError) as caught:
                    list(dc.iter_document(path))
                self.assertEqual(caught.exception.code, code)
        self.assertFalse((self.root.parent / "escape").exists())

    def test_duplicate_zip_member(self):
        path = self.make_epub()
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            with zipfile.ZipFile(path, "a") as z:
                z.writestr("OEBPS/package.opf", "bad")
        with self.assertRaises(dc.DocumentError):
            list(dc.iter_document(path))

    def test_font_obfuscation_is_not_opened(self):
        data = members()
        data["META-INF/encryption.xml"] = (
            '<encryption><EncryptedData><EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/>'
            '<CipherData><CipherReference URI="OEBPS/Fonts/a.otf"/></CipherData></EncryptedData></encryption>')
        data["OEBPS/Fonts/a.otf"] = b"dummy"
        self.assertTrue(any(r["type"]=="block" for r in dc.iter_document(self.make_epub(data))))

    def test_zip_central_directory_preflight_and_metadata_budget(self):
        path = self.make_epub()
        data = bytearray(path.read_bytes())
        pos = data.rfind(b"PK\x05\x06")
        # Forged central-directory byte count must be rejected before ZipFile.
        struct.pack_into("<I", data, pos + 12, 9 * 1024 * 1024)
        path.write_bytes(data)
        with self.assertRaises(dc.DocumentError) as caught:
            list(dc.iter_document(path))
        self.assertEqual(caught.exception.code, "DOCUMENT_UNREADABLE")
        self.assertIn("central directory", str(caught.exception))
        plain = self.root / "metadata.html"
        plain.write_text('<h1 id="' + "a"*2000 + '">正文</h1>', encoding="utf-8")
        with patch.object(dc, "MAX_RECORD_METADATA_BYTES", 1024):
            with self.assertRaises(dc.DocumentError) as caught:
                list(dc.iter_document(plain))
            self.assertEqual(caught.exception.code, "DOCUMENT_TOO_LARGE")

    def test_public_parser_fingerprint(self):
        for fmt in dc.PAGE_BASIS:
            value = dc.parser_version_for_format(fmt)
            self.assertIn(dc.PARSER_VERSION, value)
        with self.assertRaises(dc.DocumentError):
            dc.parser_version_for_format("unknown")

    def test_limits_invalid_format_and_encoding(self):
        p = self.root / "source.txt"
        p.write_bytes(b"some content")
        with patch.object(dc, "MAX_SOURCE_BYTES", 4):
            with self.assertRaises(dc.DocumentError) as caught:
                list(dc.iter_document(p))
            self.assertEqual(caught.exception.code, "DOCUMENT_TOO_LARGE")
        with self.assertRaises(dc.DocumentError) as caught:
            list(dc.iter_document(p, max_chars=True))
        self.assertEqual(caught.exception.code, "INVALID_DOCUMENT_CONFIG")
        p.write_bytes(b"invalid \xff")
        with self.assertRaises(dc.DocumentError) as caught:
            list(dc.iter_document(p))
        self.assertEqual(caught.exception.code, "DOCUMENT_ENCODING_INVALID")
        other = self.root / "src.exe"
        other.write_bytes(b"bad")
        with self.assertRaises(dc.DocumentError) as caught:
            list(dc.iter_document(other))
        self.assertEqual(caught.exception.code, "UNSUPPORTED_FORMAT")
        link = self.root / "link.txt"
        symlink_or_skip(self, link, p)
        with self.assertRaises(dc.DocumentError):
            list(dc.iter_document(link))


if __name__ == "__main__":
    unittest.main()
