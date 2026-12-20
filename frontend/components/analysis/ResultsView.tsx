"use client";

import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/LanguageContext";
import { PriceChart } from "@/components/analysis/PriceChart";
import { ReportDrawer } from "@/components/analysis/ReportDrawer";
import { AGENT_COLOR, tint, type AgentKey } from "@/components/analysis/flow/agent-colors";
import {
  AgentCard,
  AnalystCard,
  FlowArrow,
  RulingCard,
  type FlowEntry,
} from "@/components/analysis/flow/FlowParts";
import { Button } from "@/components/ui/button";
import { lookupStockName, type MarketType } from "@/lib/stock-search";
import type { AnalysisResponse, LiveMarketType } from "@/lib/types";
import { CompanyLogo } from "@/components/shared/CompanyLogo";
import { PdfPreviewModal } from "@/components/analysis/PdfPreviewModal";
import { usePdfPreview } from "@/hooks/usePdfPreview";
import { ChevronLeft, FileText, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { digestReport, summarize } from "@/lib/report-summary";
import {
  extractDecisionFromResult,
  extractLastDebateRound,
  getModelDisplayName,
  type DecisionSignal,
} from "@/lib/report-utils";
import { useAmbientTone } from "@/contexts/AmbientToneContext";

/** Read a dot-separated path out of the reports object. */
const getNestedValue = (obj: unknown, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>(
      (current, key) =>
        current && typeof current === "object"
          ? (current as Record<string, unknown>)[key]
          : undefined,
      obj,
    );

/** Non-empty string, or null. Reports occasionally arrive as blank strings. */
const asContent = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

/** Banner colours for the final call. Buy/sell/hold keep green/red/amber. */
const SIGNAL_THEME: Record<DecisionSignal, { panel: string; text: string }> = {
  buy: { panel: "border-emerald-500/30 bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
  sell: { panel: "border-red-500/30 bg-red-500/10", text: "text-red-600 dark:text-red-400" },
  hold: { panel: "border-amber-500/30 bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  unknown: { panel: "border-border bg-muted/40", text: "text-muted-foreground" },
};

const BANNER_SUMMARY_LENGTH = 120;

/** Column count by number of cards, so a missing agent doesn't leave a gap. */
const MD_COLUMNS: Record<number, string> = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3" };

interface Stage {
  key: string;
  /** Hand-off note shown on the arrow leading into this stage. */
  arrowIn?: string;
  node: ReactNode;
}

interface OpenReport {
  title: string;
  content: string;
}

interface ResultsViewProps {
  analysisResult: AnalysisResponse;
  marketType: "us" | "twse" | "tpex";
  /** Optional banner rendered above the header (e.g. demo notice). */
  banner?: React.ReactNode;
}

export function ResultsView({ analysisResult, marketType, banner }: ResultsViewProps) {
  const router = useRouter();
  const pdf = usePdfPreview(analysisResult);
  const { t, locale } = useLanguage();
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [openReport, setOpenReport] = useState<OpenReport | null>(null);

  // Resolve the full company name for the analyzed ticker (localized).
  useEffect(() => {
    const ticker = analysisResult.ticker;
    const market = (analysisResult.market_type ?? marketType) as MarketType;
    let cancelled = false;
    lookupStockName(ticker, market, locale)
      .then((name) => {
        if (!cancelled) setCompanyName(name);
      })
      .catch(() => {
        if (!cancelled) setCompanyName(null);
      });
    return () => {
      cancelled = true;
    };
  }, [analysisResult.ticker, analysisResult.market_type, marketType, locale]);

  const reports = analysisResult.reports;
  const decision = useMemo(() => extractDecisionFromResult(analysisResult), [analysisResult]);
  const theme = SIGNAL_THEME[decision.signal];

  // Tint the whole-page ambient background to match this report's verdict,
  // and reset it on unmount so other pages keep the default (neutral) wash.
  const { setTone } = useAmbientTone();
  useEffect(() => {
    setTone(decision.signal === "unknown" ? "neutral" : decision.signal);
    return () => setTone("neutral");
  }, [decision.signal, setTone]);

  const finalDecision = asContent(reports?.final_trade_decision);
  const finalSummary = finalDecision ? summarize(finalDecision, BANNER_SUMMARY_LENGTH) : "";

  // One entry per agent that actually produced a report, grouped by pipeline stage.
  const entries = useMemo(() => {
    const labels = t.results.analysts;
    const tags = t.results.flow.tags;
    const entry = (
      key: AgentKey,
      label: string,
      path: string,
      isHistory = false,
    ): FlowEntry | null => {
      const raw = asContent(getNestedValue(reports, path));
      if (!raw) return null;
      // Debate histories accumulate every round; only the last one is worth showing.
      const content = isHistory ? extractLastDebateRound(raw) : raw;
      return { key, label, tag: tags[key], content, ...digestReport(content) };
    };
    const present = (list: (FlowEntry | null)[]) => list.filter((e): e is FlowEntry => e !== null);

    return {
      analysts: present([
        entry("market", labels.market, "market_report"),
        entry("social", labels.social, "sentiment_report"),
        entry("news", labels.news, "news_report"),
        entry("fundamentals", labels.fundamentals, "fundamentals_report"),
      ]),
      summary: entry("summarizer", labels.summarizer, "analyst_summary"),
      debate: present([
        entry("bull", labels.bull, "investment_debate_state.bull_history", true),
        entry("bear", labels.bear, "investment_debate_state.bear_history", true),
      ]),
      researchManager: entry("research_manager", labels.research_manager, "investment_debate_state.judge_decision"),
      trader: entry("trader", labels.trader, "trader_investment_plan"),
      risk: present([
        entry("risky", labels.risky, "risk_debate_state.risky_history", true),
        entry("neutral", labels.neutral, "risk_debate_state.neutral_history", true),
        entry("safe", labels.safe, "risk_debate_state.safe_history", true),
      ]),
      riskManager: entry("risk_manager", labels.risk_manager, "risk_debate_state.judge_decision"),
    };
  }, [reports, t]);

  const handleOpen = useCallback((e: FlowEntry) => setOpenReport({ title: e.label, content: e.content }), []);
  const closeReport = useCallback(() => setOpenReport(null), []);

  const flow = t.results.flow;
  const stages: Stage[] = [];

  if (entries.analysts.length > 0) {
    stages.push({
      key: "analysts",
      node: (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">{flow.stageAnalysts}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {entries.analysts.map((e) => (
              <AnalystCard key={e.key} entry={e} onOpen={handleOpen} />
            ))}
          </div>
        </section>
      ),
    });
  }

  // 有分析師報告就保留總結分析師卡片；舊報告可能沒有保存摘要內容。
  if (entries.analysts.length > 0) {
    const summary = entries.summary;
    const colour = AGENT_COLOR.summarizer;
    stages.push({
      key: "summary",
      arrowIn: flow.arrowToSummary,
      node: (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">{flow.stageSummary}</h2>
          <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-border bg-card">
            <div className="h-1.5" style={{ backgroundColor: colour }} />
            <div className="p-5">
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{ color: colour, backgroundColor: tint(colour, 12) }}
              >
                {flow.tags.summarizer}
              </span>
              <h3 className="mt-2 font-semibold">{t.results.analysts.summarizer}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {t.results.analysts.summarizerDesc}
              </p>
              {summary ? (
                <button
                  type="button"
                  onClick={() => handleOpen(summary)}
                  className="mt-3 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  {flow.readFull}
                </button>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  {flow.summaryUnavailable}
                </p>
              )}
            </div>
          </div>
        </section>
      ),
    });
  }

  if (entries.debate.length > 0 || entries.researchManager) {
    stages.push({
      key: "debate",
      arrowIn: entries.summary ? flow.arrowSummaryToDebate : flow.arrowToDebate,
      node: (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">{flow.stageDebate}</h2>
          {entries.debate.length > 0 && (
            <div className={cn("relative grid gap-4", MD_COLUMNS[entries.debate.length])}>
              {entries.debate.map((e) => (
                <AgentCard key={e.key} entry={e} onOpen={handleOpen} />
              ))}
              {entries.debate.length === 2 && (
                <span className="absolute left-1/2 top-1/2 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-xs font-black md:flex">
                  VS
                </span>
              )}
            </div>
          )}
          {entries.researchManager && (
            <>
              {entries.debate.length > 0 && <FlowArrow compact label={flow.arrowToJudge} />}
              <RulingCard entry={entries.researchManager} onOpen={handleOpen} />
            </>
          )}
        </section>
      ),
    });
  }

  if (entries.trader) {
    stages.push({
      key: "trader",
      arrowIn: flow.arrowToTrader,
      node: (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">{flow.stageTrader}</h2>
          <div className="mx-auto max-w-2xl">
            <AgentCard entry={entries.trader} onOpen={handleOpen} />
          </div>
        </section>
      ),
    });
  }

  if (entries.risk.length > 0 || entries.riskManager) {
    stages.push({
      key: "risk",
      arrowIn: flow.arrowToRisk,
      node: (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">{flow.stageRisk}</h2>
          {entries.risk.length > 0 && (
            <div className={cn("grid gap-4", MD_COLUMNS[entries.risk.length])}>
              {entries.risk.map((e) => (
                <AgentCard key={e.key} entry={e} onOpen={handleOpen} />
              ))}
            </div>
          )}
          {entries.riskManager && (
            <>
              {entries.risk.length > 0 && <FlowArrow compact label={flow.arrowToRiskJudge} />}
              <RulingCard entry={entries.riskManager} onOpen={handleOpen} />
            </>
          )}
        </section>
      ),
    });
  }

  const marketLabels: Record<string, string> = {
    us: t.form.usMarket,
    twse: t.form.twseMarket,
    tpex: t.form.tpexMarket,
  };
  const marketLabel =
    marketLabels[(analysisResult.market_type ?? marketType ?? "us") as string] ?? null;

  const models = [
    getModelDisplayName(analysisResult.deep_think_llm),
    getModelDisplayName(analysisResult.quick_think_llm),
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-screen ">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto max-w-6xl space-y-8 md:space-y-12">
          {banner}

          {/* Header */}
          <header className="flex flex-col gap-4 animate-fade-in md:flex-row md:items-end md:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <CompanyLogo ticker={analysisResult.ticker} />
              <div className="min-w-0">
              <h1 className="text-3xl font-bold sm:text-4xl">{companyName ?? analysisResult.ticker}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span className="font-mono font-medium text-foreground/70">{analysisResult.ticker}</span>
                <span>·</span>
                <span>
                  {t.results.analysisDate}：{analysisResult.analysis_date}
                </span>
                {marketLabel && (
                  <>
                    <span>·</span>
                    <span>{marketLabel}</span>
                  </>
                )}
                {models.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="truncate">{models.join(" + ")}</span>
                  </>
                )}
              </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => router.push("/history")} className="gap-2 hover-lift">
                <ChevronLeft className="h-4 w-4" />
                {t.results.backToReports}
              </Button>
              <Button variant="outline" onClick={() => router.push("/analysis")} className="gap-2 hover-lift">
                <Play className="h-4 w-4" />
                {t.results.startAnalysis}
              </Button>
              <Button
                variant="outline"
                onClick={pdf.open}
                disabled={!pdf.canGenerate || pdf.generating}
                className="gap-2 hover-lift"
              >
                <FileText className="h-4 w-4" />
                {t.results.pdfPreview}
              </Button>
            </div>
          </header>

          {/* Final call */}
          <section className={cn("flex flex-wrap items-center gap-6 rounded-3xl border p-6", theme.panel)}>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{flow.finalCall}</p>
              <p className={cn("text-5xl font-black", theme.text)}>
                {decision.action || t.results.verdict.undecided}
              </p>
              {finalSummary && (
                <p className="mt-2 max-w-2xl text-sm text-foreground/80">{finalSummary}</p>
              )}
            </div>
            {finalDecision && (
              <button
                type="button"
                onClick={() => setOpenReport({ title: flow.finalCall, content: finalDecision })}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                {flow.viewFinal}
              </button>
            )}
          </section>

          {/* Price chart — shown once, instead of repeated per analyst */}
          {analysisResult.price_data && analysisResult.price_stats && (
            <PriceChart
              priceData={analysisResult.price_data}
              priceStats={analysisResult.price_stats}
              ticker={analysisResult.ticker}
              marketType={(analysisResult.market_type ?? marketType) as LiveMarketType | undefined}
            />
          )}

          {/* The pipeline, stage by stage, joined by hand-off arrows */}
          {stages.length > 0 ? (
            <div className="flex flex-col">
              {stages.map((stage, index) => (
                <Fragment key={stage.key}>
                  {index > 0 && <FlowArrow label={stage.arrowIn} />}
                  {stage.node}
                </Fragment>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card py-12 text-center">
              <p className="text-muted-foreground ">{t.results.noReportGenerated}</p>
              <p className="mt-2 text-sm text-muted-foreground ">{t.results.notSelectedOrNoReport}</p>
            </div>
          )}
        </div>
      </div>

      {openReport && (
        <ReportDrawer title={openReport.title} content={openReport.content} onClose={closeReport} />
      )}
      <PdfPreviewModal {...pdf.modal} />
    </div>
  );
}
