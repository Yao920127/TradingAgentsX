"""
Report Summarizer — 將 4 份分析師報告「分別」壓縮後，合併成單一結構化摘要。

用途：在 Bull/Bear 研究員和風險辯論員收到報告之前，
先用 quick_thinking_llm 壓縮，減少下游 agent 的 input tokens。

每份報告各自一次 LLM 呼叫（平行執行）：
- 模型一次只看到一份報告，數字不會被寫進別的章節。
- 各份報告有自己的篇幅，不會被較長的報告擠壓。
- 某一份摘要失敗時只有那一份退回原文，其餘照常。
"""

import logging
import time
from concurrent.futures import ThreadPoolExecutor

from langchain_core.messages import HumanMessage

from tradingagents.agents.utils.agent_utils import make_cached_system_message
from tradingagents.agents.utils.output_filter import _normalize_content
from tradingagents.agents.prompts import (
    get_section_summarizer_prompt,
    get_section_summary_title,
)

logger = logging.getLogger(__name__)

# 同時送出的摘要請求上限：BYOK 金鑰常有低 RPM 限制，四份同時送容易 429
MAX_CONCURRENCY = 2
# 遇到限流（429）時的重試等待秒數；用完仍失敗才退回原文
RATE_LIMIT_BACKOFF_SECONDS = (2.0, 5.0)
_sleep = time.sleep


def _is_rate_limited(exc: Exception) -> bool:
    if getattr(exc, "status_code", None) == 429:
        return True
    text = str(exc).lower()
    return any(marker in text for marker in ("429", "rate limit", "rate_limit", "resource_exhausted"))

# (章節鍵, state 欄位)；順序即合併後摘要的章節順序
REPORT_SECTIONS = (
    ("market", "market_report"),
    ("sentiment", "sentiment_report"),
    ("news", "news_report"),
    ("fundamentals", "fundamentals_report"),
)

# 分析師類型（setup.py 的 selected_analysts）→ 章節鍵
ANALYST_TO_SECTION = {
    "market": "market",
    "social": "sentiment",
    "news": "news",
    "fundamentals": "fundamentals",
}

UNAVAILABLE_TEXT = {"en": "Data unavailable", "zh-TW": "無資料"}
HUMAN_INSTRUCTION = {
    "en": "Please summarize the following analyst report:",
    "zh-TW": "請摘要以下這份分析師報告：",
}


def _lang(language: str) -> str:
    return "en" if language == "en" else "zh-TW"


def _invoke_with_backoff(llm, messages, section: str) -> str:
    """呼叫 LLM；僅在限流錯誤時退避重試，其他錯誤直接拋出。"""
    for delay in (*RATE_LIMIT_BACKOFF_SECONDS, None):
        try:
            return _normalize_content(llm.invoke(messages).content).strip()
        except Exception as e:
            if delay is None or not _is_rate_limited(e):
                raise
            logger.warning(f"[Report Summarizer] {section} 遇到限流，{delay:g} 秒後重試: {e}")
            _sleep(delay)
    raise RuntimeError("unreachable")  # pragma: no cover


def _summarize_section(llm, section: str, report: str, language: str) -> str:
    """摘要單一份報告；沒有報告時不呼叫 LLM，失敗或空輸出時退回原文。"""
    if not report or not report.strip():
        return UNAVAILABLE_TEXT[_lang(language)]

    messages = [
        # Claude → cache_control；其他 → 普通
        make_cached_system_message(get_section_summarizer_prompt(section, language), llm),
        HumanMessage(content=f"{HUMAN_INSTRUCTION[_lang(language)]}\n\n{report}"),
    ]
    try:
        summary = _invoke_with_backoff(llm, messages, section)
    except Exception as e:
        # 不中斷整個 graph；下游改讀這一份的原文，而不是空白
        logger.warning(f"[Report Summarizer] {section} 摘要失敗，改用原始報告: {e}")
        return report

    if not summary:
        logger.warning(f"[Report Summarizer] {section} 摘要為空，改用原始報告")
        return report
    return summary


def create_report_summarizer(llm, language: str = "zh-TW", selected_analysts=None):
    """建立 Report Summarizer 節點。

    Args:
        llm: quick_thinking_llm（使用者設定的輕量模型）
        language: 輸出語言，"en" 或 "zh-TW"
        selected_analysts: 使用者選擇的分析師類型；未選的分析師不輸出章節。
            None 表示四份都納入。有選但沒產出報告的仍會標示「無資料」。

    Returns:
        LangGraph 節點函式 node(state) -> dict
    """
    if selected_analysts is None:
        active_sections = {section for section, _ in REPORT_SECTIONS}
    else:
        active_sections = {
            ANALYST_TO_SECTION[a] for a in selected_analysts if a in ANALYST_TO_SECTION
        }

    def summarizer_node(state) -> dict:
        reports = [
            (section, state.get(field, "") or "")
            for section, field in REPORT_SECTIONS
            if section in active_sections
        ]

        with ThreadPoolExecutor(max_workers=max(1, min(len(reports), MAX_CONCURRENCY))) as executor:
            summaries = list(
                executor.map(
                    lambda item: _summarize_section(llm, item[0], item[1], language),
                    reports,
                )
            )

        if language == "en":
            parts = [
                f"[{get_section_summary_title(section, language)}]\n{summary}"
                for (section, _), summary in zip(reports, summaries)
            ]
        else:
            parts = [
                f"【{get_section_summary_title(section, language)}】\n{summary}"
                for (section, _), summary in zip(reports, summaries)
            ]

        return {"analyst_summary": "\n\n".join(parts)}

    return summarizer_node
