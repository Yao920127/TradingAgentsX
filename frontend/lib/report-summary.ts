/**
 * Pull a glanceable summary out of an agent's markdown report: a lead
 * paragraph, a few bullet points and the section headings. Pure string work,
 * so every report card can show structure without opening the full text.
 */

export interface ReportDigest {
  /** Longer opening paragraph, plain text. */
  lead: string;
  /** Bullet points from the report body, plain text. */
  points: string[];
  /** `##` headings with their numbering stripped. */
  outline: string[];
}

const LEAD_MAX = 240;
const POINT_COUNT = 6;
const POINT_MAX = 140;
const OUTLINE_MAX = 6;
const MIN_PARAGRAPH_LENGTH = 20;
const MIN_BULLET_LENGTH = 12;

/** Remove markdown decoration so the text can be shown on a card. */
export function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/[`*_]/g, "")
    .replace(/^#+\s*/, "")
    .replace(/^[-•]\s*/, "")
    .replace(/^\d+[.、)]\s*/, "")
    .replace(/\|/g, " ")
    .trim();
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max).trim()}…` : text;
}

/** First real paragraph of the report (skipping headings, tables and bullets). */
export function summarize(markdown: string, max = 120): string {
  const lines = markdown.split("\n").map((line) => line.trim());
  const paragraph = lines.find(
    (line) =>
      line &&
      !line.startsWith("#") &&
      !line.startsWith("|") &&
      !line.startsWith("-") &&
      line.length > MIN_PARAGRAPH_LENGTH,
  );
  return truncate(stripMarkdown(paragraph ?? stripMarkdown(markdown)), max);
}

export function bulletPoints(markdown: string, count = POINT_COUNT, max = POINT_MAX): string[] {
  return markdown
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[-•]\s+/.test(line) && line.length > MIN_BULLET_LENGTH)
    .slice(0, count)
    .map((line) => truncate(stripMarkdown(line), max));
}

/** Headings like "## 一、市場概況" become "市場概況". */
export function outlineOf(markdown: string): string[] {
  return [...markdown.matchAll(/^##\s+(.+)$/gm)]
    .map((match) =>
      stripMarkdown(match[1])
        .replace(/^[一二三四五六七八九十]+[、.．]\s*/, "")
        .replace(/^\d+[.、]\s*/, ""),
    )
    .filter((title) => title.length > 1)
    .slice(0, OUTLINE_MAX);
}

export function digestReport(markdown: string): ReportDigest {
  return {
    lead: summarize(markdown, LEAD_MAX),
    points: bulletPoints(markdown),
    outline: outlineOf(markdown),
  };
}
