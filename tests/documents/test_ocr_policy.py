"""Grouped documents tests; original test cases and fixtures retained."""
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import pymupdf as fitz
from backend import doc_utils, ingest, ocr_policy
from tests.fixtures import override_config
from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import Mock
from backend import ocr
from tests.fixtures import integration


# ocr_policy
# OCR 内容筛选的零网络回归:原生稀疏页可免除,不确定与图像/矢量正文保留。

DENSE = ("Normal native document text with enough characters for extraction. " * 7)


SPARSE = "Device ABC123 application guide. Revision 1.2 issued 2026-10-23."


def document(texts):
    doc = fitz.open()
    for text in texts:
        page = doc.new_page(width=600, height=800)
        if text:
            page.insert_textbox(fitz.Rect(50, 160, 550, 700), text, fontsize=11)
    return doc


def image_bytes(color, alpha=255):
    pix = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 16, 16), True)
    for y in range(16):
        for x in range(16):
            pix.set_pixel(x, y, (*color, alpha))
    return pix.tobytes("png")


class DocumentPolicyTest(unittest.TestCase):
    def decide(self, doc, number=0):
        return ocr_policy.DocumentPolicy(doc, threshold=200, smart=True).decide(number)

    def test_native_sparse_cover(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            self.assertEqual(self.decide(doc).reason, "native_sparse_cover")

    def test_native_sparse_interior(self):
        with document([DENSE, SPARSE, DENSE, DENSE]) as doc:
            self.assertFalse(self.decide(doc, 1).needs_ocr)

    def test_zero_text_never_filtered(self):
        with document(["", DENSE, DENSE, DENSE]) as doc:
            self.assertEqual(self.decide(doc).reason, "no_text")

    def test_short_document_keeps_ocr(self):
        with document([SPARSE, DENSE, DENSE]) as doc:
            self.assertEqual(self.decide(doc).reason, "document_low_text")

    def test_high_ratio_keeps_ocr(self):
        with document([SPARSE] * 3 + [DENSE]) as doc:
            self.assertEqual(self.decide(doc).reason, "document_low_text")

    def test_consecutive_run_keeps_ocr(self):
        with document([SPARSE] * 4 + [DENSE] * 5) as doc:
            policy = ocr_policy.DocumentPolicy(doc, threshold=200, smart=True)
            self.assertEqual(policy.run_lengths[:4], [4] * 4)
            self.assertEqual(policy.decide(1).reason, "consecutive_low_text")

    def test_sufficient_text_and_exact_threshold(self):
        with document([DENSE] * 4) as doc:
            threshold = len(doc[0].get_text("text").strip())
            policy = ocr_policy.DocumentPolicy(doc, threshold=threshold, smart=True)
            self.assertEqual(policy.decide(0).reason, "sufficient_text")
            self.assertEqual(ocr_policy.DocumentPolicy(doc, threshold=0).decide(0).reason,
                             "sufficient_text")

    def test_legacy_switch(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            policy = ocr_policy.DocumentPolicy(doc, threshold=200, smart=False)
            self.assertEqual(policy.decide(0).reason, "legacy_threshold")

    def test_only_edge_text_keeps_ocr(self):
        with document(["", DENSE, DENSE, DENSE]) as doc:
            doc[0].insert_text((40, 40), SPARSE, fontsize=9)
            self.assertEqual(self.decide(doc).reason, "edge_text_only")

    def test_nonrepeated_image_keeps_ocr_even_when_small(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].insert_image(fitz.Rect(50, 200, 80, 230), stream=image_bytes((0, 0, 0)))
            self.assertEqual(self.decide(doc).reason, "content_image")

    def test_repeated_dark_center_image_is_not_decoration(self):
        with document([SPARSE, DENSE, DENSE, DENSE, DENSE]) as doc:
            stream = image_bytes((0, 0, 0))
            for page in doc:
                page.insert_image(fitz.Rect(150, 250, 450, 550), stream=stream)
            self.assertEqual(self.decide(doc).reason, "content_image")

    def test_repeated_border_logo(self):
        with document([SPARSE, DENSE, DENSE, DENSE, DENSE]) as doc:
            stream = image_bytes((0, 0, 0))
            for page in doc:
                page.insert_image(fitz.Rect(50, 20, 100, 70), stream=stream)
            self.assertFalse(self.decide(doc).needs_ocr)

    def test_pale_masked_repeated_watermark(self):
        with document([DENSE, SPARSE, DENSE, DENSE, DENSE]) as doc:
            stream = image_bytes((238, 238, 238), 255)
            # PNG 的 alpha 通道需非恒定,才能生成独立软遮罩。
            pix = fitz.Pixmap(stream)
            pix.set_pixel(0, 0, (0, 0, 0, 0))
            for page in doc:
                page.insert_image(fitz.Rect(120, 200, 480, 560), stream=pix.tobytes("png"))
            policy = ocr_policy.DocumentPolicy(doc, threshold=200, smart=True)
            original = policy._images
            def rotated(number):
                return [dict(im, transform=(100, 100, -100, 100, 120, 200))
                        for im in original(number)]
            with patch.object(policy, "_images", side_effect=rotated):
                self.assertFalse(policy.decide(1).needs_ocr)

    def test_pale_but_unrotated_image_keeps_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE, DENSE]) as doc:
            pix = fitz.Pixmap(image_bytes((238, 238, 238)))
            pix.set_pixel(0, 0, (0, 0, 0, 0))
            for page in doc:
                page.insert_image(fitz.Rect(120, 200, 480, 560), stream=pix.tobytes("png"))
            self.assertEqual(self.decide(doc).reason, "content_image")

    def test_watermark_histogram_does_not_drop_tiny_dark_text(self):
        with fitz.open() as doc:
            page = doc.new_page()
            pix = fitz.Pixmap(image_bytes((238, 238, 238)))
            pix.set_pixel(0, 0, (0, 0, 0, 0))
            pix.set_pixel(8, 8, (0, 0, 0, 255))
            page.insert_image(fitz.Rect(20, 20, 300, 300), stream=pix.tobytes("png"))
            self.assertFalse(ocr_policy._pale_masked_image(doc, page.get_images(full=True)[0]))

    def test_simple_table_lines_are_preserved(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].draw_rect(fitz.Rect(50, 200, 400, 250), color=(0, 0, 0))
            self.assertFalse(self.decide(doc).needs_ocr)

    def test_filled_header_rule_is_decorative(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].draw_rect(fitz.Rect(40, 90, 550, 90.6), fill=(0, 0, 0), color=None)
            self.assertFalse(self.decide(doc).needs_ocr)

    def test_filled_body_shape_keeps_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].draw_rect(fitz.Rect(40, 250, 300, 350), fill=(0, 0, 0), color=None)
            self.assertEqual(self.decide(doc).reason, "complex_vectors")

    def test_curved_vectors_keep_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].draw_circle((200, 300), 40)
            self.assertEqual(self.decide(doc).reason, "complex_vectors")

    def test_many_straight_vectors_keep_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            for i in range(21):
                doc[0].draw_line((50, 200+i*3), (400, 200+i*3))
            self.assertEqual(self.decide(doc).reason, "complex_vectors")

    def test_diagonal_vector_keeps_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].draw_line((50, 200), (100, 250))
            self.assertEqual(self.decide(doc).reason, "complex_vectors")

    def test_inspection_failure_keeps_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            policy = ocr_policy.DocumentPolicy(doc, threshold=200, smart=True)
            with patch.object(policy, "_only_decorative_images", side_effect=RuntimeError("bad PDF")):
                self.assertEqual(policy.decide(0).reason, "inspection_failed")

    def test_annotations_keep_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].add_text_annot((250, 250), "Additional content")
            self.assertEqual(self.decide(doc).reason, "annotation")

    def test_same_size_images_are_ambiguous(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            doc[0].insert_image(fitz.Rect(30, 20, 60, 50), stream=image_bytes((0, 0, 0)))
            doc[0].insert_image(fitz.Rect(80, 20, 110, 50), stream=image_bytes((200, 0, 0)))
            self.assertEqual(self.decide(doc).reason, "content_image")

    def test_local_image_inspection_failure_keeps_ocr(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            policy = ocr_policy.DocumentPolicy(doc, threshold=200, smart=True)
            policy._load_resources()
            policy._image_inspection_failed.add(0)
            self.assertTrue(policy.decide(0).needs_ocr)

    def test_empty_document_summary(self):
        with fitz.open() as doc:
            self.assertEqual(ocr_policy.DocumentPolicy(doc, 200, True).summary()["pages"], 0)

    def test_other_page_text_failure_does_not_break_target_page(self):
        class BrokenPage:
            def get_text(self, mode):
                raise RuntimeError("broken text layer")
        with document([SPARSE, DENSE, DENSE, DENSE, DENSE]) as doc:
            pages = [doc[i] for i in range(len(doc))]
            pages[-1] = BrokenPage()
            policy = ocr_policy.DocumentPolicy(pages, 200, True)
            self.assertFalse(policy.decide(0).needs_ocr)
            self.assertEqual(policy.decide(4).reason, "inspection_failed")

    def test_summary(self):
        with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
            s = ocr_policy.DocumentPolicy(doc, threshold=200, smart=True).summary()
            self.assertEqual((s["pages"], s["low_pages"], s["low_ratio"], s["max_low_run"]),
                             (4, 1, .25, 1))


@integration
class PolicyIntegrationTest(unittest.TestCase):
    def test_read_page_does_not_call_ocr_for_native_sparse(self):
        with override_config(ocr_smart_filter=True, ocr_min_chars=200):
            with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
                with patch("backend.ocr.ocr_image", side_effect=AssertionError("network forbidden")):
                    result = doc_utils.read_page_content(doc, 1)
                self.assertIn("ABC123", result["text"])
                self.assertEqual(result["warnings"], [])

    def test_read_page_legacy_and_temp_cleanup(self):
        with override_config(ocr_smart_filter=False, ocr_min_chars=200):
            paths = []
            def recognize(path):
                self.assertTrue(os.path.isfile(path))
                paths.append(Path(path))
                return "OCR output " * 30, ""
            with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
                with patch("backend.ocr.ocr_image", side_effect=recognize):
                    result = doc_utils.read_page_content(doc, 1)
            self.assertIn("OCR output", result["text"])
            self.assertEqual(result["warnings"], [])
            self.assertFalse(paths[0].parent.exists())

    def test_read_pages_reuses_document_policy(self):
        from backend import agent_api, agent_documents
        with override_config(ocr_smart_filter=True, ocr_min_chars=200):
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "manual.pdf"
                with document([SPARSE, SPARSE, DENSE, DENSE, DENSE]) as doc:
                    doc.save(path)
                with patch("backend.ocr_policy.DocumentPolicy", wraps=ocr_policy.DocumentPolicy) as build:
                    with patch("backend.ocr.ocr_image", side_effect=AssertionError("network forbidden")), \
                         patch("backend.config.PDF_ROOT", tmp):
                        agent_documents.clear_cache()
                        result = agent_api.read_pages("manual.pdf", "1,2,0,6")
                self.assertEqual(build.call_count, 1)
                self.assertIn("ABC123", result["pages"][0]["text"])
                self.assertIn("ABC123", result["pages"][1]["text"])
                self.assertIn("error", result["pages"][2])

    def test_read_failure_removes_temp_directory(self):
        with override_config(ocr_smart_filter=False, ocr_min_chars=200):
            paths = []
            def fail(path):
                paths.append(Path(path))
                raise RuntimeError("OCR failed")
            with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
                with patch("backend.ocr.ocr_image", side_effect=fail):
                    result = doc_utils.read_page_content(doc, 1)
            self.assertEqual(result["warnings"][0]["code"], "OCR_FAILED")
            self.assertFalse(paths[0].parent.exists())

    def test_extraction_state_keeps_ocr_counts_and_warnings(self):
        from concurrent.futures import Future
        import time
        result = Future()
        result.set_result(("manual.pdf", "unused", "hash",
                           {"ocr": {"calls": 2, "failed": 1,
                                    "decisions": {"content_image": 2, "native_sparse_page": 1}},
                            "warnings": ["p2 OCR failed"]}, [(SPARSE, 0)]))
        state = {"skipped": []}
        with patch("backend.ingest.ProcessPoolExecutor") as pool:
            pool.return_value.__enter__.return_value.submit.return_value = result
            with patch("backend.ingest.ocr_queue.OCRPool"), patch("backend.ingest.write_state"):
                rows = ingest._extract_phase([("manual.pdf", "unused", "hash")], "unused", state, time.time())
        self.assertEqual(len(rows), 1)
        self.assertEqual(state["ocr"]["calls"], 2)
        self.assertEqual(state["ocr"]["decisions"]["native_sparse_page"], 1)
        self.assertEqual(state["warnings"], ["manual.pdf: p2 OCR failed"])

    def test_ingest_and_read_use_same_decision(self):
        with override_config(ocr_smart_filter=True, ocr_min_chars=200):
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "manual.pdf"
                with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
                    doc.save(path)
                with patch("backend.ingest.ocr_page", side_effect=AssertionError("network forbidden")):
                    meta, chunks = ingest.extract_chunks(str(path), "manual.pdf", "", tmp)
                self.assertEqual(meta["ocr"]["calls"], 0)
                self.assertEqual(meta["ocr"]["decisions"]["native_sparse_cover"], 1)
                self.assertTrue(any("ABC123" in text for text, _ in chunks))

    def test_ingest_keeps_image_page(self):
        with override_config(ocr_smart_filter=True, ocr_min_chars=200):
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "manual.pdf"
                with document([SPARSE, DENSE, DENSE, DENSE]) as doc:
                    doc[0].insert_image(fitz.Rect(50, 200, 350, 500), stream=image_bytes((0, 0, 0)))
                    doc.save(path)
                with patch("backend.ingest.ocr_page", return_value=("Recovered image text " * 20, "")) as call:
                    meta, chunks = ingest.extract_chunks(str(path), "manual.pdf", "", tmp)
                self.assertEqual(call.call_count, 1)
                self.assertEqual(meta["ocr"]["calls"], 1)
                self.assertTrue(any("Recovered" in text for text, _ in chunks))


# ocr_quality
# OCR 质量回归：使用假的 HTTP 响应，在真实调用边界检查，绝不访问服务。

def _response(text, finish="stop"):
    return {"choices": [{"finish_reason": finish, "message": {"content": text}}]}


@integration
class OCRQualityTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.object(ocr, "_last", {}))
        self.enterContext(override_config(ocr_backend="remote", ocr_smart_filter=False))
        self.enterContext(patch("backend.ocr.httpx.post", side_effect=AssertionError("network forbidden")))
        self.slot = self.enterContext(patch("backend.model_limits.slot"))
        self.directory = self.enterContext(tempfile.TemporaryDirectory())
        self.image = Path(self.directory) / "image.png"
        self.image.write_bytes(b"image")
        self.client = Mock()

    def call(self, response):
        self.client.post.return_value.json.return_value = response
        return ocr.ocr_image(str(self.image), client=self.client)

    def test_single_post_inside_model_slot(self):
        active = []

        @contextmanager
        def scope():
            active.append(True)
            try:
                yield
            finally:
                active.pop()

        def post(*args, **kwargs):
            self.assertTrue(active)
            return Mock(**{"json.return_value": _response("good OCR")})

        self.slot.side_effect = scope
        self.client.post.side_effect = post
        self.assertEqual(self.call(None), ("good OCR", ""))
        self.assertFalse(active)
        self.assertTrue(ocr.status()["last_call"]["ok"])
        self.client.post.assert_called_once()
        self.assertEqual(self.client.post.call_args.kwargs["json"]["messages"][0]["content"][1]["text"], "OCR")

    def test_rejects_incomplete_malformed_or_refused_results(self):
        partial = "upstream private message"
        for reason in ("length", "max_tokens", "max_output_tokens"):
            self.assertEqual(self.call(_response(partial, reason)), ("", "OCR_TRUNCATED"))
        for item in (None, {}, {"choices": []}, {"choices": [{"message": {"content": partial}}]},
                     _response(partial, "tool_calls"), _response(partial, "content_filter"),
                     _response(partial, None), _response(partial, "unknown"), _response({}),
                     _response([partial]), {**_response(partial), "error": partial}):
            self.assertEqual(self.call(item), ("", "OCR_INVALID_RESPONSE"))
        self.assertEqual(self.call(_response(" \n")), ("", "OCR_EMPTY"))
        self.client.post.side_effect = RuntimeError(partial)
        self.assertEqual(self.call(None), ("", "OCR_FAILED"))
        self.assertNotIn(partial, repr(ocr.status()["last_call"]))
        self.assertFalse(ocr.status()["last_call"]["ok"])

    def test_language_independent_quality_checks(self):
        for output in ("A" * 400, "power supply\n" * 24, "V_out = 1.82 V " * 60,
                       "a\ufffd\ufffd\ufffd\ufffd", "\x01\x02\x03\x04", "#$@^" * 100):
            self.assertEqual(self.call(_response(output)), ("", "OCR_LOW_QUALITY"))
        for output in ("直流输入电流 10 μA", "བོད་སྐད་ཡིག་གི་ཚད་ལྟ།", "الجهد ٣ فولت", "温度特性は次の通りです。",
                       "| bit | value |\n|---|---|\n" + "".join(f"| {i} | 0 |\n" for i in range(64))):
            self.assertEqual(self.call(_response(output)), (output.strip(), ""))
        mixed = ("| Test | Min | Typ | Max | Unit |\n" + "".join(f"| Input {n} | 2 | 3 | 4 | V |\n" for n in range(16))
                 + "Б中文の" + "".join(chr(0x4e00 + n) for n in range(750)))
        self.assertEqual(self.call(_response(mixed)), ("", "OCR_LOW_QUALITY"))
        with override_config(ocr_backend="local"):
            self.assertEqual(self.call({"text": "\ufffd" * 200}), ("", "OCR_LOW_QUALITY"))

    def test_native_restored_in_reader_serial_and_queued_ingest(self):
        page = Mock(number=0)
        page.get_text.return_value = "native"
        page.get_pixmap.return_value.save.side_effect = lambda p: Path(p).write_bytes(b"pixels")
        page.find_tables.return_value.tables = []
        policy = SimpleNamespace(texts=["native"], decide=lambda _: SimpleNamespace(needs_ocr=True, reason="thin"))
        for output, code in [(_response("discard me", "length"), "OCR_TRUNCATED"),
                             (_response("discard me" * 100), "OCR_LOW_QUALITY")]:
            with patch("backend.ocr.httpx.post", return_value=Mock(**{"json.return_value": output})):
                result = doc_utils.read_page_content([page], 1)
                self.assertEqual((result["text"], result["ocr"]), ("native", False))
                self.assertEqual(result["warnings"][0]["code"], code)
                tracker = ingest._PageText()
                self.assertEqual(tracker.harvest(page, 1, self.directory, policy), "native")
                self.assertEqual(tracker.ocr_failed, 1)
                self.assertIn(code, tracker.warnings[0])
                queue = Mock()
                queue.receive.return_value = ocr.ocr_image(str(self.image))
                tracker = ingest._PageText()
                pending = []
                with patch("backend.ocr_queue.producer", return_value=queue):
                    pages = [tracker.harvest(page, 1, self.directory, policy, pending)]
                    tracker.finish_page(pages, pending[0], queue)
                self.assertEqual(pages, ["native"])
                self.assertEqual((tracker.ocr_calls, tracker.ocr_failed), (1, 1))
                self.assertIn(code, tracker.warnings[0])
                self.assertNotIn("discard me", repr(tracker.warnings))
        queue.receive.return_value = ("", "private exception detail")
        tracker.finish_page([""], pending[0], queue)
        self.assertNotIn("private", repr(tracker.warnings))
        self.assertIn("OCR_FAILED", tracker.warnings[-1])


if __name__ == "__main__":
    unittest.main()
