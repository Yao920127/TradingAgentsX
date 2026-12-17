"""Company logo lookup: yfinance website -> domain -> favicon PNG.

Only the public company domain is sent to the favicon service; results
(including misses) are cached in memory with a TTL.
"""
import logging
import re
import threading
import time
from typing import Dict, Optional, Tuple
from urllib.parse import urlparse

import requests

logger = logging.getLogger(__name__)

FAVICON_URL = "https://t1.gstatic.com/faviconV2"
FAVICON_SIZE = 128
REQUEST_TIMEOUT_SEC = 8
HIT_TTL_SEC = 7 * 24 * 3600
MISS_TTL_SEC = 6 * 3600
MAX_LOGO_BYTES = 200_000
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
TICKER_PATTERN = re.compile(r"^[A-Z0-9.\-^=]{1,15}$")

_cache: Dict[str, Tuple[float, Optional[bytes]]] = {}
_lock = threading.Lock()


def clear_cache() -> None:
    with _lock:
        _cache.clear()


def extract_domain(website: Optional[str]) -> Optional[str]:
    """Return the bare host of a website URL (no scheme, port, path or leading www.)."""
    if not website:
        return None
    parsed = urlparse(website if "//" in website else f"//{website}")
    host = (parsed.hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    return host or None


def _lookup_website(yf_symbol: str) -> Optional[str]:
    import yfinance as yf

    try:
        return yf.Ticker(yf_symbol).info.get("website")
    except Exception as e:
        logger.warning("yfinance 取得 %s 官網失敗：%s", yf_symbol, e)
        return None


def _fetch_favicon(domain: str) -> Optional[bytes]:
    try:
        resp = requests.get(
            FAVICON_URL,
            params={
                "client": "SOCIAL",
                "type": "FAVICON",
                "fallback_opts": "TYPE,SIZE,URL",
                "url": f"https://{domain}",
                "size": FAVICON_SIZE,
            },
            timeout=REQUEST_TIMEOUT_SEC,
        )
    except requests.RequestException as e:
        logger.warning("取得 %s favicon 失敗：%s", domain, e)
        return None
    body = resp.content
    if resp.status_code != 200 or not body.startswith(PNG_MAGIC) or len(body) > MAX_LOGO_BYTES:
        return None
    return body


def _candidate_symbols(ticker: str) -> Tuple[str, ...]:
    if ticker[0].isdigit() and "." not in ticker:
        return (f"{ticker}.TW", f"{ticker}.TWO")
    return (ticker,)


def _resolve(ticker: str) -> Optional[bytes]:
    for symbol in _candidate_symbols(ticker):
        domain = extract_domain(_lookup_website(symbol))
        if domain:
            return _fetch_favicon(domain)
    return None


def get_company_logo(ticker: str) -> Optional[bytes]:
    """Return PNG bytes for the company's logo, or None when unavailable."""
    key = (ticker or "").strip().upper()
    if not TICKER_PATTERN.match(key):
        return None
    now = time.time()
    with _lock:
        cached = _cache.get(key)
        if cached and cached[0] > now:
            return cached[1]
    logo = _resolve(key)
    ttl = HIT_TTL_SEC if logo else MISS_TTL_SEC
    with _lock:
        _cache[key] = (now + ttl, logo)
    return logo
