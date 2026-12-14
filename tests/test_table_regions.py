"""原生表头坐标、错误合并和区域识别。夹具是构造的格子，不依赖外部手册。"""
import base64
import hashlib
import json
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

import pymupdf as fitz

from backend import agent_documents, config, doc_utils, ingest, ocr, retrieval, table_facts, table_regions
from tests.support import override_config


def _row(y, edges):
    cells = [(a, y, b, y + 10) for a, b in zip(edges, edges[1:])]
    return SimpleNamespace(cells=cells, bbox=(edges[0], y, edges[-1], y + 10))


def _fixture():
    # 典型电气参数表：原生 extract 把三个数都放进 MIN，表头脚注切到相邻格。
    rows = [_row(0, [0, 80, 180, 210, 240, 270, 300]), _row(10, [0, 80, 180, 270, 300])]
    table = SimpleNamespace(bbox=(0, 0, 300, 20), rows=rows, header=SimpleNamespace(external=False),
                            extract=lambda: [["Parameter", "Test conditions", "Min", "Typ(2", ") Max", "Unit"],
                                             ["Iout", "mode A", "100 150 200", None, None, "mA"]])
    words = [(5, 1, 55, 9, "Parameter"), (85, 1, 130, 9, "Conditions"), (190, 1, 205, 9, "Min(1)"),
             (220, 1, 241, 9, "Typ(2)"), (250, 1, 265, 9, "Max(1)"), (280, 1, 297, 9, "Unit"),
             (5, 11, 22, 19, "Iout"), (85, 11, 130, 19, "mode A"), (190, 11, 205, 19, "100"),
             (220, 11, 235, 19, "150"), (250, 11, 265, 19, "200"), (280, 11, 297, 19, "mA")]
    return table, words


def _otsl(*rows):
    return "".join("".join("<fcel>" + cell if cell else "<ecel>" for cell in row) + "<nl>" for row in rows)


class NativeTablesTest(unittest.TestCase):
    def test_independent_coordinates_not_collapsed_cells(self):
        table, words = _fixture()
        verified = table_regions.native_rows(table, words)
        self.assertEqual(verified[1], ["Iout", "mode A", "100", "150", "200", "mA"])
        facts = table_facts.extract({"uid": "example", "text": doc_utils.table_to_md(verified)})
        self.assertEqual(facts[0]["values"], {"min": "100", "typ": "150", "max": "200"})
        sparse = table_regions.native_rows(table, words[:8] + words[9:])
        self.assertEqual(sparse[1][2:5], ["", "150", "200"])
        self.assertFalse(table_facts.extract({"text": doc_utils.table_to_md(sparse)}))

    def test_rejects_uncertain_geometry(self):
        table, words = _fixture()
        for changed in (words[1:], words[:2] + words[3:], words + [(230, 11, 238, 19, "155")],
                        words[:8] + [(209, 11, 211, 19, "100")] + words[9:],
                        words[:8] + [(191, 11, 205, 19, "10O")] + words[9:],
                        words[:3] + [(224, 1, 238, 9, "Min")] + words[4:]):
            self.assertEqual(table_regions.native_rows(table, changed), [])
        table.rows[1].cells[0] = (0, 10, 80, 30)  # 参数跨两行，不向下继承
        self.assertEqual(table_regions.native_rows(table, words), [])
        table.header.external = True
        self.assertEqual(table_regions.native_rows(table, words), [])

    def test_native_table_detection_does_not_invoke_layout(self):
        # 无需把触发过原生崩溃的真实 PDF 放入仓库；用真实网格验证不依赖布局模型。
        with fitz.open() as doc, patch.object(fitz.Page, "get_layout", side_effect=AssertionError("layout")) as layout:
            page = doc.new_page()
            for x in (50, 150, 250):
                page.draw_line((x, 50), (x, 150))
            for y in (50, 75, 100, 125, 150):
                page.draw_line((50, y), (250, y))
            for n, row in enumerate((("Address", "Reset"), ("01h", "FFh"), ("02h", "F0h"), ("03h", "A0h"))):
                for i, value in enumerate(row):
                    page.insert_text((60 + i * 100, 67 + n * 25), value)
            with override_config(ocr_min_chars=0, table_regions=False):
                result = doc_utils.read_page_content(doc, 1)
                self.assertIn("| 02h | F0h |", result["text"])
                self.assertFalse(result["warnings"])
            layout.assert_not_called()

    def test_shared_opt_in_extraction_and_cache_revision(self):
        table, words = _fixture()
        page = Mock()
        page.get_text.side_effect = lambda kind: words if kind == "words" else "native"
        page.find_tables.return_value.tables = [table]
        with tempfile.TemporaryDirectory() as directory, patch("backend.ocr.ocr_image") as recognize:
            path = Path(directory) / "source"
            path.touch()
            with override_config(table_regions=False, ocr_min_chars=0):
                before = agent_documents.revision(str(path))
                self.assertIn("100 150 200", doc_utils.read_page_content([page], 1)["text"])
            with override_config(table_regions=True, ocr_min_chars=0):
                self.assertNotEqual(before, agent_documents.revision(str(path)))
                self.assertIn("| 100 | 150 | 200 |", doc_utils.read_page_content([page], 1)["text"])
                policy = SimpleNamespace(texts=["native"], decide=lambda _: SimpleNamespace(needs_ocr=True, reason="error"))
                tracker = ingest._PageText()
                self.assertIn("| 100 | 150 | 200 |", tracker.harvest(page, 1, directory, policy))
                table.header.external = True
                self.assertEqual(tracker.harvest(page, 1, directory, policy), "native")
                self.assertIn("TABLE_UNCERTAIN", tracker.warnings[0])
            recognize.assert_not_called()


class RegionTablesTest(unittest.TestCase):
    def test_explicit_cells_and_generic_register_tables(self):
        for rows in [(["CR1", "CR0", "Conversion rate"], ["1", "0", "4 Hz (default)"]),
                     (["Address", "Type", "Reset", "Register"], ["02h", "R/W", "FFh", "Count"]),
                     (["Parameter", "Min", "Typ", "Max", "Unit"], ["Gain", "", "15", "25", "dB"])]:
            self.assertEqual(table_regions.parse_otsl(_otsl(*rows)), list(rows))

    def test_rejects_merged_partial_missing_or_contaminated_tables(self):
        header = ["Parameter", "Min", "Typ", "Max", "Unit"]
        body = ["Gain", "10", "15", "20", "dB"]
        normal = _otsl(header, body)
        for bad in (_otsl(["Parameter", "MIN TYP MAX", "Unit"], ["Gain", "10 15 20", "dB"]),
                    _otsl(header, ["Gain", "20", "15", "10", "dB"]),
                    _otsl(header, ["Gain", "-1.5", "-2", "-1.0", "dB"]),
                    _otsl(body, body), _otsl(header, body[:-1]), _otsl(header, ["", *body[1:]]),
                    normal.replace("<fcel>15", "<lcel>"), normal.replace("<fcel>Gain", "<ucel>"),
                    normal.replace("<fcel>15", "<xcel>"), normal.replace("<fcel>15", "<ecel>15"),
                    normal.replace("<fcel>15", "<fcel>1 5"), normal.replace("Gain", "Gain | 5"),
                    normal.replace("Min", "Max"), normal[:-4], normal + "comment", "prefix" + normal,
                    normal * 3000):
            self.assertEqual(table_regions.parse_otsl(bad), [])

    def test_guarded_region_single_call_and_safe_failure(self):
        page = Mock(rect=fitz.Rect(0, 0, 600, 800))
        page.get_pixmap.return_value.save.side_effect = lambda p: Path(p).write_bytes(b"pixels")
        clip = (42, 100, 558, 200)
        client = Mock()
        self.enterContext(patch.object(ocr, "_last", {}))
        self.enterContext(patch("backend.model_limits.slot"))
        self.enterContext(override_config(ocr_backend="remote", ocr_dpi=144, ocr_min_chars=200, table_regions=True))
        for overrides in ({"ocr_min_chars": 0}, {"table_regions": False}, {"ocr_backend": "local"}):
            with override_config(**overrides):
                self.assertEqual(table_regions.recognize_table_region(page, clip, client=client)[1], "TABLE_REGION_DISABLED")
        with patch("backend.ocr_queue.producer", return_value=Mock()):
            self.assertEqual(table_regions.recognize_table_region(page, clip, client=client)[1], "TABLE_REGION_DISABLED")
        for invalid in ((-1, 0, 1, 1), (1, 1, 0, 0), (0, 0, 600, 800), (0, 1, 2, float("nan"))):
            self.assertEqual(table_regions.recognize_table_region(page, invalid, client=client)[1], "TABLE_REGION_INVALID")
        page.get_pixmap.assert_not_called()
        client.post.assert_not_called()
        text = _otsl(["Address", "Type", "Reset"], ["00h", "R", "00h"])
        payload = {"message": {"content": text}, "finish_reason": "stop"}
        client.post.return_value.json.return_value = {"choices": [payload]}
        md, error = table_regions.recognize_table_region(page, clip, client=client)
        self.assertFalse(error)
        self.assertIn("| 00h | R | 00h |", md)
        self.assertEqual(page.get_pixmap.call_args.kwargs["clip"], fitz.Rect(clip))
        self.assertFalse(Path(page.get_pixmap.return_value.save.call_args.args[0]).exists())
        client.post.assert_called_once()
        self.assertEqual(client.post.call_args.kwargs["json"]["messages"][0]["content"][1]["text"], "Table Recognition:")
        payload["finish_reason"] = "length"
        self.assertEqual(table_regions.recognize_table_region(page, clip, client=client), ("", "OCR_TRUNCATED"))
        payload["finish_reason"] = "stop"
        payload["message"]["content"] = "table without header"
        self.assertEqual(table_regions.recognize_table_region(page, clip, client=client), ("", "TABLE_UNCERTAIN"))


class RegionCliTest(unittest.TestCase):
    clip = (40, 60, 240, 120)

    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.path = root / "manual.pdf"
        self.enterContext(patch.multiple(config, PDF_ROOT=str(root), DB_PATH=str(root / "db"), OCR_API_KEY=""))
        self.enterContext(override_config(ocr_backend="remote", ocr_dpi=144, ocr_min_chars=200, table_regions=True))
        self.enterContext(patch.object(ocr, "_last", {}))
        self.enterContext(patch("backend.model_limits.slot"))
        self.addCleanup(agent_documents.clear_cache)
        for target in ("backend.library.get_db", "lancedb.connect"):
            guard = self.enterContext(patch(target))
            self.addCleanup(guard.assert_not_called)
        self.post = self.enterContext(patch.object(ocr.httpx, "post"))
        text = _otsl(["Address", "Reset"], ["02h", "FFh"])
        self.post.return_value.json.return_value = {"choices": [{"finish_reason": "stop", "message": {"content": text}}]}

        # 从内存候选组装检索结果，索引的第 1 页（从零计）应对应 PDF 的第二页。
        label = "Address    Reset    (printed p. 42)"
        self._replace_pdf(label)
        cands = retrieval._Candidates(60, 5)
        cands.add(dict(uid="p2", file=self.path.name, page=1, text=label, category="test", model_no="", c_id="",
                       md5=hashlib.md5(self.path.read_bytes()).hexdigest()), 0)
        self.hit, = retrieval._build_results(cands.top(1), cands, {}, "Address", 1, 0)

    def _replace_pdf(self, label):
        new = self.path.with_name("new.pdf")
        with fitz.open() as doc:
            doc.new_page()
            doc.new_page().insert_text((50, 90), label)
            doc.new_page()
            doc.save(new)
        new.replace(self.path)

    def _args(self, *, page=None, digest=None, clip=None):
        return ["--file", self.hit["file"], "--page", str(self.hit["page"] if page is None else page),
                "--expected-md5", self.hit["snippet_ref"]["index_md5"] if digest is None else digest,
                "--clip", *map(str, clip or self.clip)]

    def _run_cli(self, **kwargs):
        with redirect_stdout(StringIO()) as out, redirect_stderr(StringIO()) as err:
            status = table_regions.main(self._args(**kwargs))
        self.assertEqual(err.getvalue(), "")
        return status, json.loads(out.getvalue(), parse_constant=self.fail)

    def test_pinned_physical_page_sends_only_requested_crop_once(self):
        status, result = self._run_cli()
        self.assertEqual(status, 0)
        self.assertIsNone(result["error"])
        self.assertEqual(result["source_md5"], self.hit["snippet_ref"]["index_md5"])
        self.assertEqual((result["file"], result["page_basis"], result["page"]), (self.path.name, "physical", 2))
        self.assertEqual(result["clip_points"], list(self.clip))
        self.assertIn("| 02h | FFh |", result["markdown"])
        self.post.assert_called_once()
        image, prompt = self.post.call_args.kwargs["json"]["messages"][0]["content"]
        self.assertEqual(prompt["text"], "Table Recognition:")
        sent = fitz.Pixmap(base64.b64decode(image["image_url"]["url"].split(",", 1)[1]))
        with fitz.open(self.path) as doc:
            expected = doc[1].get_pixmap(clip=fitz.Rect(self.clip), dpi=144)
            self.assertEqual((sent.width, sent.height, sent.digest), (expected.width, expected.height, expected.digest))

    def test_rejected_requests_never_send(self):
        for page in (0, 4):
            with self.subTest(page=page):
                self.assertEqual(self._run_cli(page=page), (1, {"error": "PAGE_OUT_OF_RANGE"}))
        self.assertEqual(self._run_cli(digest="bad"), (1, {"error": "INVALID_ARGUMENT"}))
        with override_config(table_regions=False):
            status, result = self._run_cli()
            self.assertEqual((status, result["error"]), (1, "TABLE_REGION_DISABLED"))
        status, result = self._run_cli(clip=(0, 0, 5, 5))
        self.assertEqual((status, result["error"]), (1, "TABLE_REGION_INVALID"))
        self._replace_pdf("New edition")
        self.assertEqual(self._run_cli(), (1, {"error": "SOURCE_CHANGED"}))
        self.post.assert_not_called()

    def test_nonfinite_clip_is_a_clean_argument_error(self):
        for value in ("NaN", "Inf", "-Inf", "1e999"):
            with self.subTest(value=value), redirect_stdout(StringIO()) as out, redirect_stderr(StringIO()) as err:
                with self.assertRaises(SystemExit) as exit_code:
                    table_regions.main(self._args(clip=(40, 60, value, 120)))
                self.assertEqual(exit_code.exception.code, 2)
                self.assertEqual(out.getvalue(), "")
                self.assertIn("--clip", err.getvalue())
                self.assertNotIn("Traceback", err.getvalue())
        self.post.assert_not_called()

    def test_replacement_during_model_call_discards_old_markdown(self):
        def replace(*args, **kwargs):
            self._replace_pdf("New edition")
            return self.post.return_value

        self.post.side_effect = replace
        self.assertEqual(self._run_cli(), (1, {"error": "SOURCE_CHANGED"}))
        self.post.assert_called_once()
