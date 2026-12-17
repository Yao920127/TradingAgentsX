"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const SQUARE_MIN_RATIO = 0.9;
const SQUARE_MAX_RATIO = 1.1;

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
  // Square logos fill and are cropped by the circle; other shapes stay whole.
  const [squareTicker, setSquareTicker] = useState<string | null>(null);
  const isSquare = squareTicker === ticker;

  const box = cn(
    "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-white dark:bg-zinc-700 sm:h-14 sm:w-14",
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
        className={cn("h-full w-full", isSquare ? "object-cover" : "object-contain p-2")}
        loading="lazy"
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          const ratio = h > 0 ? w / h : 0;
          if (ratio >= SQUARE_MIN_RATIO && ratio <= SQUARE_MAX_RATIO) setSquareTicker(ticker);
        }}
        onError={() => setFailedTicker(ticker)}
      />
    </div>
  );
}
