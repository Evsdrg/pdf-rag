"""Anonymous download of a manufacturer attachment selected from a provider listing."""
import ipaddress
import socket
import time
from contextlib import closing

import httpx

from .base import (ProviderHTTPError, ProviderRedirectError, ProviderRequestError,
                   ProviderResponseError, ProviderTransportError)

_REDIRECTS = {301, 302, 303, 307, 308}
_MAX_HOPS = 5
_TIMEOUT = 12.0
_DEADLINE = 45.0


def _public_address(url: httpx.URL) -> str:
    if (url.scheme not in ('http', 'https') or not url.raw_host or url.userinfo
            or url.port is not None or b'%' in url.raw_host or b'\\' in url.raw_host):
        raise ProviderRequestError('Invalid manufacturer URL')
    port = 443 if url.scheme == 'https' else 80
    rows = socket.getaddrinfo(url.raw_host.decode('ascii'), port, type=socket.SOCK_STREAM)
    addresses = [ipaddress.ip_address(row[4][0]) for row in rows]
    for address in addresses:
        addr = getattr(address, 'ipv4_mapped', None) or address
        if not addr.is_global or addr.is_multicast or addr.is_reserved:
            raise ProviderRequestError('Manufacturer URL is not public')
    if not addresses:
        raise ProviderTransportError('No manufacturer address')
    return str(min(addresses, key=lambda addr: addr.version))


def _remaining(deadline: float) -> float:
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise ProviderTransportError('Manufacturer download timed out')
    return min(remaining, _TIMEOUT)


def _body(response: httpx.Response, limit: int, deadline: float) -> bytes:
    size = response.headers.get('content-length', '')
    if size.isdecimal() and (len(size) > 20 or int(size) > limit):
        raise ProviderResponseError('Manufacturer response exceeds max_bytes')
    # We ask for identity: don't expand an unsolicited compressed stream before
    # the size check, or buffer small reads into a large chunk before checking time.
    if response.headers.get('content-encoding', 'identity').strip().lower() != 'identity':
        raise ProviderResponseError('Unexpected manufacturer content encoding')
    body = bytearray()
    for chunk in response.iter_bytes():
        _remaining(deadline)
        if len(body) + len(chunk) > limit:
            raise ProviderResponseError('Manufacturer response exceeds max_bytes')
        body.extend(chunk)
    _remaining(deadline)
    return bytes(body)


def _get(url: httpx.URL, limit: int, deadline: float) -> bytes:
    for hop in range(_MAX_HOPS + 1):
        _remaining(deadline)
        # Connect to the checked address, but verify TLS against the original host.
        # A fresh transport per hop avoids sharing cookies or connections across sites.
        address = _public_address(url)
        request = httpx.Request(
            'GET', url.copy_with(host=address, fragment=None),
            headers={'Host': url.netloc, 'Accept-Encoding': 'identity', 'User-Agent': 'pdf-rag/1.0'},
            extensions={'sni_hostname': url.raw_host.decode('ascii'),
                        'timeout': httpx.Timeout(_remaining(deadline)).as_dict()},
        )
        with httpx.HTTPTransport(trust_env=False) as transport, closing(transport.handle_request(request)) as response:
            if response.status_code == 200:
                return _body(response, limit, deadline)
            if response.status_code not in _REDIRECTS:
                raise ProviderHTTPError(response.status_code, 'manufacturer')
            location = response.headers.get('location')
            if not location or hop == _MAX_HOPS:
                raise ProviderRedirectError('Invalid manufacturer redirect')
            next_url = url.join(location)
            if url.scheme == 'https' and next_url.scheme != 'https':
                raise ProviderRedirectError('Manufacturer redirect downgraded HTTPS')
            url = next_url


def download(url: str, max_bytes: int) -> bytes:
    if type(max_bytes) is not int or max_bytes < 0:
        raise ProviderRequestError('Invalid manufacturer download limit')
    try:
        return _get(httpx.URL(url), max_bytes, time.monotonic() + _DEADLINE)
    except (httpx.InvalidURL, ValueError, UnicodeError):
        raise ProviderRequestError('Invalid manufacturer URL') from None
    except (httpx.HTTPError, OSError):
        raise ProviderTransportError('Manufacturer download failed') from None
