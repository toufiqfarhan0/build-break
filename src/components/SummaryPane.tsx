"use client";

import { useState } from "react";
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Loader2,
  Sparkles,
  Square,
} from "lucide-react";
import type { ActionItem } from "@/lib/types";
import { MarkdownBlock } from "./MarkdownBlock";

export function SummaryPane({
  summary,
  actionItems,
  summaryStatus,
  summaryError,
  canSummarize,
  onGenerate,
  onToggleActionItem,
  onCopyMarkdown,
  onDownloadMarkdown,
}: {
  summary: string;
  actionItems: ActionItem[];
  summaryStatus: "idle" | "generating" | "ready" | "error";
  summaryError?: string;
  canSummarize: boolean;
  onGenerate: () => Promise<void>;
  onToggleActionItem: (itemId: string) => Promise<void>;
  onCopyMarkdown: () => Promise<void>;
  onDownloadMarkdown: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopyMarkdown();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (summaryStatus === "generating") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-card/50 px-6 py-16 text-center">
        <Loader2 className="mb-3 h-5 w-5 animate-spin text-accent" />
        <p className="text-sm font-medium text-ink">
          Writing summary with AssemblyAI LLM Gateway...
        </p>
        <p className="mt-1 text-xs text-muted">
          Combining your notes and speaker-labeled transcript.
        </p>
      </div>
    );
  }

  if (!summary.trim()) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-card/40 px-6 py-14 text-center">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <Sparkles className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-semibold text-ink">No summary yet</h3>
        <p className="mt-1 max-w-sm text-xs text-muted">
          Generate a structured meeting summary and action-item checklist using
          AssemblyAI LLM Gateway.
        </p>
        {summaryError && (
          <p className="mt-3 rounded-lg bg-danger-soft px-3 py-1.5 text-xs text-danger">
            {summaryError}
          </p>
        )}
        <button
          onClick={() => void onGenerate()}
          disabled={!canSummarize}
          className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-ink hover:opacity-90 disabled:opacity-45"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Generate summary
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11.5px] text-muted">
          Generated via AssemblyAI LLM Gateway
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => void onGenerate()}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-line-strong bg-float px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-card"
          >
            <Sparkles className="h-3 w-3 text-accent" />
            Regenerate
          </button>
          <button
            onClick={() => void handleCopy()}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-line-strong bg-float px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-card"
          >
            {copied ? (
              <Check className="h-3 w-3 text-status-live" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {copied ? "Copied" : "Copy MD"}
          </button>
          <button
            onClick={onDownloadMarkdown}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-line-strong bg-float px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-card"
          >
            <Download className="h-3 w-3" />
            Export
          </button>
        </div>
      </div>

      {summaryError && (
        <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {summaryError}
        </p>
      )}

      <div className="rounded-xl border border-line bg-float p-6 shadow-[var(--shadow-soft)]">
        <MarkdownBlock content={summary} />
      </div>

      {actionItems.length > 0 && (
        <div className="rounded-xl border border-line bg-float p-5 shadow-[var(--shadow-soft)]">
          <h3 className="mb-3 text-[13px] font-semibold text-ink">
            Next steps ({actionItems.filter((a) => a.done).length}/
            {actionItems.length})
          </h3>
          <ul className="space-y-2">
            {actionItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => void onToggleActionItem(item.id)}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--row-hover)]"
                >
                  {item.done ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  )}
                  <span
                    className={`flex-1 text-[13.5px] leading-snug ${
                      item.done ? "text-muted line-through" : "text-ink"
                    }`}
                  >
                    {item.text}
                  </span>
                  {item.owner && (
                    <span className="shrink-0 rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-muted">
                      {item.owner}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
