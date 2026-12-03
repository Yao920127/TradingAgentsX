/**
 * Slide-in panel that shows one agent's full markdown report, so the main
 * page can stay a compact flow of summary cards.
 */
"use client";

import { useEffect } from "react";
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
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/50" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="h-full w-full max-w-2xl overflow-y-auto border-l border-border bg-background p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full px-3 py-1 text-sm text-muted-foreground hover:bg-muted"
          >
            {t.results.flow.close} ✕
          </button>
        </div>
        <MarkdownReport compact={false}>{content}</MarkdownReport>
      </aside>
    </div>
  );
}
