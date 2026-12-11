/**
 * Building blocks of the flow-style report: agent cards, ruling cards and the
 * arrows that hand work from one stage to the next.
 */
"use client";

import { Scale } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { ReportDigest } from "@/lib/report-summary";
import { AGENT_COLOR, tint, type AgentKey } from "./agent-colors";

export interface FlowEntry extends ReportDigest {
  key: AgentKey;
  /** Card title, e.g. "Bull Researcher". */
  label: string;
  /** Short coloured tag, e.g. "BULL". */
  tag: string;
  /** Full markdown shown in the drawer. */
  content: string;
}

type OpenEntry = (entry: FlowEntry) => void;

function Tag({ entry }: { entry: FlowEntry }) {
  const colour = AGENT_COLOR[entry.key];
  return (
    <span
      className="w-fit rounded-full border px-2.5 py-0.5 text-xs font-bold"
      style={{ color: colour, backgroundColor: tint(colour, 12), borderColor: tint(colour, 35) }}
    >
      {entry.tag}
    </span>
  );
}

function Dot({ colour }: { colour: string }) {
  return <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: colour }} />;
}

/** Report section headings, so the structure is visible without opening the report. */
function Outline({ items, className }: { items: string[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((item) => (
        <span key={item} className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
          {item}
        </span>
      ))}
    </div>
  );
}

function Bullets({ points, colour, limit, clamp }: { points: string[]; colour: string; limit: number; clamp?: boolean }) {
  return (
    <ul className="space-y-1.5">
      {points.slice(0, limit).map((point) => (
        <li key={point} className="flex gap-2 text-xs leading-relaxed">
          <Dot colour={colour} />
          <span className={cn(clamp && "line-clamp-3")}>{point}</span>
        </li>
      ))}
    </ul>
  );
}

/** Downward arrow between two stages, with a short note of what is handed over. */
export function FlowArrow({ label, compact = false }: { label?: string; compact?: boolean }) {
  return (
    <div aria-hidden className={cn("flex flex-col items-center text-muted-foreground", compact ? "py-1" : "py-3")}>
      <span className={cn("w-px bg-border", compact ? "h-3" : "h-6")} />
      {label && (
        <span className="rounded-full border border-border bg-card px-3 py-1 text-center text-xs font-medium">
          {label}
        </span>
      )}
      <span className={cn("w-px bg-border", compact ? "h-3" : "h-6")} />
      <svg width="14" height="9" viewBox="0 0 14 9" className="-mt-px fill-current">
        <path d="M0 0h14L7 9z" />
      </svg>
    </div>
  );
}

/** Compact card for one of the four analysts. */
export function AnalystCard({ entry, onOpen }: { entry: FlowEntry; onOpen: OpenEntry }) {
  const colour = AGENT_COLOR[entry.key];
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition hover:-translate-y-0.5 hover:border-foreground/30"
    >
      <div className="h-1.5" style={{ backgroundColor: colour }} />
      <div className="p-4">
        <Tag entry={entry} />
        <p className="mt-2 text-sm font-semibold">{entry.label}</p>
        <p className="mt-1 line-clamp-4 text-xs leading-relaxed text-muted-foreground">{entry.lead}</p>
        <div className="mt-3">
          <Bullets points={entry.points} colour={colour} limit={3} clamp />
        </div>
        <Outline items={entry.outline.slice(0, 4)} className="mt-3" />
      </div>
    </button>
  );
}

/** Full card for a debater or the trader. */
export function AgentCard({ entry, onOpen }: { entry: FlowEntry; onOpen: OpenEntry }) {
  const { t } = useLanguage();
  const colour = AGENT_COLOR[entry.key];
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="h-1.5" style={{ backgroundColor: colour }} />
      <div className="flex flex-1 flex-col p-5">
        <Tag entry={entry} />
        <h3 className="mt-2 font-semibold">{entry.label}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{entry.lead}</p>
        {entry.points.length > 0 && (
          <>
            <p className="mt-4 text-[11px] font-medium tracking-wide text-muted-foreground">
              {t.results.flow.coreArguments}
            </p>
            <div className="mt-1.5">
              <Bullets points={entry.points} colour={colour} limit={5} />
            </div>
          </>
        )}
        <div className="flex-1" />
        <Outline items={entry.outline} className="mt-4" />
        <div className="mt-4 flex items-center justify-end border-t border-border pt-3 text-xs text-muted-foreground">
          <button type="button" onClick={() => onOpen(entry)} className="font-medium hover:text-foreground">
            {t.results.flow.readFull}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Ruling by the Research Manager or the Risk Manager. */
export function RulingCard({ entry, onOpen }: { entry: FlowEntry; onOpen: OpenEntry }) {
  const { t } = useLanguage();
  const colour = AGENT_COLOR[entry.key];
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className="mx-auto block w-full max-w-2xl rounded-2xl border-2 p-5 text-left transition hover:-translate-y-0.5"
      style={{ borderColor: tint(colour, 45), backgroundColor: tint(colour, 6) }}
    >
      <p className="flex items-center gap-1.5 text-xs font-bold" style={{ color: colour }}>
        <Scale className="w-3.5 h-3.5" />
        {t.results.flow.judgeBadge}
      </p>
      <p className="mt-1 font-semibold">{entry.label}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{entry.lead}</p>
      <div className="mt-3">
        <Bullets points={entry.points} colour={colour} limit={3} />
      </div>
      <Outline items={entry.outline} className="mt-3" />
      <p className="mt-3 text-xs font-medium text-muted-foreground">{t.results.flow.readFullVerdict}</p>
    </button>
  );
}
