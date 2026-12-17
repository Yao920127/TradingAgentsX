from backend.app.services import logo_service

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 64


import pytest


@pytest.fixture(autouse=True)
def _isolate(monkeypatch):
    """Clear the cache and block real network access to the symbol-based fallback."""
    logo_service.clear_cache()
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
