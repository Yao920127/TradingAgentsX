/**
 * Full-screen modal viewer that shows one agent's full markdown report,
 * so the main page can stay a compact flow of summary cards.
 */
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { MarkdownReport } from "@/components/analysis/MarkdownReport";
import { useLanguage } from "@/contexts/LanguageContext";

interface ReportDrawerProps {
  title: string;
  content: string;
  onClose: () => void;
}

export function ReportDrawer({ title, content, onClose }: ReportDrawerProps) {
  const { t } = useLanguage();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex flex-col bg-background"
    >
      <header className="shrink-0 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <h3 className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 shrink-0 rounded-full border border-border px-4 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            {t.results.flow.close}
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-6 py-8 md:px-10 md:py-10">
          <MarkdownReport compact={false}>{content}</MarkdownReport>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modal, document.body);
}
