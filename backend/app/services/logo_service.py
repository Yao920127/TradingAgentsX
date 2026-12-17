"""Company logo lookup, in priority order.

0. Local file (offline), under backend/app/assets/company_logos/:
   tw/twse/<digits>.png, tw/tpex/<digits>.png (Taiwan; TWSE is tried first),
   us/<TICKER>.png (everything else).
1. yfinance website -> domain -> favicon PNG.
2. Fallback for sites without a favicon (e.g. berkshirehathaway.com): a
   symbol-keyed logo image.

Only the public company domain / ticker symbol is sent to external services;
results (including misses) are cached in memory with a TTL.
"""
import hashlib
import io
import logging
import re
import threading
import time
from pathlib import Path
from typing import Dict, Optional, Tuple
from urllib.parse import urlparse

import requests
from PIL import Image

logger = logging.getLogger(__name__)

# Generic images the symbol-logo source returns for unknown companies; showing
# them would be worse than the initials badge. md5 of the PNG bytes.
PLACEHOLDER_MD5 = frozenset({
    "33186a4ae84f23b2ca0868c39584c09e",  # US flag shown for new listings
    "a649625489b4e49c16cf2b5add3f1493",  # black house icon shown for SPAC units/warrants
})
TAIWAN_BOARDS = ("twse", "tpex")
LOCAL_LOGO_DIR = Path(__file__).resolve().parent.parent / "assets" / "company_logos"
FAVICON_URL = "https://t1.gstatic.com/faviconV2"
FAVICON_SIZE = 128
SYMBOL_LOGO_URL = "https://financialmodelingprep.com/image-stock/{symbol}.png"
REQUEST_TIMEOUT_SEC = 8
HIT_TTL_SEC = 7 * 24 * 3600
MISS_TTL_SEC = 6 * 3600
MAX_LOGO_BYTES = 200_000
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
# The UI shows logos on a white tile: white-on-transparent logos would vanish,
# so those get a dark backdrop. Opaque and dark/colored logos are left alone.
DARK_BACKDROP = (30, 41, 59, 255)
VISIBLE_ALPHA = 40
TRANSPARENT_BELOW_COVERAGE = 0.9
WHITE_LUMA_THRESHOLD = 225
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


def _download_png(url: str, params: Optional[dict], label: str) -> Optional[bytes]:
    """GET an image and return it only when it is a reasonably small, real PNG."""
    try:
        resp = requests.get(url, params=params, timeout=REQUEST_TIMEOUT_SEC)
    except requests.RequestException as e:
        logger.warning("取得 %s logo 失敗：%s", label, e)
        return None
    body = resp.content
    if resp.status_code != 200 or not _is_valid_png(body):
        return None
    return body


def _fetch_favicon(domain: str) -> Optional[bytes]:
    return _download_png(
        FAVICON_URL,
        {
            "client": "SOCIAL",
            "type": "FAVICON",
            "fallback_opts": "TYPE,SIZE,URL",
            "url": f"https://{domain}",
            "size": FAVICON_SIZE,
        },
        domain,
    )


def _fetch_symbol_logo(yf_symbol: str) -> Optional[bytes]:
    return _download_png(SYMBOL_LOGO_URL.format(symbol=yf_symbol), None, yf_symbol)


def _is_valid_png(body: bytes) -> bool:
    return (
        body.startswith(PNG_MAGIC)
        and len(body) <= MAX_LOGO_BYTES
        and hashlib.md5(body).hexdigest() not in PLACEHOLDER_MD5
    )


def _is_taiwan(ticker: str) -> bool:
    return ticker[0].isdigit()


def _local_dirs(ticker: str) -> Tuple[Path, ...]:
    """Folders to search for a ticker; the Taiwan board is unknown from the id alone."""
    if _is_taiwan(ticker):
        return tuple((LOCAL_LOGO_DIR / "tw" / board).resolve() for board in TAIWAN_BOARDS)
    return ((LOCAL_LOGO_DIR / "us").resolve(),)


def _read_local_png(folder: Path, name: str) -> Optional[bytes]:
    path = (folder / f"{name}.png").resolve()
    if path.parent != folder or not path.is_file():
        return None
    try:
        body = path.read_bytes()
    except OSError as e:
        logger.warning("讀取本地 logo %s 失敗：%s", path.name, e)
        return None
    if _is_valid_png(body):
        return body
    logger.warning("本地 logo %s 不是有效的 PNG（或超過大小限制），略過", path.name)
    return None


def _local_logo(ticker: str) -> Optional[bytes]:
    """Logo shipped with the app; '2330.TW' / '6488.TWO' also match the bare id."""
    names = [ticker]
    if _is_taiwan(ticker) and "." in ticker:
        names.append(ticker.split(".")[0])
    for folder in _local_dirs(ticker):
        for name in names:
            body = _read_local_png(folder, name)
            if body:
                return body
    return None


def ensure_visible_on_light(png: bytes) -> bytes:
    """Flatten a mostly-white transparent logo onto a dark backdrop; return others untouched."""
    try:
        img = Image.open(io.BytesIO(png)).convert("RGBA")
        pixels = list(img.get_flattened_data() if hasattr(img, "get_flattened_data") else img.getdata())
    except Exception as e:
        logger.warning("無法解析 logo 圖片，略過底色處理：%s", e)
        return png
    visible = [p for p in pixels if p[3] > VISIBLE_ALPHA]
    if not visible or len(visible) >= TRANSPARENT_BELOW_COVERAGE * len(pixels):
        return png  # empty, or effectively opaque: has its own background
    mean_luma = sum(0.299 * r + 0.587 * g + 0.114 * b for r, g, b, _ in visible) / len(visible)
    if mean_luma <= WHITE_LUMA_THRESHOLD:
        return png
    backdrop = Image.new("RGBA", img.size, DARK_BACKDROP)
    backdrop.alpha_composite(img)
    out = io.BytesIO()
    backdrop.save(out, format="PNG", optimize=True)
    return out.getvalue()


def _candidate_symbols(ticker: str) -> Tuple[str, ...]:
    if _is_taiwan(ticker) and "." not in ticker:
        return (f"{ticker}.TW", f"{ticker}.TWO")
    return (ticker,)


def _resolve(ticker: str) -> Optional[bytes]:
    local = _local_logo(ticker)
    if local:
        return local
    symbols = _candidate_symbols(ticker)
    for symbol in symbols:
        domain = extract_domain(_lookup_website(symbol))
        logo = _fetch_favicon(domain) if domain else None
        if logo:
            return logo
    for symbol in symbols:
        logo = _fetch_symbol_logo(symbol)
        if logo:
            return logo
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
    resolved = _resolve(key)
    logo = ensure_visible_on_light(resolved) if resolved else None
    ttl = HIT_TTL_SEC if logo else MISS_TTL_SEC
    with _lock:
        _cache[key] = (now + ttl, logo)
    return logo
