"""Report Summarizer 的單元測試：四份報告分別摘要後再合併（不打外部 API）。"""
from types import SimpleNamespace

from tradingagents.agents.analysts.report_summarizer import create_report_summarizer

STATE = {
    "market_report": "MARKET-RAW RSI 36.5",
    "sentiment_report": "SENTIMENT-RAW",
    "news_report": "NEWS-RAW",
    "fundamentals_report": "FUNDAMENTALS-RAW",
}


class FakeLLM:
    """記錄每次呼叫的 human message，並回傳可辨識的摘要。"""

    def __init__(self, fail_on: str = "", content_factory=None):
        self.calls: list[str] = []
        self.fail_on = fail_on
        self.content_factory = content_factory or (lambda text: f"SUMMARY<{text.splitlines()[-1]}>")

    def invoke(self, messages):
        human_text = messages[-1].content
        self.calls.append(human_text)
        if self.fail_on and self.fail_on in human_text:
            raise RuntimeError("boom")
        return SimpleNamespace(content=self.content_factory(human_text))


def test_each_report_is_summarized_in_its_own_call():
    llm = FakeLLM()

    create_report_summarizer(llm, "zh-TW")(STATE)

    assert len(llm.calls) == 4
    for raw in STATE.values():
        matching = [call for call in llm.calls if raw in call]
        assert len(matching) == 1
        others = [other for other in STATE.values() if other != raw]
        assert not any(other in matching[0] for other in others)


def test_summary_keeps_fixed_section_order_with_headings():
    llm = FakeLLM()

    summary = create_report_summarizer(llm, "zh-TW")(STATE)["analyst_summary"]

    headings = ["【市場技術摘要】", "【情緒摘要】", "【新聞摘要】", "【基本面摘要】"]
    positions = [summary.index(heading) for heading in headings]
    assert positions == sorted(positions)
    assert "SUMMARY<MARKET-RAW RSI 36.5>" in summary
    assert "SUMMARY<FUNDAMENTALS-RAW>" in summary


def test_english_headings():
    summary = create_report_summarizer(FakeLLM(), "en")(STATE)["analyst_summary"]

    assert "[Market Technical Summary]" in summary
    assert "[Fundamentals Summary]" in summary


def test_missing_report_skips_llm_and_marks_unavailable():
    llm = FakeLLM()
    state = {**STATE, "news_report": ""}

    summary = create_report_summarizer(llm, "zh-TW")(state)["analyst_summary"]

    assert len(llm.calls) == 3
    assert "【新聞摘要】\n無資料" in summary


def test_unselected_analysts_are_omitted_from_summary():
    llm = FakeLLM()

    node = create_report_summarizer(llm, "zh-TW", ["market", "news"])
    summary = node({"market_report": "MARKET-RAW", "news_report": "NEWS-RAW"})["analyst_summary"]

    assert len(llm.calls) == 2
    assert "【市場技術摘要】" in summary
    assert "【新聞摘要】" in summary
    assert "【情緒摘要】" not in summary
    assert "【基本面摘要】" not in summary
    assert "無資料" not in summary


def test_selected_analyst_without_report_still_marked_unavailable():
    llm = FakeLLM()

    node = create_report_summarizer(llm, "zh-TW", ["market", "social"])
    summary = node({"market_report": "MARKET-RAW", "sentiment_report": ""})["analyst_summary"]

    assert len(llm.calls) == 1
    assert "【情緒摘要】\n無資料" in summary
    assert "【新聞摘要】" not in summary


def test_selected_analysts_default_keeps_all_four_sections():
    summary = create_report_summarizer(FakeLLM(), "zh-TW")(STATE)["analyst_summary"]

    for heading in ["【市場技術摘要】", "【情緒摘要】", "【新聞摘要】", "【基本面摘要】"]:
        assert heading in summary


def test_rate_limited_call_is_retried_then_succeeds(monkeypatch):
    from tradingagents.agents.analysts import report_summarizer as rs

    sleeps = []
    monkeypatch.setattr(rs, "_sleep", sleeps.append)

    class FlakyLLM(FakeLLM):
        def invoke(self, messages):
            if len(self.calls) < 2:
                self.calls.append(messages[-1].content)
                raise RuntimeError("Error code: 429 - rate limit exceeded")
            return super().invoke(messages)

    llm = FlakyLLM()
    summary = create_report_summarizer(llm, "zh-TW", ["market"])({"market_report": "MARKET-RAW"})

    assert "SUMMARY<MARKET-RAW>" in summary["analyst_summary"]
    assert sleeps == list(rs.RATE_LIMIT_BACKOFF_SECONDS)


def test_rate_limit_exhausted_falls_back_to_original_report(monkeypatch):
    from tradingagents.agents.analysts import report_summarizer as rs

    monkeypatch.setattr(rs, "_sleep", lambda _: None)

    class AlwaysLimited(FakeLLM):
        def invoke(self, messages):
            self.calls.append(messages[-1].content)
            raise RuntimeError("429 Too Many Requests")

    llm = AlwaysLimited()
    summary = create_report_summarizer(llm, "zh-TW", ["market"])({"market_report": "MARKET-RAW"})

    assert "【市場技術摘要】\nMARKET-RAW" in summary["analyst_summary"]
    assert len(llm.calls) == len(rs.RATE_LIMIT_BACKOFF_SECONDS) + 1


def test_non_rate_limit_error_is_not_retried(monkeypatch):
    from tradingagents.agents.analysts import report_summarizer as rs

    sleeps = []
    monkeypatch.setattr(rs, "_sleep", sleeps.append)
    llm = FakeLLM(fail_on="MARKET-RAW")

    create_report_summarizer(llm, "zh-TW", ["market"])({"market_report": "MARKET-RAW"})

    assert len(llm.calls) == 1
    assert sleeps == []


def test_concurrency_is_capped():
    import threading
    import time as _time
    from tradingagents.agents.analysts import report_summarizer as rs

    lock = threading.Lock()
    state = {"now": 0, "peak": 0}

    class SlowLLM(FakeLLM):
        def invoke(self, messages):
            with lock:
                state["now"] += 1
                state["peak"] = max(state["peak"], state["now"])
            _time.sleep(0.05)
            with lock:
                state["now"] -= 1
            return super().invoke(messages)

    create_report_summarizer(SlowLLM(), "zh-TW")(STATE)

    assert state["peak"] <= rs.MAX_CONCURRENCY


def test_no_active_sections_does_not_crash():
    llm = FakeLLM()

    summary = create_report_summarizer(llm, "zh-TW", ["unknown"])(STATE)["analyst_summary"]

    assert summary == ""
    assert llm.calls == []


def test_failed_section_falls_back_to_original_report_only_for_that_section():
    llm = FakeLLM(fail_on="NEWS-RAW")

    summary = create_report_summarizer(llm, "zh-TW")(STATE)["analyst_summary"]

    assert "【新聞摘要】\nNEWS-RAW" in summary
    assert "SUMMARY<MARKET-RAW RSI 36.5>" in summary
    assert "SUMMARY<SENTIMENT-RAW>" in summary


def test_empty_llm_output_falls_back_to_original_report():
    llm = FakeLLM(content_factory=lambda text: "")

    summary = create_report_summarizer(llm, "zh-TW")(STATE)["analyst_summary"]

    assert "【市場技術摘要】\nMARKET-RAW RSI 36.5" in summary


def test_responses_api_content_blocks_are_normalized():
    blocks = [{"type": "reasoning", "summary": [], "content": []}, {"type": "text", "text": "OK"}]
    llm = FakeLLM(content_factory=lambda text: blocks)

    summary = create_report_summarizer(llm, "zh-TW")(STATE)["analyst_summary"]

    assert "【市場技術摘要】\nOK" in summary
