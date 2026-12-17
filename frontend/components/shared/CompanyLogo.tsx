"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface CompanyLogoProps {
  ticker: string;
  className?: string;
}

/**
 * Company logo served by /api/logo/{ticker}; falls back to a ticker-initials
 * badge when the logo is unavailable (404, network error) so the header never
 * shows a broken image.
 */
export function CompanyLogo({ ticker, className }: CompanyLogoProps) {
  // Track which ticker failed so a new ticker retries without an effect reset.
  const [failedTicker, setFailedTicker] = useState<string | null>(null);
  const failed = failedTicker === ticker;

  const box = cn(
    "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white sm:h-14 sm:w-14",
    className,
  );

  if (failed) {
    return (
      <div aria-hidden="true" className={cn(box, "bg-muted font-mono text-sm font-semibold text-muted-foreground")}>
        {ticker.slice(0, 4).toUpperCase()}
      </div>
    );
  }

  return (
    <div className={box}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/logo/${encodeURIComponent(ticker)}`}
        alt=""
        className="h-full w-full object-contain p-1.5"
        loading="lazy"
        onError={() => setFailedTicker(ticker)}
      />
    </div>
  );
}
