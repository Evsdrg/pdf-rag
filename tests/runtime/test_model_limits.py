"""同一数据卷上，HTTP 请求占用的名额要跨调用方和进程共享。"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
import httpx
from backend import config, ingest, model_limits, ocr, retrieval
from tests.fixtures import override_config
from tests.fixtures import integration


@integration
class ModelLimitsTest(unittest.TestCase):
    def setUp(self):
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.root = Path(tmp)
        self.enterContext(patch.multiple(config, SETTINGS_FILE=self.root / 'settings.json',
                                         MODEL_MAX_CONCURRENCY=1, MODEL_QUEUE_TIMEOUT=.03))

    def test_disabled_does_not_require_a_writable_data_volume(self):
        with patch.object(config, 'MODEL_MAX_CONCURRENCY', 0), model_limits.slot():
            self.assertEqual(list(self.root.iterdir()), [])

    def test_process_crash_releases_slot(self):
        program = '''
import os, sys
from pathlib import Path
from backend import config, model_limits
config.SETTINGS_FILE = Path(sys.argv[1])
config.MODEL_MAX_CONCURRENCY = 1
with model_limits.slot():
    print('entered', flush=True)
    sys.stdin.readline()
    os._exit(73)
'''
        with subprocess.Popen([sys.executable, '-B', '-c', program, str(config.SETTINGS_FILE)],
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as child:
            try:
                self.assertEqual(child.stdout.readline(), 'entered\n')
                with self.assertRaises(model_limits.ModelQueueFull), model_limits.slot():
                    self.fail('进程间未共享名额')
            finally:
                child.communicate('\n', timeout=10)
            self.assertEqual(child.returncode, 73)
        with model_limits.slot():
            self.assertTrue(any((self.root / '.model-slots').iterdir()))

    def test_two_slots_hold_independent_requests_and_release_on_error(self):
        with patch.object(config, 'MODEL_MAX_CONCURRENCY', 2), model_limits.slot():
            with self.assertRaises(BlockingIOError), model_limits.slot():
                with self.assertRaises(model_limits.ModelQueueFull), model_limits.slot():
                    self.fail('预算已满')
                raise BlockingIOError('request failed inside the guard')
            with model_limits.slot():
                pass

    def test_query_ingest_and_remote_ocr_acquire_only_for_http_not_backoff(self):
        paths = []

        def remote(request):
            with self.assertRaises(model_limits.ModelQueueFull), model_limits.slot():
                self.fail('请求未获取名额')
            paths.append(request.url.path)
            if paths.count(request.url.path) == 1 and not request.url.path.endswith('completions'):
                return httpx.Response(429)
            if 'documents' in json.loads(request.content):
                return httpx.Response(200, json={'results': [{'index': 0, 'relevance_score': .8}]})
            if request.url.path.endswith('completions'):
                return httpx.Response(200, json={'choices': [{'finish_reason': 'stop', 'message': {'content': 'test OCR'}}]})
            return httpx.Response(200, json={'data': [{'index': 0, 'embedding': [.2, .3]}]})

        def wait(seconds):
            if seconds >= 1:
                with model_limits.slot():
                    pass
            else:
                real_sleep(seconds)

        real_sleep = time.sleep
        image = self.root / 'page.png'
        image.write_bytes(b'fixture')
        with httpx.Client(transport=httpx.MockTransport(remote)) as client, \
                patch.object(retrieval, '_client', return_value=client), patch('time.sleep', side_effect=wait), \
                override_config(ocr_backend='remote', ocr_api_base='https://example.invalid/v2',
                                embed_base_url='https://example.invalid/v2', embed_dimensions=2,
                                retry_attempts=2, embed_attempts=2, retry_base_delay=1):
            self.assertEqual(ingest.embed_batch(client, ['one']), [[.2, .3]])
            self.assertEqual(retrieval._call_reranker('test', ['one']), [.8])
            self.assertEqual(ocr.ocr_image(str(image), client=client), ('test OCR', ''))
        self.assertEqual(paths, ['/v2/embeddings'] * 2 + ['/v2/rerank'] * 2 + ['/v2/chat/completions'])


if __name__ == "__main__":
    unittest.main()
