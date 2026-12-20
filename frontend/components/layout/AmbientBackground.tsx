"use client";

import { cn } from "@/lib/utils";
import { useAmbientTone } from "@/contexts/AmbientToneContext";

/**
 * Global ambient background for TradingAgentsX.
 *
 * Layered purely with GPU-composited CSS gradients, an architectural 48px grid
 * with a radial vignette mask, subtle horizon telemetry arcs, and a faint
 * SVG grain overlay. Respects light/dark theme tokens and `prefers-reduced-motion`.
 *
 * The color washes also reflect the current page's AmbientTone (set via
 * AmbientToneContext), so an analysis result's buy/sell/hold verdict tints
 * the whole-page glow, not just its own verdict card.
 */
export function AmbientBackground() {
  const { tone } = useAmbientTone();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Atmospheric color washes */}
      <div
        className={cn(
          "ambient-wash-primary absolute -top-[22%] -left-[12%] h-[68vh] w-[68vw] rounded-full blur-[110px]",
          tone === "sell" && "ambient-wash-primary--sell",
          tone === "hold" && "ambient-wash-primary--hold",
        )}
      />
      <div
        className={cn(
          "ambient-wash-secondary absolute -top-[14%] -right-[10%] h-[58vh] w-[58vw] rounded-full blur-[120px]",
          tone === "sell" && "ambient-wash-secondary--sell",
          tone === "hold" && "ambient-wash-secondary--hold",
        )}
      />
      <div
        className={cn(
          "ambient-wash-tertiary absolute -bottom-[24%] left-[18%] h-[52vh] w-[62vw] rounded-full blur-[130px]",
          tone === "sell" && "ambient-wash-tertiary--sell",
          tone === "hold" && "ambient-wash-tertiary--hold",
        )}
      />

      {/* 2. Precision quantitative grid with radial fade */}
      <div className="ambient-grid absolute inset-0" />

      {/* 3. Subtle editorial horizon & telemetry arcs */}
      <svg
        className="absolute inset-x-0 top-0 h-[560px] w-full text-foreground opacity-[0.075] dark:opacity-[0.11]"
        viewBox="0 0 1440 560"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
      >
        <circle
          cx="720"
          cy="-180"
          r="560"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
        <circle
          cx="720"
          cy="-180"
          r="710"
          stroke="currentColor"
          strokeWidth="0.75"
        />
        <line
          x1="0"
          y1="380"
          x2="1440"
          y2="380"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeDasharray="2 8"
        />
      </svg>

      {/* 4. Tactile editorial grain to prevent gradient banding */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.028] dark:opacity-[0.04] mix-blend-multiply dark:mix-blend-screen"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="tradingagentsx-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#tradingagentsx-grain)" />
      </svg>
    </div>
  );
}
