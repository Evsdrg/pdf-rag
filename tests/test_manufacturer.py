"""Offline tests for anonymous manufacturer downloads, independent of the mall client."""
import socket
import unittest
from unittest.mock import patch

import httpx

from backend.providers import (ProviderHTTPError, ProviderRedirectError, ProviderRequestError,
                               ProviderResponseError, ProviderTransportError, manufacturer)


def answers(*addresses):
    return [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (address, 443)) for address in addresses]


class ManufacturerTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('offline')))
        self.lookup = self.enterContext(patch.object(socket, 'getaddrinfo', return_value=answers('1.1.1.1')))
        self.send = self.enterContext(patch.object(httpx.HTTPTransport, 'handle_request'))
        self.url = 'https://vendor.example/get?file=manual%20v2#page=1'

    def test_redirects_keep_original_host_and_sni_without_credentials(self):
        self.lookup.side_effect = [answers('1.1.1.1'), answers('1.1.1.1'), answers('2606:4700:4700::1111')]
        self.send.side_effect = [httpx.Response(302, headers={'location': '/next', 'set-cookie': 'a=b'}),
                                 httpx.Response(307, headers={'location': 'https://cdn.example/file?id=2'}),
                                 httpx.Response(200, content=b'%PDF-1.5')]
        self.assertEqual(manufacturer.download(self.url, 8), b'%PDF-1.5')
        requests = [call.args[0] for call in self.send.call_args_list]
        self.assertEqual([r.url.raw_path for r in requests], [b'/get?file=manual%20v2', b'/next', b'/file?id=2'])
        self.assertEqual([r.url.host for r in requests], ['1.1.1.1', '1.1.1.1', '2606:4700:4700::1111'])
        self.assertEqual([r.headers['host'] for r in requests], ['vendor.example', 'vendor.example', 'cdn.example'])
        for req in requests:
            self.assertEqual(req.method, 'GET')
            self.assertEqual(req.extensions['sni_hostname'], req.headers['host'])
            self.assertFalse({'cookie', 'authorization', 'x-admin-token', 'x-manual-token', 'referer'}.intersection(req.headers))

    def test_public_http_upgrade(self):
        self.send.side_effect = [httpx.Response(301, headers={'location': self.url}),
                                 httpx.Response(200, content=b'%PDF-')]
        self.assertEqual(manufacturer.download('http://vendor.example/path', 10), b'%PDF-')

    def test_non_public_destinations_and_malformed_links_do_not_connect(self):
        for address in ('127.0.0.1', '192.0.2.1', '100.64.0.1', '169.254.1.1',
                        '::1', 'fd00::1', '::ffff:127.0.0.1', 'ff02::1'):
            with self.subTest(address=address), self.assertRaises(ProviderRequestError):
                self.lookup.return_value = answers('1.1.1.1', address)
                manufacturer.download(self.url, 100)
        self.lookup.reset_mock()
        for url in ('file:///doc.pdf', 'http://example.org:42/doc', 'https://user@vendor.example/a', '/a'):
            with self.subTest(url=url), self.assertRaises(ProviderRequestError):
                manufacturer.download(url, 100)
        self.lookup.assert_not_called()
        self.send.assert_not_called()

    def test_each_redirect_is_checked_and_total_is_bounded(self):
        self.send.side_effect = lambda request: httpx.Response(302, headers={'location': '//cdn.example/path'})
        self.lookup.side_effect = [answers('1.1.1.1'), answers('127.0.0.1')]
        with self.assertRaises(ProviderRequestError):
            manufacturer.download(self.url, 50)
        self.send.assert_called_once()
        self.lookup.side_effect = None
        self.send.reset_mock()
        with self.assertRaises(ProviderRedirectError):
            manufacturer.download(self.url, 50)
        self.assertEqual(self.send.call_count, manufacturer._MAX_HOPS + 1)

    def test_unknown_size_still_enforces_stream_limit_and_closes(self):
        response = httpx.Response(200, stream=httpx.ByteStream(b'0123456789'))
        self.send.return_value = response
        with self.assertRaisesRegex(ProviderResponseError, 'max_bytes'):
            manufacturer.download(self.url, 9)
        self.assertTrue(response.is_closed)

    def test_rejects_large_or_encoded_responses_before_reading(self):
        for headers in ({'Content-Length': '12345'}, {'Content-Encoding': 'gzip'}):
            with self.subTest(headers=headers):
                response = httpx.Response(200, headers=headers, stream=httpx.ByteStream(b'unread'))
                self.send.return_value = response
                with self.assertRaises(ProviderResponseError):
                    manufacturer.download(self.url, 1024)
                self.assertFalse(response.is_stream_consumed)
                self.assertTrue(response.is_closed)

    def test_deadline_is_checked_on_each_small_read(self):
        with patch.object(manufacturer, 'time') as clock:
            clock.monotonic.return_value = 0

            class SlowStream(httpx.SyncByteStream):
                def __iter__(self):
                    yield b'%PDF-'
                    clock.monotonic.return_value = manufacturer._DEADLINE + 1
                    yield b'1'
                    raise AssertionError('read continued after deadline')

            response = httpx.Response(200, stream=SlowStream())
            self.send.return_value = response
            with self.assertRaisesRegex(ProviderTransportError, 'timed out'):
                manufacturer.download(self.url, 1024)
            self.assertTrue(response.is_closed)

    def test_rejects_missing_redirect_location_or_https_downgrade(self):
        for headers in ({}, {'Location': 'http://vendor.example/manual'}):
            with self.subTest(headers=headers), self.assertRaises(ProviderRedirectError):
                self.send.return_value = httpx.Response(302, headers=headers)
                manufacturer.download(self.url, 1024)
        self.assertEqual(self.send.call_count, 2)

    def test_failures_do_not_include_request_url(self):
        self.send.return_value = httpx.Response(403)
        with self.assertRaises(ProviderHTTPError) as error:
            manufacturer.download(self.url, 10)
        self.assertNotIn('manual', str(error.exception))
        self.send.side_effect = httpx.ReadTimeout(self.url)
        with self.assertRaises(ProviderTransportError) as error:
            manufacturer.download(self.url, 10)
        self.assertNotIn('manual', str(error.exception))
