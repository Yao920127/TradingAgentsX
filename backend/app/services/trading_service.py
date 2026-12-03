"""
TradingAgentsX service integration
"""
import sys
import os
from pathlib import Path
from typing import Callable, Dict, Any, List, Optional
import logging

# Add parent directory to path to import tradingagents
sys.path.insert(0, str(Path(__file__).parent.parent.parent.parent))

from tradingagents.graph.trading_graph import TradingAgentsXGraph
from tradingagents.default_config import DEFAULT_CONFIG
from tradingagents.utils.zh_convert import localize_for
from tradingagents.utils.report_format import normalize_reports
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

# 使用者 BYOK 的新聞 / 社群資料金鑰 → 資料層讀取的環境變數名稱。
# 未提供時保留伺服器端環境變數（部署者可在 Railway 設定共用金鑰）。
DATA_API_KEY_ENV_VARS = {
    "finnhub_api_key": "FINNHUB_API_KEY",
    "marketaux_api_key": "MARKETAUX_API_KEY",
    "newsapi_api_key": "NEWSAPI_API_KEY",
    "jina_api_key": "JINA_API_KEY",
    "apify_api_token": "APIFY_API_TOKEN",
    "lunarcrush_api_key": "LUNARCRUSH_API_KEY",
    # Hugging Face：下載本地嵌入模型時使用（huggingface_hub 於請求當下讀取 HF_TOKEN）
    "hf_token": "HF_TOKEN",
}


def _apply_env_overrides(overrides: Dict[str, Optional[str]]) -> Dict[str, Optional[str]]:
    """寫入非空的覆寫值，回傳被覆寫變數的原始值（None 代表原本不存在）。"""
    originals: Dict[str, Optional[str]] = {}
    for env_var, value in overrides.items():
        if value and value.strip():
            originals[env_var] = os.environ.get(env_var)
            os.environ[env_var] = value.strip()
    return originals


def _restore_env(originals: Dict[str, Optional[str]]) -> None:
    for env_var, original in originals.items():
        if original is None:
            os.environ.pop(env_var, None)
        else:
            os.environ[env_var] = original


class TradingService:
    """Service class for interacting with TradingAgentsX"""
    
    def __init__(self):
        self.default_config = DEFAULT_CONFIG.copy()
        
    def create_config(
        self,
        research_depth: int = 1,
        deep_think_llm: str = "claude-sonnet-5-5",
        quick_think_llm: str = "claude-haiku-5-5",
    ) -> Dict[str, Any]:
        """Create configuration for TradingAgentsX

        Args:
            research_depth: Research depth (1-5)
            deep_think_llm: Deep thinking LLM model
            quick_think_llm: Quick thinking LLM model
        """
        config = self.default_config.copy()
        config["deep_think_llm"] = deep_think_llm
        config["quick_think_llm"] = quick_think_llm
        config["results_dir"] = settings.results_dir
        config["max_debate_rounds"] = research_depth
        config["max_risk_discuss_rounds"] = research_depth

        return config
    
    async def run_analysis(
        self,
        ticker: str,
        analysis_date: str,
        openai_api_key: Optional[str] = None,
        openai_base_url: str = "https://api.openai.com/v1",
        quick_think_base_url: str = "https://api.anthropic.com/v1",
        deep_think_base_url: str = "https://api.anthropic.com/v1",
        quick_think_api_key: Optional[str] = None,
        deep_think_api_key: Optional[str] = None,
        embedding_base_url: str = "https://api.openai.com/v1",
        embedding_api_key: Optional[str] = None,
        embedding_model: str = "all-mpnet-base-v2",  # Default to local model
        alpha_vantage_api_key: Optional[str] = None,
        finmind_api_key: Optional[str] = None,  # 台灣股市資料 API
        data_api_keys: Optional[Dict[str, str]] = None,  # 新聞 / 社群資料金鑰，鍵名見 DATA_API_KEY_ENV_VARS
        market_type: str = "us",  # 市場類型：us (美股) 或 tw (台股)
        analysts: Optional[List[str]] = None,
        research_depth: int = 1,
        deep_think_llm: str = "claude-sonnet-5-5",
        quick_think_llm: str = "claude-opus-5-5",
        language: str = "zh-TW",  # Language for agent reports: 'en' or 'zh-TW'
        progress_callback: Optional[Callable[[Dict[str, Any]], None]] = None,
    ) -> Dict[str, Any]:
        """
        Run trading analysis for a given ticker and date with user-provided API keys
        
        Args:
            ticker: Stock ticker symbol
            analysis_date: Date in YYYY-MM-DD format
            openai_api_key: OpenAI API Key (required)
            openai_base_url: OpenAI API Base URL (optional, deprecated)
            quick_think_base_url: Base URL for Quick Thinking Model
            deep_think_base_url: Base URL for Deep Thinking Model
            alpha_vantage_api_key: Alpha Vantage API Key (optional, for US stocks)
            finmind_api_key: FinMind API Token (optional, for Taiwan stocks)
            data_api_keys: News / social data keys (Finnhub, Marketaux, NewsAPI, Jina, Apify, LunarCrush)
            market_type: Market type - 'us' for US stocks, 'tw' for Taiwan stocks
            analysts: List of analyst types to include
            research_depth: Research depth (1-5)
            deep_think_llm: Deep thinking LLM model
            quick_think_llm: Quick thinking LLM model
            progress_callback: Called with a progress snapshot as each agent starts/finishes
            
        Returns:
            Dict containing analysis results
        """
        try:
            # Default analysts if not provided
            if analysts is None:
                analysts = ["market", "social", "news", "fundamentals"]
            
            # Dynamically set environment variables for this request
            # (dataflows read keys from env vars; originals are restored in finally)
            original_env = _apply_env_overrides({
                "OPENAI_API_KEY": openai_api_key,
                "ALPHA_VANTAGE_API_KEY": alpha_vantage_api_key,
                "FINMIND_API_TOKEN": finmind_api_key,
                **{
                    env_var: (data_api_keys or {}).get(field)
                    for field, env_var in DATA_API_KEY_ENV_VARS.items()
                },
            })

            try:
                
                # Create configuration
                logger.info(f"Initializing TradingAgentsX for {ticker} on {analysis_date}")
                config = self.create_config(research_depth, deep_think_llm, quick_think_llm)
                
                # Normalize base URLs (ensure lowercase paths, common issue with custom endpoints)
                def normalize_base_url(url: str) -> str:
                    """Normalize base URL to ensure proper formatting"""
                    if url:
                        # Replace common case variations
                        url = url.replace("/V1", "/v1")
                        url = url.replace("/V2", "/v2")
                    return url
                
                # Override with user-provided settings
                config["llm_provider"] = "openai"
                # Use specific base URLs if provided, otherwise fallback to openai_base_url
                config["quick_think_base_url"] = normalize_base_url(
                    quick_think_base_url if quick_think_base_url != "https://api.openai.com/v1" else openai_base_url
                )
                config["deep_think_base_url"] = normalize_base_url(
                    deep_think_base_url if deep_think_base_url != "https://api.openai.com/v1" else openai_base_url
                )
                # Set backend_url as a fallback
                config["backend_url"] = normalize_base_url(openai_base_url)
                
                # Resolve API keys: Use specific key if provided, else fallback to openai_api_key (legacy/shared)
                # Note: For non-OpenAI providers, the user MUST provide the specific key if it differs from the shared one.
                config["quick_think_api_key"] = quick_think_api_key if quick_think_api_key else openai_api_key
                config["deep_think_api_key"] = deep_think_api_key if deep_think_api_key else openai_api_key
                
                # Embedding configuration: determine provider based on model name
                local_embedding_models = ["all-mpnet-base-v2"]
                is_local_embedding = embedding_model in local_embedding_models
                
                if is_local_embedding:
                    # Local embedding: use sentence-transformers (no API key needed)
                    config["embedding_provider"] = "local"
                    config["embedding_model"] = embedding_model
                    logger.info(f"Using local embedding model: {embedding_model}")
                else:
                    # OpenAI embedding: requires API key
                    config["embedding_provider"] = "openai"
                    config["embedding_model"] = embedding_model
                    config["embedding_base_url"] = normalize_base_url(embedding_base_url)
                    config["embedding_api_key"] = embedding_api_key if embedding_api_key else openai_api_key
                    logger.info(f"Using OpenAI embedding model: {embedding_model}")
                
                # 根據 market_type 設定資料供應商
                if market_type in ["twse", "tpex"]:
                    # 台股（上市/上櫃/興櫃）：使用 FinMind 作為所有資料來源
                    market_label = "上市" if market_type == "twse" else "上櫃/興櫃"
                    logger.info(f"Market type: Taiwan stocks ({market_label}) - using FinMind data provider")
                    config["data_vendors"] = {
                        "core_stock_apis": "finmind",
                        "technical_indicators": "finmind",
                        "fundamental_data": "finmind",
                        # 新聞：FinMind 公告／法人動態 + 多來源聚合（國際媒體報導）
                        "news_data": "finmind,aggregator",
                        "social_data": "aggregator",  # PTT 股票板等
                    }
                    # 所有工具也使用 finmind（新聞類同時查詢聚合來源）
                    config["tool_vendors"] = {
                        "get_stock_data": "finmind",
                        "get_indicators": "finmind",
                        "get_fundamentals": "finmind",
                        "get_balance_sheet": "finmind",
                        "get_cashflow": "finmind",
                        "get_income_statement": "finmind",
                        "get_news": "finmind,aggregator",
                        "get_global_news": "finmind,aggregator",
                        "get_insider_sentiment": "finmind",
                        "get_insider_transactions": "finmind",
                    }
                    # 儲存市場類型供 price_service 使用
                    config["market_type"] = market_type
                else:
                    # 美股與其他市場：新聞 / 社群沿用 default_config 的 aggregator
                    # （Finnhub / Marketaux / NewsAPI / GDELT + Jina）。聚合來源全部無結果時，
                    # route_to_vendor 先備援到免費來源（google → local），最後才用付費來源（alpha_vantage → openai）。
                    logger.info("Market type: US/international stocks - using aggregated news and social providers")

                # Set language for agent reports
                config["language"] = language
                logger.info(f"Language for reports: {language}")
                
                # Initialize TradingAgentsX graph
                graph = TradingAgentsXGraph(analysts, config=config, debug=True)
                
                # Run analysis
                logger.info(f"Running analysis for {ticker}")
                final_state, decision = graph.propagate(
                    ticker, analysis_date, progress_callback=progress_callback
                )
            
                # Extract reports from final state
                # 統一標題層級（## / ###）；繁體中文報告另把 LLM 混入的簡體字轉為繁體，也避免 PDF 缺字
                reports = localize_for(language, normalize_reports({
                    "market_report": final_state.get("market_report"),
                    "sentiment_report": final_state.get("sentiment_report"),
                    "news_report": final_state.get("news_report"),
                    "fundamentals_report": final_state.get("fundamentals_report"),
                    "analyst_summary": final_state.get("analyst_summary"),
                    "investment_plan": final_state.get("investment_plan"),
                    "trader_investment_plan": final_state.get("trader_investment_plan"),
                    "final_trade_decision": final_state.get("final_trade_decision"),
                    "investment_debate_state": final_state.get("investment_debate_state"),
                    "risk_debate_state": final_state.get("risk_debate_state"),
                }))
                decision = localize_for(language, decision)

                # Log report completeness for debugging
                for key, value in reports.items():
                    if isinstance(value, dict):
                        sub_filled = [k for k, v in value.items() if v and k not in ("count", "latest_speaker")]
                        logger.info(f"📊 Report '{key}': filled fields = {sub_filled}")
                    else:
                        status_icon = "✅" if value else "❌"
                        logger.info(f"📊 Report '{key}': {status_icon} {'populated' if value else 'EMPTY'}")

                # Load price data
                from backend.app.services.price_service import PriceService
                price_data = None
                price_stats = None
                
                try:
                    price_df = PriceService.load_price_data(ticker, config.get("data_cache_dir")) # type: ignore
                    if price_df is not None:
                        # 將價格數據限制在分析日期前 1 年的範圍內
                        import polars as pl_filter # type: ignore
                        from datetime import datetime as dt_filter, timedelta as td_filter
                        
                        try:
                            analysis_date_dt = dt_filter.strptime(analysis_date, "%Y-%m-%d")
                            one_year_ago = analysis_date_dt - td_filter(days=365)
                            
                            price_df = price_df.filter(
                                (pl_filter.col("Date") >= one_year_ago) &
                                (pl_filter.col("Date") <= analysis_date_dt)
                            )
                            if price_df.is_empty():
                                logger.warning(f"Price data filtered to 0 rows for {ticker} (date range: {one_year_ago.strftime('%Y-%m-%d')} ~ {analysis_date}), skipping chart")
                                price_df = None
                            else:
                                logger.info(f"Filtered price data to 1-year window: {one_year_ago.strftime('%Y-%m-%d')} ~ {analysis_date}")
                        except Exception as filter_err:
                            logger.warning(f"Could not filter price data to 1-year window: {filter_err}")

                        new_listing_chart = (
                            PriceService.prepare_new_listing_chart(ticker, price_df, analysis_date)
                            if price_df is not None and not price_df.is_empty()
                            else None
                        )
                        if new_listing_chart is not None:
                            # 剛上市、日 K 不足：改用盤中 K 線，否則圖表只有一個點畫不出來
                            price_data, price_stats = new_listing_chart
                            logger.info(f"{ticker} 為新上市股票，價格圖改用 {price_stats['interval']} 盤中 K 線")
                        elif price_df is not None and not price_df.is_empty():
                            price_data = PriceService.prepare_chart_data(price_df)
                            price_stats = PriceService.calculate_stats(price_df)
                            if price_data:
                                logger.info(f"Loaded {len(price_data)} price data points for {ticker}")
                            else:
                                logger.warning(f"prepare_chart_data returned empty for {ticker}")
                except Exception as e:
                    logger.warning(f"Could not load price data for {ticker}: {e}")
                
                return {
                    "status": "success",
                    "ticker": ticker,
                    "analysis_date": analysis_date,
                    "decision": decision,
                    "reports": reports,
                    "price_data": price_data,
                    "price_stats": price_stats,
                    "deep_think_llm": deep_think_llm,
                    "quick_think_llm": quick_think_llm,
                }
                
            finally:
                # Clean up environment variables after request
                _restore_env(original_env)
            
        except Exception as e:
            logger.error(f"Analysis failed for {ticker}: {str(e)}", exc_info=True)
            
            # Check if it's a rate limit error
            error_message = str(e)
            error_type = "general"
            retry_after = None
            quota_limit = None
            quota_metric = None
            
            # Detect OpenAI/Gemini Rate Limit Errors
            if "Error code: 429" in error_message or "RateLimitError" in str(type(e).__name__):
                error_type = "rate_limit"
                
                # Extract quota details from error message
                import re
                
                # Extract limit (e.g., "limit: 20")
                limit_match = re.search(r'limit:\s*(\d+)', error_message)
                if limit_match:
                    quota_limit = int(limit_match.group(1))
                
                # Extract model name
                model_match = re.search(r'model:\s*([\w\-\.]+)', error_message)
                model_name = model_match.group(1) if model_match else "unknown"
                
                # Extract retry time (e.g., "retry in 37.312655565s" or "retryDelay": "37s")
                retry_match = re.search(r'retry in ([\d\.]+)s', error_message)
                if not retry_match:
                    retry_match = re.search(r'"retryDelay":\s*"(\d+)s"', error_message)
                
                if retry_match:
                    retry_after = int(float(retry_match.group(1)))
                
                # Extract quota metric name
                metric_match = re.search(r'quotaMetric["\']:\s*["\']([^"\']+)', error_message)
                if metric_match:
                    quota_metric = metric_match.group(1)
                
                # Create user-friendly message
                if quota_limit and model_name:
                    error_message = (
                        f"API Rate Limit Exceeded: You've reached the quota limit of {quota_limit} requests "
                        f"for model '{model_name}'. "
                    )
                    if retry_after:
                        minutes = retry_after // 60
                        seconds = retry_after % 60
                        if minutes > 0:
                            error_message += f"Please retry in {minutes} minute(s) and {seconds} second(s). "
                        else:
                            error_message += f"Please retry in {seconds} second(s). "
                    error_message += (
                        "Consider upgrading to a paid plan for higher limits, or reduce the number of "
                        "analysts/research depth to minimize API calls."
                    )
                else:
                    error_message = (
                        "API Rate Limit Exceeded: You've exceeded your quota. "
                        "Please wait before retrying, or consider upgrading to a paid plan."
                    )
            
            return {
                "status": "error",
                "ticker": ticker,
                "analysis_date": analysis_date,
                "error": error_message,
                "error_type": error_type,
                "retry_after": retry_after,
                "quota_limit": quota_limit,
            }
    
    def get_available_analysts(self) -> List[str]:
        """Get list of available analyst types"""
        return ["market", "social", "news", "fundamentals"]
    
    def get_available_llms(self) -> List[str]:
        """Get list of available OpenAI LLM models"""
        return [
            # OpenAI
            "gpt-6.2-astra",
            "gpt-6.2-sol",
            "gpt-6.1-terra",
            "gpt-6-luna",
            # Anthropic (Official model IDs)
            "claude-fable-5-2",
            "claude-opus-5-5",
            "claude-sonnet-5-5",
            "claude-haiku-5-5",
            # Google
            "gemini-4-carbon",
            "gemini-4-neon",
            "gemini-4-argon",
            "gemini-4-hydrogen",
            # Grok
            "grok-4.7",
            "grok-4.6",
            "grok-4.5",
            "grok-4.3",
            # DeepSeek
            "deepseek-v4-pro",
            "deepseek-flash",
            # Tauric
            "tauric",
            # Qwen
            "qwen3.8-max",
            "qwen3.8-flash",
            "qwen3.7-plus",
        ]
    
    def get_default_config(self) -> Dict[str, Any]:
        """Get default configuration"""
        return {
            "research_depth": 1,
            "deep_think_llm": "claude-sonnet-5-5",
            "quick_think_llm": "claude-haiku-5-5",
            "max_debate_rounds": 1,
            "max_risk_discuss_rounds": 1,
        }


# Global service instance
trading_service = TradingService()
