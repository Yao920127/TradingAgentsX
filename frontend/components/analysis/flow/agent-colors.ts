/**
 * Identity colour for each of the 12 agents on the flow-style report.
 *
 * Red, green and yellow are deliberately absent: they are reserved for the
 * sell / buy / hold signal, so an agent colour can never be misread as a call.
 * Hex values (not Tailwind classes) so they can be mixed with `color-mix`.
 */
export type AgentKey =
  | "market"
  | "social"
  | "news"
  | "fundamentals"
  | "summarizer"
  | "bull"
  | "bear"
  | "research_manager"
  | "trader"
  | "risky"
  | "neutral"
  | "safe"
  | "risk_manager";

export const AGENT_COLOR: Record<AgentKey, string> = {
  market: "#0ea5e9", // sky
  social: "#ec4899", // pink
  news: "#14b8a6", // teal
  fundamentals: "#4f46e5", // indigo
  summarizer: "#115e59", // deep teal
  bull: "#2563eb", // blue
  bear: "#c026d3", // magenta
  research_manager: "#7e22ce", // purple
  trader: "#f97316", // orange
  risky: "#92400e", // brown
  neutral: "#64748b", // slate
  safe: "#06b6d4", // cyan
  // Follows the theme (near-black on light, near-white on dark) so the risk
  // manager never shares a hue family with the research manager.
  risk_manager: "var(--foreground)",
};

/** `colour` at `percent` opacity, usable as a background or border colour. */
export function tint(colour: string, percent: number): string {
  return `color-mix(in srgb, ${colour} ${percent}%, transparent)`;
}
