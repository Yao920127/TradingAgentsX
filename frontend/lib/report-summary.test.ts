import { describe, expect, test } from "bun:test";
import { bulletPoints, digestReport, outlineOf, stripMarkdown, summarize } from "./report-summary";

const REPORT = [
  "## 一、市場概況",
  "",
  "NVDA 處於明確的 **下降趨勢** 中，收盤價由 239.24 下跌至 162.85。",
  "",
  "## 二、技術分析",
  "",
  "| 指標 | 數值 |",
  "|---|---|",
  "- 50 日均線為 **214.65**，仍在下彎",
  "- 短",
  "- RSI 進入超賣區，但尚未出現反轉確認",
  "",
  "### 小節不應進大綱",
  "## 3. Risks",
].join("\n");

describe("stripMarkdown", () => {
  test("removes bold, code marks, heading hashes and bullet markers", () => {
    expect(stripMarkdown("**bold** `code`")).toBe("bold code");
    expect(stripMarkdown("## Title")).toBe("Title");
    expect(stripMarkdown("- item")).toBe("item");
  });
});

describe("summarize", () => {
  test("uses the first real paragraph, skipping headings", () => {
    expect(summarize(REPORT, 200)).toBe("NVDA 處於明確的 下降趨勢 中，收盤價由 239.24 下跌至 162.85。");
  });

  test("truncates with an ellipsis when over the limit", () => {
    const out = summarize(REPORT, 10);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBe(11);
  });

  test("falls back to the stripped text when no paragraph qualifies", () => {
    expect(summarize("## 只有標題")).toBe("只有標題");
  });

  test("returns an empty string for empty input", () => {
    expect(summarize("")).toBe("");
  });
});

describe("bulletPoints", () => {
  test("keeps only bullets long enough to carry meaning", () => {
    expect(bulletPoints(REPORT)).toEqual([
      "50 日均線為 214.65，仍在下彎",
      "RSI 進入超賣區，但尚未出現反轉確認",
    ]);
  });

  test("respects the count limit", () => {
    expect(bulletPoints(REPORT, 1)).toHaveLength(1);
  });
});

describe("outlineOf", () => {
  test("strips Chinese and numeric numbering and ignores ### headings", () => {
    expect(outlineOf(REPORT)).toEqual(["市場概況", "技術分析", "Risks"]);
  });

  test("returns an empty list when there are no headings", () => {
    expect(outlineOf("plain text")).toEqual([]);
  });
});

describe("digestReport", () => {
  test("combines lead, points and outline", () => {
    const digest = digestReport(REPORT);
    expect(digest.lead).toContain("下降趨勢");
    expect(digest.points).toHaveLength(2);
    expect(digest.outline).toHaveLength(3);
  });
});
