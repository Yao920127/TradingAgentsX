"use client";

import { createElement, useEffect, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { useLanguage } from "@/contexts/LanguageContext";

const WIDGET_NAME = "tv-ticker-tape";
const WIDGET_BASE = "https://widgets.tradingview-widget.com/w";

let scriptRequested = false;

// shortcut: 自訂元素整頁只註冊一次，切換語言需重新整理才會換字；有需要再改成重載腳本。
function ensureScript(locale: string): void {
  if (scriptRequested) return;
  scriptRequested = true;
  const script = document.createElement("script");
  script.type = "module";
  script.async = true;
  script.src = `${WIDGET_BASE}/${locale}/${WIDGET_NAME}.js`;
  document.head.appendChild(script);
}

// 台美重要指數 + VIX；這些代號都在小工具裡實測過可顯示（SP:SPX、TVC:VIX 等會被擋）。
const INDEX_LIST = [
  "INDEX:TAIEX",
  "FOREXCOM:SPXUSD",
  "FOREXCOM:DJI",
  "FOREXCOM:NSXUSD",
  "CAPITALCOM:VIX",
];
// 小工具只有在內容比容器寬時才會捲動；5 個項目剛好塞滿寬螢幕會變成靜止，所以重複一輪。
const INDEX_SYMBOLS = [...INDEX_LIST, ...INDEX_LIST].join(",");

const TICKER_CLASS = "pointer-events-none h-[50px] select-none overflow-hidden";

export function IndexTicker() {
  const { locale } = useLanguage();
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    ensureScript(locale === "zh-TW" ? "zh_TW" : "en");
  }, [locale]);

  // pointer-events-none：點擊不會跳到 TradingView；no-links 在部分瀏覽器擋不住所以兩者並用。
  if (!mounted) return <div className={TICKER_CLASS} />;

  // key 隨主題變動：小工具不會在執行期重繪，只能重新掛載。
  return (
    <div className={TICKER_CLASS}>
      {createElement(WIDGET_NAME, {
        key: theme,
        theme,
        symbols: INDEX_SYMBOLS,
        direction: "horizontal",
        "item-size": "compact",
        "hide-chart": "",
        "hide-logo": "",
        "no-links": "",
      })}
    </div>
  );
}
