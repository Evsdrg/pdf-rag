"""OCR 质量回归：使用假的 HTTP 响应，在真实调用边界检查，绝不访问服务。"""
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

from backend import doc_utils, ingest, ocr
from tests.support import override_config


def _response(text, finish="stop"):
    return {"choices": [{"finish_reason": finish, "message": {"content": text}}]}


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
