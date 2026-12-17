from backend.app.services import logo_service

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 64


def setup_function():
    logo_service.clear_cache()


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
