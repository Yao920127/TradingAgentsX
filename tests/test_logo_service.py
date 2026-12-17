from backend.app.services import logo_service

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 64


import pytest


@pytest.fixture(autouse=True)
def _isolate(monkeypatch, tmp_path_factory):
    """Clear the cache, use an empty logo dir (not the shipped assets) and block the network fallback."""
    logo_service.clear_cache()
    monkeypatch.setattr(logo_service, "LOCAL_LOGO_DIR", tmp_path_factory.mktemp("empty_logos"))
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", lambda s: None)


def test_extract_domain_strips_scheme_www_and_path():
    assert logo_service.extract_domain("https://www.apple.com/tw/") == "apple.com"
    assert logo_service.extract_domain("http://investor.tsmc.com:8080") == "investor.tsmc.com"
    assert logo_service.extract_domain("") is None
    assert logo_service.extract_domain(None) is None


def test_returns_png_when_website_and_favicon_found(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: "https://www.apple.com")
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: PNG if d == "apple.com" else None)
    assert logo_service.get_company_logo("AAPL") == PNG


def test_returns_none_when_no_website(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    assert logo_service.get_company_logo("XXXX") is None


def test_returns_none_when_favicon_missing(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: "https://x.com")
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: None)
    assert logo_service.get_company_logo("X") is None


def test_result_is_cached_including_misses(monkeypatch):
    calls = []
    def lookup(t):
        calls.append(t)
        return None
    monkeypatch.setattr(logo_service, "_lookup_website", lookup)
    logo_service.get_company_logo("ZZZ")
    logo_service.get_company_logo("zzz")
    assert len(calls) == 1


def test_invalid_ticker_rejected_without_lookup(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: (_ for _ in ()).throw(AssertionError))
    assert logo_service.get_company_logo("../etc/passwd") is None


def test_taiwan_ticker_tries_tw_then_two(monkeypatch):
    seen = []
    def lookup(t):
        seen.append(t)
        return "https://www.tsmc.com" if t.endswith(".TWO") else None
    monkeypatch.setattr(logo_service, "_lookup_website", lookup)
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: PNG)
    assert logo_service.get_company_logo("6488") == PNG
    assert seen == ["6488.TW", "6488.TWO"]


def test_falls_back_to_symbol_logo_when_site_has_no_favicon(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: "https://www.berkshirehathaway.com")
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: None)
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", lambda s: PNG if s == "BRK-B" else None)
    assert logo_service.get_company_logo("BRK-B") == PNG


def test_falls_back_to_symbol_logo_when_no_website(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", lambda s: PNG)
    assert logo_service.get_company_logo("AAPL") == PNG


def test_favicon_wins_over_symbol_fallback(monkeypatch):
    other = PNG + b"x"
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: "https://a.com")
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: PNG)
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", lambda s: other)
    assert logo_service.get_company_logo("A") == PNG


def test_taiwan_symbol_fallback_tries_tw_then_two(monkeypatch):
    seen = []
    def symbol_logo(s):
        seen.append(s)
        return PNG if s.endswith(".TWO") else None
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", symbol_logo)
    assert logo_service.get_company_logo("6488") == PNG
    assert seen == ["6488.TW", "6488.TWO"]


@pytest.fixture
def local_dir(tmp_path, monkeypatch):
    """Logo root: <root>/tw/twse/<digits>.png, <root>/tw/tpex/<digits>.png, <root>/us/<TICKER>.png."""
    (tmp_path / "tw" / "twse").mkdir(parents=True)
    (tmp_path / "tw" / "tpex").mkdir(parents=True)
    (tmp_path / "us").mkdir()
    monkeypatch.setattr(logo_service, "LOCAL_LOGO_DIR", tmp_path)
    return tmp_path


def _boom(*_):
    raise AssertionError("network path must not be used")


def test_local_logo_wins_and_skips_network(local_dir, monkeypatch):
    (local_dir / "tw" / "twse" / "2330.png").write_bytes(PNG)
    monkeypatch.setattr(logo_service, "_lookup_website", _boom)
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", _boom)
    assert logo_service.get_company_logo("2330") == PNG


def test_local_logo_matches_case_insensitively_and_dash_tickers(local_dir, monkeypatch):
    (local_dir / "us" / "BRK-B.png").write_bytes(PNG)
    monkeypatch.setattr(logo_service, "_lookup_website", _boom)
    assert logo_service.get_company_logo("brk-b") == PNG


def test_taiwan_suffix_ticker_uses_bare_local_file(local_dir, monkeypatch):
    (local_dir / "tw" / "twse" / "2330.png").write_bytes(PNG)
    monkeypatch.setattr(logo_service, "_lookup_website", _boom)
    assert logo_service.get_company_logo("2330.TW") == PNG


def test_invalid_local_file_is_ignored_and_network_used(local_dir, monkeypatch):
    (local_dir / "us" / "AAPL.png").write_bytes(b"not a png")
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    monkeypatch.setattr(logo_service, "_fetch_symbol_logo", lambda s: PNG)
    assert logo_service.get_company_logo("AAPL") == PNG


def test_missing_local_file_falls_through_to_network(local_dir, monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: "https://a.com")
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: PNG)
    assert logo_service.get_company_logo("AAPL") == PNG


def test_markets_do_not_cross_match(local_dir, monkeypatch):
    (local_dir / "tw" / "twse" / "AAPL.png").write_bytes(PNG)   # wrong folder for a US ticker
    (local_dir / "us" / "2330.png").write_bytes(PNG)   # wrong folder for a TW ticker
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    assert logo_service.get_company_logo("AAPL") is None
    assert logo_service.get_company_logo("2330") is None


def test_flat_file_in_root_is_not_used(local_dir, monkeypatch):
    (local_dir / "AAPL.png").write_bytes(PNG)
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    assert logo_service.get_company_logo("AAPL") is None


# ---- visibility on the white tile: white-on-transparent logos get a dark backdrop ----

import io

from PIL import Image


def _png(size=(40, 40), bg=(0, 0, 0, 0), shape=None, box=(10, 10, 30, 30)):
    img = Image.new("RGBA", size, bg)
    if shape is not None:
        img.paste(Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), shape), box[:2])
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _pixel(png: bytes, xy):
    return Image.open(io.BytesIO(png)).convert("RGBA").getpixel(xy)


def test_white_logo_on_transparent_gets_dark_backdrop():
    out = logo_service.ensure_visible_on_light(_png(shape=(255, 255, 255, 255)))
    corner = _pixel(out, (0, 0))
    assert corner[3] == 255 and sum(corner[:3]) < 300      # opaque and dark
    assert _pixel(out, (20, 20))[:3] == (255, 255, 255)    # the logo itself is kept


def test_black_logo_on_transparent_is_unchanged():
    src = _png(shape=(0, 0, 0, 255))
    assert logo_service.ensure_visible_on_light(src) == src


def test_colored_transparent_logo_is_unchanged():
    src = _png(shape=(200, 30, 30, 255))
    assert logo_service.ensure_visible_on_light(src) == src


def test_opaque_white_image_is_unchanged():
    src = _png(bg=(255, 255, 255, 255))
    assert logo_service.ensure_visible_on_light(src) == src


def test_undecodable_png_is_returned_as_is():
    assert logo_service.ensure_visible_on_light(PNG + b"junk") == PNG + b"junk"


def test_get_company_logo_applies_backdrop_to_local_white_logo(local_dir, monkeypatch):
    (local_dir / "us" / "AAC.png").write_bytes(_png(shape=(255, 255, 255, 255)))
    monkeypatch.setattr(logo_service, "_lookup_website", _boom)
    out = logo_service.get_company_logo("AAC")
    assert _pixel(out, (0, 0))[3] == 255 and sum(_pixel(out, (0, 0))[:3]) < 300


def test_get_company_logo_applies_backdrop_to_network_white_logo(monkeypatch):
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: "https://a.com")
    monkeypatch.setattr(logo_service, "_fetch_favicon", lambda d: _png(shape=(255, 255, 255, 255)))
    out = logo_service.get_company_logo("AAC")
    corner = _pixel(out, (0, 0))
    assert corner[3] == 255 and sum(corner[:3]) < 300


def test_tpex_logo_is_found_in_tpex_folder(local_dir, monkeypatch):
    (local_dir / "tw" / "tpex" / "6488.png").write_bytes(PNG)
    monkeypatch.setattr(logo_service, "_lookup_website", _boom)
    assert logo_service.get_company_logo("6488") == PNG
    assert logo_service.get_company_logo("6488.TWO") == PNG


def test_twse_wins_when_id_exists_in_both_taiwan_folders(local_dir, monkeypatch):
    other = PNG + b"x"
    (local_dir / "tw" / "twse" / "1234.png").write_bytes(PNG)
    (local_dir / "tw" / "tpex" / "1234.png").write_bytes(other)
    monkeypatch.setattr(logo_service, "_lookup_website", _boom)
    assert logo_service.get_company_logo("1234") == PNG


def test_flat_tw_folder_is_not_used(local_dir, monkeypatch):
    (local_dir / "tw" / "2330.png").write_bytes(PNG)   # must live under twse/ or tpex/
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    assert logo_service.get_company_logo("2330") is None


# ---- known generic placeholder images (e.g. a US flag for new listings) are rejected ----

import hashlib


class _FakeResponse:
    def __init__(self, content, status_code=200):
        self.content = content
        self.status_code = status_code


def test_placeholder_image_from_network_is_rejected(monkeypatch):
    monkeypatch.setattr(logo_service, "PLACEHOLDER_MD5", frozenset({hashlib.md5(PNG).hexdigest()}))
    monkeypatch.setattr(logo_service.requests, "get", lambda *a, **k: _FakeResponse(PNG))
    assert logo_service._download_png("https://x/y.png", None, "x") is None


def test_non_placeholder_image_from_network_is_accepted(monkeypatch):
    monkeypatch.setattr(logo_service, "PLACEHOLDER_MD5", frozenset({"0" * 32}))
    monkeypatch.setattr(logo_service.requests, "get", lambda *a, **k: _FakeResponse(PNG))
    assert logo_service._download_png("https://x/y.png", None, "x") == PNG


def test_placeholder_image_in_local_folder_is_ignored(local_dir, monkeypatch):
    (local_dir / "us" / "HNGE.png").write_bytes(PNG)
    monkeypatch.setattr(logo_service, "PLACEHOLDER_MD5", frozenset({hashlib.md5(PNG).hexdigest()}))
    monkeypatch.setattr(logo_service, "_lookup_website", lambda t: None)
    assert logo_service.get_company_logo("HNGE") is None


def test_shipped_placeholder_hashes_are_well_formed():
    assert logo_service.PLACEHOLDER_MD5
    assert all(len(h) == 32 for h in logo_service.PLACEHOLDER_MD5)
