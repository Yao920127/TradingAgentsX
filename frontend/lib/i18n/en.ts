/**
 * English translations for TradingAgentsX
 */
export const en = {
  // Common
  common: {
    loading: "Loading...",
    error: "Error",
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    download: "Download",
    delete: "Delete",
    back: "Back",
    next: "Next",
    submit: "Submit",
    close: "Close",
  },

  // Theme
  theme: {
    toggle: "Toggle theme",
    light: "Light",
    dark: "Dark",
    system: "System",
  },

  // Auth / Login
  auth: {
    login: "Login",
    logout: "Logout",
    loggingOut: "Logging out...",
    cloudSyncEnabled: "Cloud sync enabled",
    usingLocalStorage: "Using local storage",
    loginToSync: "Login with Google to sync API settings and history reports",
    loginSync: "Login to sync",
  },

  // API Settings Dialog
  settings: {
    title: "API Settings",
    apiConfiguration: "API Configuration",
    description:
      "Configure your API keys. They are stored encrypted in your browser.",
    encryptionEnabled: "🔒 AES-256-GCM encryption enabled",
    onlyFillNeeded:
      "💡 Only fill in the API keys for the model providers you want to use. For example, if using Claude, only fill in the Claude API key.",

    // Sections
    stockMarketApis: "Stock Market Data APIs (fill based on market)",
    llmProviders: "LLM Model Providers (fill based on selected model)",
    customEndpoint: "Custom Endpoint (Advanced)",

    // Form labels
    finmindToken: "FinMind API Token (Taiwan Stocks)",
    finmindPlaceholder: "Enter FinMind Token",
    finmindDesc: "For Taiwan stock data (register at finmindtrade.com)",
    alphaVantageKey: "Alpha Vantage API Key (US Stocks)",
    alphaVantagePlaceholder: "Enter Alpha Vantage API Key",
    alphaVantageDesc:
      "For US stock fundamental data (recommended for US stocks)",

    // API key sources
    getKeyAt: "Get your key: ",
    keyPlaceholder: "Enter API Key",

    // News & social data APIs
    dataSourceApis: "News & Social Data APIs (all optional)",
    dataSourceApisHint:
      "Sources without a key are skipped. Free sources always run first (GDELT news, Hacker News, PTT, Reddit rankings, and the free plans of Finnhub, Marketaux and NewsAPI); paid sources (Apify, LunarCrush, Jina search) are used only when free sources find nothing.",
    finnhubKey: "Finnhub API Key (News)",
    finnhubDesc: "News for US and North American listed companies; the free plan is enough",
    marketauxKey: "Marketaux API Token (News)",
    marketauxDesc: "Global financial news with a sentiment score per article; free plan allows 100 requests/day",
    newsapiKey: "NewsAPI.org API Key (News)",
    newsapiDesc: "Searches global media coverage by company name. Note: the free plan is for development only and articles are delayed 24 hours",
    jinaKey: "Jina AI API Key (Article Text / Social Search)",
    jinaDesc: "Fetches full article text for the AI (works without a key, but slower); with a key it can also search Reddit and X posts",
    apifyKey: "Apify API Token (StockTwits & X Posts)",
    apifyDesc: "Scrapes StockTwits bullish/bearish posts and X (Twitter) posts. Pay per use; X requires a paid Apify plan for API access",
    lunarcrushKey: "LunarCrush API Key (Social Metrics)",
    lunarcrushDesc: "Social sentiment and discussion volume across X, Reddit, YouTube and TikTok. Social endpoints need a paid plan",
    hfTokenKey: "Hugging Face Token (Local Embedding Model)",
    hfTokenDesc: "Used when downloading the local embedding model; raises Hugging Face rate limits and download speed. A read-only token is enough",
    openaiDesc:
      "For OpenAI models and OpenAI embeddings",
    anthropicDesc: "For Claude models",
    googleDesc: "For Gemini models",
    grokDesc: "For Grok models",
    deepseekDesc: "For DeepSeek models",
    qwenDesc: "For Qwen models",
    tauricDesc: "For Trading-R1 (Tauric) model",
    customBaseUrl: "Custom Base URL",
    customBaseUrlDesc:
      "If set, this will override the default endpoint for all models",
    customApiKey: "Custom Endpoint API Key",
    customApiKeyPlaceholder: "Enter custom endpoint API Key",
    customApiKeyDesc: "API Key for use with custom Base URL",

    // Buttons and messages
    saveSettings: "Save Settings",
    clearSettings: "Clear Settings",
    processing: "Processing...",
    settingsSaved: "✓ Settings saved successfully",
    verifyingKeys: "Verifying keys...",
    keyInvalid: "Invalid {provider} API key — please check and re-enter it",
    keyUnreachable: "Could not reach {provider} to verify this key (it has been saved)",
    keyUnverifiedUnsupported: "{provider}'s endpoint doesn't support automatic verification — saved but untested",
    keyUnverified: "Could not confirm this {provider} key is valid — saved but untested",
  },

  // Navigation
  nav: {
    home: "Home",
    analysis: "Analysis",
    history: "History",
    settings: "Settings",
    tagline: "Multi-Agent LLM Trading Framework",
    languageLockedOnReport:
      "Language switching is disabled while viewing a report — the generated report text stays in the language it was created in. Go back to the analysis list to switch languages.",
  },

  // Home page
  home: {
    title: "TradingAgentsX",
    subtitle: "Multi-Agent LLM Trading Analysis Platform",
    description:
      "Powered by multi-agent AI collaboration for comprehensive investment analysis and insights",
    startAnalysis: "Start Analysis",
    viewHistory: "View History",

    // Core features section
    coreFeatures: "Core Features",
    coreFeaturesDesc:
      "Intelligent stock trading analysis platform based on LangGraph, combining multiple AI agents for collaborative decision-making",

    // Feature cards
    features: {
      multiAgent: "Multi-Agent Collaboration",
      multiAgentDesc:
        "13 specialized AI agent teams working together, simulating real trading firm operations",
      multiModel: "Multi-Model Support",
      multiModelDesc:
        "Support for OpenAI, Claude, Gemini, Grok, DeepSeek, Qwen and more LLMs",
      customEndpoint: "Custom Endpoint Configuration",
      customEndpointDesc:
        "Full support for custom API endpoints, connect to any OpenAI-compatible service",
      fullAnalysis: "Comprehensive Market Analysis",
      fullAnalysisDesc:
        "Integrated technical, fundamental, sentiment, and news analysis across four dimensions, with full article and post text extracted by Jina AI",
      structuredDecision: "Structured Decision Process",
      structuredDecisionDesc:
        "Bull/Bear debate mechanism reduces bias for more rational decisions",
      longTermMemory: "Long-Term Memory System",
      longTermMemoryDesc:
        "ChromaDB vector database stores historical decisions for continuous learning",
      modernUI: "Modern Web Interface",
      modernUIDesc: "Responsive UI based on Next.js 16, supports dark mode",
      oneClickDeploy: "One-Click Deploy",
      oneClickDeployDesc:
        "Docker Compose deployment support, quickly launch complete service",
      reportDownload: "Report Download",
      reportDownloadDesc:
        "Export full analysis reports to PDF for easy saving and sharing",
    },

    // 12 Professional Agents Section
    professionalAgents: "13 Professional Agent Teams",
    professionalAgentsDesc:
      "Each agent has specialized responsibilities, collaborating to produce high-quality trading decisions",
    analystsTeamTitle: "Analysts Team (5)",
    researchTeamTitle: "Research Team (3)",
    tradingTeamTitle: "Trading Team (1)",
    riskTeamTitle: "Risk Management Team (4)",

    // Workflow section
    workflowTitle: "Analyst Collaboration Flow",
    workflowDescription:
      "How the four analyst agents collect information from different data sources and produce comprehensive analysis reports",

    // Process steps
    processSteps: {
      dataCollection: {
        title: "Data Collection Phase",
        description:
          "Prices and financials from yfinance and FinMind, news from Finnhub, Marketaux, NewsAPI and GDELT, social posts from StockTwits, Reddit, PTT and more, with full text read by Jina AI",
      },
      analysts: {
        title: "Analysis by Analysts Team",
        description:
          "Market, Sentiment, News, and Fundamentals analysts each produce a professional report, then the Report Summarizer condenses them into one summary",
      },
      researchers: {
        title: "Research Team Debate",
        description:
          "Bullish and Bearish researchers conduct structured debate, Research Manager synthesizes both views",
      },
      trader: {
        title: "Trader Integration",
        description:
          "Reviews all analyst and research reports and drafts a specific trade proposal (not yet the final decision)",
      },
      risk: {
        title: "Risk Management Assessment",
        description:
          "Aggressive, Conservative, and Neutral risk analysts evaluate the Trader's proposal, then the Risk Manager makes the final Buy / Hold / Sell decision",
      },
      finalDecision: {
        title: "Final Decision Output",
        description:
          "Outputs the Risk Manager's final decision as a complete investment recommendation with trading direction, position size, and risk controls",
      },
    },

    // LLM Support Section
    llmSupport: "Multi-Model Support",
    llmSupportDesc:
      "Support for multiple industry-leading LLM providers, each model can be configured with independent API Key and Base URL",
    llmFeatures:
      "Full custom endpoint support | Three-tier independent config (Quick Think/Deep Think/Embedding) | BYOK mode",

    // Technical Highlights
    techHighlights: "Technical Highlights",
    dynamicResearch: "Dynamic Research Depth",
    dynamicResearchFeatures: [
      "Shallow: 1 round quick analysis",
      "Medium: 2 rounds balanced analysis",
      "Deep: 3+ rounds comprehensive analysis",
    ],
    memorySystem: "Long-Term Memory System",
    memorySystemFeatures: [
      "ChromaDB vector database",
      "Historical decision persistence",
      "Continuous learning and improvement",
    ],
    realTimeData: "Multi-Source Data Integration",
    realTimeDataFeatures: [
      "yfinance, FinMind: US and Taiwan prices and financials",
      "Finnhub, Marketaux, NewsAPI, GDELT: multi-source news, including stocks outside the US",
      "StockTwits, X, LunarCrush, Reddit, Hacker News, PTT: social sentiment",
      "Jina AI: reads full news and post text, not just headlines",
    ],
    fullApiSupport: "Full API Support",
    fullApiSupportFeatures: [
      "RESTful API architecture",
      "Async task processing",
      "Swagger interactive docs",
    ],

    // Architecture map section
    architectureMapTitle: "Interactive Architecture Map",
    architectureMapDesc:
      "Explore how TradingAgentsX fits together: every part, file and API route with a plain-language description, plus guided flows that follow a real analysis request.",
    architectureMapButton: "Open the architecture map",

    // CTA Section
    readyToStart: "Ready to Start Smart Trading Analysis?",
    ctaDescription:
      "Experience 13 professional AI agents working together to provide comprehensive stock analysis reports",
  },

  // Agents
  agents: {
    // Analysts
    market_analyst: "Market Analyst",
    market_analyst_role: "Technical Analysis",
    market_analyst_desc:
      "Technical indicators (RSI, MACD, Bollinger Bands), price trend analysis, support/resistance identification",

    social_analyst: "Social Media Analyst",
    social_analyst_role: "Sentiment Analysis",
    social_analyst_desc:
      "Combines StockTwits bullish/bearish ratios, Reddit discussion rankings, Hacker News and PTT threads to gauge market mood",

    news_analyst: "News Analyst",
    news_analyst_role: "News Analysis",
    news_analyst_desc:
      "Merges multiple news sources, removes duplicates and reads key articles in full to assess event impact",

    fundamentals_analyst: "Fundamentals Analyst",
    fundamentals_analyst_role: "Fundamental Analysis",
    fundamentals_analyst_desc:
      "Financial data analysis, valuation metrics, company fundamentals evaluation",

    report_summarizer: "Report Summarizer",
    report_summarizer_role: "Report Synthesis",
    report_summarizer_desc:
      "Condenses the four analyst reports into one structured summary, keeping every key figure verbatim, for the downstream debates",

    // Researchers
    bull_researcher: "Bull Researcher",
    bull_researcher_role: "Bullish Analysis",
    bull_researcher_desc:
      "Identifies upside potential, growth catalysts, and bullish scenarios",

    bear_researcher: "Bear Researcher",
    bear_researcher_role: "Bearish Analysis",
    bear_researcher_desc:
      "Identifies downside risks, warning signals, and bearish scenarios",

    // Managers
    research_manager: "Research Manager",
    research_manager_role: "Research Synthesis",
    research_manager_desc:
      "Synthesizes bull and bear arguments, produces balanced research conclusion",

    risk_manager: "Risk Manager",
    risk_manager_role: "Risk Decision",
    risk_manager_desc:
      "Final risk assessment and position sizing recommendation",

    // Risk Debaters
    aggressive_debator: "Aggressive Analyst",
    aggressive_debator_role: "High Risk/Reward",
    aggressive_debator_desc:
      "Advocates for higher risk positions with greater potential returns",

    conservative_debator: "Conservative Analyst",
    conservative_debator_role: "Capital Preservation",
    conservative_debator_desc:
      "Advocates for safer positions with capital protection focus",

    neutral_debator: "Neutral Analyst",
    neutral_debator_role: "Balanced View",
    neutral_debator_desc:
      "Provides balanced perspective between aggressive and conservative views",

    // Trader
    trader: "Trader",
    trader_role: "Trade Proposal",
    trader_desc:
      "Drafts a trade proposal with entry, exit, and position sizing for the risk team to review",
  },

  // Analysis progress
  progress: {
    title: "Agents at work",
    elapsed: "Elapsed",
    stepsDone: "{done} / {total} steps done",
    initializing: "Initializing agents and loading data...",
    finalizing: "All agents finished, preparing the report...",
    working: "is working",
    fetchingData: "Fetching: ",
    listSeparator: ", ",
    turn: "Turn {done} / {total}",
    research_debate: "Bull vs. Bear Debate",
    risk_debate: "Risk Debate",
    stepDesc: {
      market_analyst: "Analyzing price action and technical indicators",
      social_analyst: "Gauging social media and market sentiment",
      news_analyst: "Gathering and assessing relevant news",
      fundamentals_analyst: "Reviewing financials and valuation",
      report_summarizer: "Condensing analyst reports for the debate",
      research_debate: "Bull and bear researchers take turns arguing",
      research_manager: "Weighing both sides into an investment plan",
      trader: "Drafting the trade recommendation",
      risk_debate: "Aggressive, conservative and neutral analysts debate risk",
      risk_judge: "Making the final risk assessment and decision",
    },
    tools: {
      get_stock_data: "price data",
      get_indicators: "technical indicators",
      get_fundamentals: "fundamentals",
      get_balance_sheet: "balance sheet",
      get_cashflow: "cash flow statement",
      get_income_statement: "income statement",
      get_news: "company news",
      get_global_news: "macro news",
      get_insider_sentiment: "insider sentiment",
      get_insider_transactions: "insider transactions",
    },
  },

  // Flow Diagram
  flowDiagram: {
    // Layer titles
    layer1: "Layer 1: Data Sources",
    layer2: "Layer 2: Analyst Agents (4)",
    layer3: "Layer 3: Researcher Agents (2)",
    layer4: "Layer 4: Risk Debaters (3)",
    finalOutput: "Final Output: 12 Detailed Reports",

    // Data sources
    socialSentiment: "Social Sentiment",
    priceAndFinancials: "Prices & Financials",
    multiSourceNews: "Multi-Source News",
    fullTextExtraction: "Full Article & Post Text",

    // Arrow labels
    dataFetch: "Data Fetching & Cleaning",
    reportIntegration: "Report Integration",
    summaryHandoff: "Summary Sent to Debaters",
    summarizerDesc: "Condenses four reports into one summary",
    keepKeyData: "Keeps key figures and price levels verbatim",
    structuredSummary: "Each report summarized separately, then merged",
    saveTokens: "Cuts token usage for the debating agents",
    researchPrep: "Research Integration & Debate Prep",
    riskDebate: "Risk Assessment & Management",
    finalDecision: "Final Trading Decision",
    generateReport: "Generate Complete Investment Report",

    // Agent descriptions
    technicalAnalysis: "Technical Analysis",
    sentimentAnalysis: "Sentiment Analysis",
    newsAnalysis: "News Analysis",
    fundamentalsAnalysis: "Fundamentals Analysis",
    bullishResearch: "Bullish View Research",
    bearishResearch: "Bearish View Research",
    integrateViews: "Integrate Bull/Bear Views",
    highRiskReward: "High Risk/High Return",
    balancedRisk: "Balanced Risk/Return",
    lowRiskVol: "Low Risk/Low Volatility",
    integrateRisk: "Integrate Risk Debate Results",
    proposeTrade: "Draft Trade Proposal for Risk Review",
    handoffPlan: "Hand Off Investment Plan",

    // Tasks
    rsiIndicator: "RSI Indicator",
    macdMomentum: "MACD Momentum",
    priceTrend: "Price Trend",
    bullBearRatio: "Bullish/Bearish Ratio",
    fullTextReading: "Full-Text Reading",
    discussionHeat: "Discussion Heat",
    investorConfidence: "Investor Confidence",
    eventAssessment: "Event Assessment",
    financialAnalysis: "Financial Analysis",
    valuationMetrics: "Valuation Metrics",
    profitEvaluation: "Profit Evaluation",
    positiveFactors: "Positive Factors Analysis",
    growthOpportunities: "Growth Opportunities",
    buyReasons: "Buy Reasons Summary",
    negativeFactors: "Negative Factors Analysis",
    riskAssessment: "Risk Assessment",
    sellReasons: "Sell Reasons Summary",
    balanceArguments: "Balance Both Arguments",
    comprehensiveAdvice: "Comprehensive Investment Advice",
    preliminaryStrategy: "Preliminary Strategy",
    aggressiveStrategy: "Aggressive Investment Strategy",
    maximizeReturns: "Maximize Returns",
    calculatedRisk: "Take Calculated Risks",
    prudentStrategy: "Prudent Investment Strategy",
    riskBalance: "Risk Balance",
    rationalDecision: "Rational Decision",
    conservativeStrategy: "Conservative Investment Strategy",
    capitalProtection: "Capital Protection",
    riskReduction: "Risk Reduction",
    riskRating: "Risk Level Rating",
    stopLossSettings: "Stop Loss/Take Profit Settings",
    finalRiskControl: "Final Risk Control",

    // Outputs
    tradeSignal: "Trade Signal (BUY/SELL/HOLD)",
    targetPrice: "Target Price",
    tradeQuantity: "Trade Quantity",
    riskParams: "Risk Parameters",
    finalOutput_label: "Final Output:",
    completeReportSet: "Complete Analysis Report Set",
    comprehensiveSupport:
      "Integrating 13 professional agents for comprehensive investment decision support",

    // Report sections
    analystReports: "Analyst Reports (4)",
    researchReports: "Research Reports (3)",
    riskTrading: "Risk & Trading (5)",
    technicalReport: "Technical Analysis",
    sentimentReport: "Sentiment Analysis",
    newsReport: "News Analysis",
    fundamentalsReport: "Fundamentals Analysis",
    bullReport: "Bull Research Report",
    bearReport: "Bear Research Report",
    researchManagerReport: "Research Manager Integration",
    aggressiveEval: "Aggressive Strategy Evaluation",
    balancedEval: "Balanced Strategy Evaluation",
    conservativeEval: "Conservative Strategy Evaluation",
    riskManagerReport: "Risk Manager Integration",
    finalTradeDecision: "Final Trading Decision",

    // Manager titles
    researchManager: "Research Manager",
    riskManager: "Risk Manager",
    trader: "Trader",
  },

  // Analysis form
  form: {
    ticker: "Stock Ticker",
    tickerPlaceholder: "Enter stock symbol (e.g., AAPL, 2330)",
    analysisDate: "Analysis Date",
    analysts: "Analyst Team",
    selectAnalysts: "Select analysts to include",
    selectAll: "Select All",
    deselectAll: "Deselect All",
    startAnalysis: "Start Analysis",
    analyzing: "Analyzing...",

    // Analysis page
    analysisTitle: "Trading Analysis",
    analysisSubtitle:
      "Configure and execute comprehensive multi-agent trading analysis",
    analysisLoading: "Running analysis... This may take a few minutes.",

    advancedOptions: "Advanced Options",
    researchDepth: "Research Depth",
    riskDebateRounds: "Risk Debate Rounds",

    // Market types
    marketType: "Market Type",
    usMarket: "US Stocks",
    twseMarket: "TWSE",
    tpexMarket: "TPEX",
    selectMarket: "Select Market",
    selectMarketDesc: "Select the stock market to analyze",

    // LLM Configuration
    llmSettings: "LLM Settings",
    quickThinkModel: "Quick Think Model",
    deepThinkModel: "Deep Think Model",
    embeddingModel: "Embedding Model",
    customModel: "Custom Model",
    customModelName: "Custom Model Name",
    customDeepThinkModelName: "Custom Deep Think Model Name",
    executeAnalysis: "Execute Analysis",
    otherCustomModel: "Other (Custom Model)",
    quickResponseModel: "Quick response model",
    complexReasoningModel: "Complex reasoning model",
    localModelNoApiKey: "🆓 Local model - No API Key needed",
    needsOpenAiApiKey: "☁️ Requires OpenAI API Key",
    needsGeminiApiKey: "☁️ Requires Gemini API Key",

    // Depth levels
    depthShallow: "Shallow (1 round)",
    depthMedium: "Medium (2 rounds)",
    depthDeep: "Deep (3+ rounds)",

    // API Keys
    apiKeySection: "API Configuration",
    alphaVantageKey: "Alpha Vantage API Key",
    finmindKey: "FinMind API Key",

    // Ticker descriptions by market
    tickerDescUS: "Enter US stock symbol (e.g., NVDA, AAPL)",
    tickerDescTWSE: "Enter TWSE stock code (e.g., 2330, 2317)",
    tickerDescTPEX: "Enter TPEx stock code (e.g., 6488, 5765)",
    tickerNoMatches: "No matching companies found",
    selectDate: "Select analysis date",
    selectDepth: "Select research depth",

    // Depth options
    depthShallowLabel: "Shallow - Quick research",
    depthMediumLabel: "Medium - Moderate discussion",
    depthDeepLabel: "Deep - In-depth research",

    // Validation messages
    validation: {
      tickerRequired: "Stock ticker is required",
      dateFormat: "Date format must be YYYY-MM-DD",
      selectOneAnalyst: "Please select at least one analyst",
      selectQuickThink: "Please select a quick think model",
      selectDeepThink: "Please select a deep think model",
      selectEmbedding: "Please select an embedding model",
      invalidUrl: "Please enter a valid URL",
    },
  },

  // Analysis results
  results: {
    backToReports: "Back to Reports",
    startAnalysis: "Start Analysis",
    pdfPreview: "PDF Preview",
    pdfGenerating: "Generating PDF report…",
    pdfGeneratingHint: "This usually takes 10–30 seconds",
    pdfFailed: "Failed to generate PDF",
    pdfRetry: "Retry",
    pdfDownload: "Download PDF",
    title: "Analysis Results",
    detailedResults: "Detailed Analysis Results",
    analysisDate: "Analysis Date",
    ticker: "Ticker",
    date: "Date",
    summary: "Summary",
    recommendation: "Trading Recommendation",
    priceChart: "Price Chart",
    volumeChart: "Volume Chart",
    noData: "No data available",
    noResults: "No Analysis Results",
    runAnalysisFirst: "Please run analysis first",
    backToAnalysis: "Back to Analysis",
    backButton: "Back to Analysis",
    saveReport: "Save Report",
    saving: "Saving...",
    saved: "Saved",
    saveError: "Save failed, please try again",
    duplicateReport: "This report already exists (same ticker and date)",
    report: "Report",
    noReportGenerated: "No report generated for this analyst",
    notSelectedOrNoReport:
      "Analyst may not have been selected or did not produce a report",

    // Verdict banner
    verdict: {
      label: "Final Call",
      confidence: "Confidence",
      analystCount: "Analysts",
      analystCountUnit: "",
      periodChange: "Period Change",
      undecided: "N/A",
    },

    // On-page sections (single-page report layout)
    sections: {
      bullBearDebate: "Bull vs. Bear Debate",
      riskDebate: "Risk Debate",
      fullReport: "Full Report",
      enlarge: "Enlarge",
      empty: "Not generated",
    },

    // Flow-style report layout: stage headings, hand-off arrows, card actions
    flow: {
      stageAnalysts: "① Evidence · Four Analysts",
      stageSummary: "Consolidation · Report Summarizer",
      stageDebate: "② Bull vs. Bear",
      stageTrader: "③ Trader Proposal",
      stageRisk: "④ Risk Panel",
      arrowToSummary: "Four reports go to the Report Summarizer",
      summaryUnavailable: "No summary was saved with this historical report.",
      arrowToDebate: "Four reports go to the research team for debate",
      arrowSummaryToDebate: "Summary goes to the debate agents",
      arrowToJudge: "Both sides have spoken; the Research Manager rules",
      arrowToTrader: "Investment plan goes to the Trader",
      arrowToRisk: "Trade proposal goes to the risk team for review",
      arrowToRiskJudge: "All three stances heard; the Risk Manager rules",
      finalCall: "Final Call",
      viewFinal: "Read full decision",
      judgeBadge: "⚖ Ruling",
      coreArguments: "Key arguments",
      readFull: "Read full argument →",
      readFullVerdict: "Read full ruling →",
      close: "Close",
      tags: {
        market: "Technical",
        social: "Social",
        news: "News",
        fundamentals: "Fundamentals",
        summarizer: "Summary",
        bull: "BULL",
        bear: "BEAR",
        research_manager: "Research Mgr",
        trader: "TRADER",
        risky: "Aggressive",
        neutral: "Neutral",
        safe: "Conservative",
        risk_manager: "Risk Mgr",
      },
    },

    // Short role labels used on the debate cards
    roles: {
      bull: "Bull Researcher",
      bear: "Bear Researcher",
      aggressive: "Aggressive",
      conservative: "Conservative",
      neutral: "Neutral",
    },

    // Full-report section labels
    reportSections: {
      trader: "Trader Proposal",
      riskDecision: "Risk Decision",
      investmentPlan: "Investment Plan",
      technical: "Technical",
      fundamental: "Fundamentals",
      news: "News",
      social: "Social Sentiment",
    },

    // Analyst tabs
    analysts: {
      market: "Market Analyst",
      marketDesc: "Technical analysis and market trends",
      social: "Social Media Analyst",
      socialDesc: "Social sentiment and market atmosphere",
      summarizer: "Report Summarizer",
      summarizerDesc: "Condenses the four analyst reports into a short summary, keeping key figures verbatim, then hands it to the debate agents to cut token use",
      news: "News Analyst",
      newsDesc: "News events and impact analysis",
      fundamentals: "Fundamentals Analyst",
      fundamentalsDesc: "Financial data and fundamentals analysis",
      bull: "Bull Researcher",
      bullDesc: "Bullish views and investment arguments",
      bear: "Bear Researcher",
      bearDesc: "Bearish views and risk warnings",
      research_manager: "Research Manager",
      research_managerDesc: "Research team synthesis",
      trader: "Trader",
      traderDesc: "Trade execution plan and strategy",
      risky: "Aggressive Analyst",
      riskyDesc: "High risk/high return strategy",
      safe: "Conservative Analyst",
      safeDesc: "Prudent conservative strategy",
      neutral: "Neutral Analyst",
      neutralDesc: "Balanced neutral strategy",
      risk_manager: "Risk Manager",
      risk_managerDesc: "Risk management decision",
    },

    // Price chart section
    priceSection: {
      dataRange: "Data range",
      ranges: { "1M": "1M", "3M": "3M", "6M": "6M", YTD: "YTD", "1Y": "1Y" },
      title: "Price Trend",
      growth: "Growth Rate",
      duration: "Duration",
      days: "days",
      startPrice: "Start Price",
      endPrice: "End Price",
      lineChart: "Line Chart",
      candlestick: "Candlestick",
      history: "History",
      live: "Live",
      liveCandlestick: "1-min Candles",
      livePrice: "Price",
      change: "Change",
      previousClose: "Prev Close",
      newListingNotice: "New listing: only {days} trading day(s) since {date}. Daily bars are too few to chart, so {interval} intraday bars are shown",
      status: "Status",
      marketOpen: "Market open",
      preMarketOpen: "Pre-market trading",
      postMarketOpen: "After-hours trading",
      sessionPre: "Pre-market",
      sessionRegular: "Regular",
      sessionPost: "After hours",
      prePrice: "Pre-market price",
      postPrice: "After-hours price",
      regularClose: "Close",
      extendedVolumeNote: "Yahoo Finance does not provide per-minute volume for pre-market and after-hours trading, so volume shows as 0 in those sessions.",
      marketClosed: "Market closed · last session",
      updatedAt: "Updated",
      liveVolume: "Volume",
      liveVolumeInterval: "per {n} min",
      liveLoading: "Loading live price…",
      liveError: "Live price is unavailable right now. Retrying…",
      liveDelayNote: "Prices from Yahoo Finance may be delayed by up to 15 minutes.",
    },
  },

  // Tabs
  tabs: {
    analysts: "Analysts",
    researchers: "Researchers",
    risk: "Risk Debate",
    managers: "Managers",
    trader: "Trader",
    overview: "Overview",
  },

  // Download
  download: {
    fullReport: "Download Full Analysis Report PDF",
    generating: "Generating Report...",
    failed: "Download failed, please try again",
    noReports: "No analyst reports available for download",
  },

  // History
  history: {
    title: "Analysis History",
    noHistory: "No analysis history yet",
    ticker: "Ticker",
    date: "Date",
    actions: "Actions",
    view: "View",
    downloadPdf: "Download PDF",
    delete: "Delete",
    confirmDelete: "Are you sure you want to delete this record?",
    deleted: "Record deleted successfully",
    searchPlaceholder: "Search by ticker...",
    refresh: "Refresh",
    loading: "Loading...",
    noReportsFor: "No analysis reports for",
    afterAnalysisSave:
      "After running analysis, you can save reports from the results page",
    analysisDate: "Analysis Date",
    savedAt: "Saved",
    decision: "Decision",
    downloading: "Downloading",
    confirmDeleteTitle: "Confirm Delete",
    confirmDeleteDesc:
      "Are you sure you want to delete the analysis report for",
    on: "on",
    cannotUndo: "This action cannot be undone.",
    cancel: "Cancel",
    deleting: "Deleting...",
    confirmDeleteBtn: "Confirm Delete",
    syncing: "Syncing...",
  },

  // Errors
  errors: {
    required: "This field is required",
    invalidTicker: "Please enter a valid stock ticker",
    analysisError: "Analysis failed, please try again",
    networkError: "Network error, please check your connection",
    apiKeyMissing: "API key is not configured",
    selectOneAnalyst: "Please select at least one analyst",
    rateLimitExceeded: "Rate limit exceeded. Please wait and try again.",
  },

  // PDF Labels
  pdf: {
    coverTitle: "TradingAgentsX Analysis Report",
    coverSubtitle: "AI-Powered Multi-Perspective Investment Analysis",
    tocTitle: "Table of Contents",
    reportContent: "Report Content",
    priceChart: "Price Chart & Volume",
    priceStats: "Price Statistics",
    totalReturn: "Total Return",
    analysisPeriod: "Analysis Period",
    days: "days",
    startDate: "Start Date",
    endDate: "End Date",
    startPrice: "Start Price",
    endPrice: "End Price",
    item: "Item",
    value: "Value",
    chartFailed: "Chart generation failed",

    // Teams
    analystsTeam: "Analysts Team",
    researchTeam: "Research Team",
    tradingRiskTeam: "Trading & Risk Team",
    members: "members",
  },

  // Demo
  demo: {
    viewDemo: "View sample report",
    nav: "Demo",
    loading: "Loading demo…",
    loadFailed: "Failed to load the demo. Please try again later.",
    banner: "This is a sample NVDA analysis report. Browse the full content, then preview or download the PDF.",
    startOwn: "Start your own analysis",
  },
};

export type TranslationKeys = typeof en;
