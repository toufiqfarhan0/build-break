"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  Quote,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
} from "lucide-react";
import type {
  ActionItem,
  Decision,
  DropReason,
  DroppedClaim,
  VerificationReport,
} from "@/lib/types";
import { formatTimestamp } from "@/lib/format";
import { MarkdownBlock } from "./MarkdownBlock";

function dropReasonLabel(reason: DropReason): string {
  if (reason === "missing_quote") return "Missing quote";
  if (reason === "too_short") return "Quote under 4 words";
  return "Quote not found verbatim";
}

export function SummaryPane({
  summary,
  actionItems,
  decisions = [],
  droppedClaims = [],
  verification,
  summaryStatus,
  summaryError,
  canSummarize,
  onGenerate,
  onToggleActionItem,
  onJumpToQuote,
  onCopyMarkdown,
  onDownloadMarkdown,
}: {
  summary: string;
  actionItems: ActionItem[];
  decisions?: Decision[];
  droppedClaims?: DroppedClaim[];
  verification?: VerificationReport;
  summaryStatus: "idle" | "generating" | "ready" | "error";
  summaryError?: string;
  canSummarize: boolean;
  onGenerate: () => Promise<void>;
  onToggleActionItem: (itemId: string) => Promise<void>;
  onJumpToQuote?: (startMs: number, excerpt?: string) => void;
  onCopyMarkdown: () => Promise<boolean>;
  onDownloadMarkdown: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showDropped, setShowDropped] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyMarkdown();
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (summaryStatus === "generating") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-card/50 px-6 py-16 text-center">
        <Loader2 className="mb-3 h-5 w-5 animate-spin text-accent" />
        <p className="text-sm font-medium text-ink">
          Writing &amp; quote-checking summary with AssemblyAI...
        </p>
        <p className="mt-1 text-xs text-muted">
          Every action item and decision must match a verbatim quote from your meeting.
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
          Generate a structured recap where every decision and action item is
          verified word-for-word against your transcript.
        </p>
        {summaryError && (
          <p className="mt-3 rounded-lg bg-danger-soft px-3 py-1.5 text-xs text-danger">
            {summaryError}
          </p>
        )}
        <button
          onClick={() => void onGenerate()}
          disabled={!canSummarize}
          className="mt-4 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-ink hover:opacity-90 disabled:opacity-45"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Generate verified summary
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-16">
      {/* Header + actions */}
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

      {/* Proof-by-Quote verification receipt */}
      {verification && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-[12px] ${
            verification.mode === "quote-checked"
              ? "border-accent/30 bg-accent-soft/70 text-ink"
              : "border-line bg-card/70 text-written"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {verification.mode === "quote-checked" ? (
                <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0 text-muted" />
              )}
              <span className="font-medium">
                {verification.mode === "quote-checked"
                  ? `Checked by code · ${verification.verifiedCount} of ${verification.totalProposed} claims backed by verbatim quotes`
                  : "Checklist fallback · quotes were not attached to this run"}
              </span>
              {verification.mode === "quote-checked" &&
                (verification.negationWarningCount ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="h-3 w-3" />
                    {verification.negationWarningCount} negation check
                  </span>
                )}
            </div>

            {verification.mode === "quote-checked" &&
              verification.droppedCount > 0 &&
              (droppedClaims.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowDropped((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-danger-soft px-2.5 py-0.5 text-[11px] font-medium text-danger hover:opacity-90"
                >
                  <span>{verification.droppedCount} blocked by code</span>
                  {showDropped ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-0.5 text-[11px] font-medium text-danger">
                  {verification.droppedCount} blocked by code
                </span>
              ))}
          </div>

          {/* Audit drawer showing exact claims blocked by deterministic code */}
          {showDropped && droppedClaims.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-line/70 pt-2.5">
              <p className="text-[11px] font-medium text-muted">
                Rejected before saving — these AI-proposed claims lacked a verbatim 4+ word quote
                {verification.droppedCount > droppedClaims.length
                  ? ` (showing first ${droppedClaims.length} of ${verification.droppedCount}):`
                  : ":"}
              </p>
              {droppedClaims.map((dc, idx) => (
                <div
                  key={`${dc.kind}-${idx}`}
                  className="rounded-lg border border-danger/25 bg-float/90 px-3 py-2 text-[11.5px]"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-danger">
                      {dc.kind}
                    </span>
                    <span className="font-medium text-ink line-through decoration-danger/60">
                      {dc.text}
                    </span>
                    <span className="ml-auto text-[10.5px] font-medium text-danger">
                      {dropReasonLabel(dc.reason)}
                    </span>
                  </div>
                  {dc.attemptedQuote && (
                    <p className="mt-1 text-[11px] text-muted italic">
                      Attempted quote: &ldquo;{dc.attemptedQuote}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {summaryError && (
        <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {summaryError}
        </p>
      )}

      <div className="rounded-xl border border-line bg-float p-6 shadow-[var(--shadow-soft)]">
        <MarkdownBlock content={summary} />
      </div>

      {/* Verified Decisions */}
      {decisions.length > 0 && (
        <div className="rounded-xl border border-line bg-float p-5 shadow-[var(--shadow-soft)]">
          <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
            <ShieldCheck className="h-4 w-4 text-accent" />
            Verified decisions ({decisions.length})
          </h3>
          <ul className="space-y-3">
            {decisions.map((dec) => (
              <li
                key={dec.id}
                className="rounded-lg border border-line/80 bg-bg/60 px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13.5px] font-medium leading-snug text-ink">
                    {dec.text}
                  </p>
                  {dec.negationRisk && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-medium text-amber-800 dark:text-amber-200">
                      <AlertTriangle className="h-3 w-3" />
                      Check negation
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                  <span className="inline-flex items-start gap-1 text-written italic">
                    <Quote className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
                    <span>
                      &ldquo;{dec.negationRisk && dec.contextSnippet ? dec.contextSnippet : dec.quote}&rdquo;
                    </span>
                  </span>
                  {dec.startMs !== undefined && onJumpToQuote ? (
                    <button
                      onClick={() => onJumpToQuote(dec.startMs!, dec.quote)}
                      className="citation-link inline-flex cursor-pointer items-center gap-1 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[11px] font-medium text-accent hover:opacity-85"
                    >
                      {dec.speakerLabel ? `${dec.speakerLabel} · ` : ""}
                      {formatTimestamp(dec.startMs)}
                    </button>
                  ) : (
                    <span className="rounded bg-card px-1.5 py-0.5 text-[10.5px] font-medium text-muted">
                      From {dec.source}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action items checklist */}
      {actionItems.length > 0 && (
        <div className="rounded-xl border border-line bg-float p-5 shadow-[var(--shadow-soft)]">
          <h3 className="mb-3 text-[13px] font-semibold text-ink">
            Next steps ({actionItems.filter((a) => a.done).length}/
            {actionItems.length})
          </h3>
          <ul className="space-y-2.5">
            {actionItems.map((item) => (
              <li
                key={item.id}
                className="rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--row-hover)]"
              >
                <div className="flex items-start gap-2.5">
                  <button
                    onClick={() => void onToggleActionItem(item.id)}
                    aria-label={item.done ? "Mark incomplete" : "Mark complete"}
                    className="mt-0.5 shrink-0 cursor-pointer"
                  >
                    {item.done ? (
                      <CheckSquare className="h-4 w-4 text-accent" />
                    ) : (
                      <Square className="h-4 w-4 text-muted" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        onClick={() => void onToggleActionItem(item.id)}
                        className={`cursor-pointer text-[13.5px] leading-snug ${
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
                      {item.quoteVerified && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-medium text-accent">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                      {item.negationRisk && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-medium text-amber-800 dark:text-amber-200">
                          <AlertTriangle className="h-3 w-3" />
                          Check negation
                        </span>
                      )}
                    </div>

                    {item.quote && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                        <span className="italic">
                          &ldquo;{item.negationRisk && item.contextSnippet ? item.contextSnippet : item.quote}&rdquo;
                        </span>
                        {item.startMs !== undefined && onJumpToQuote ? (
                          <button
                            onClick={() =>
                              onJumpToQuote(item.startMs!, item.quote)
                            }
                            className="citation-link inline-flex cursor-pointer items-center rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-accent hover:opacity-85"
                          >
                            {item.speakerLabel ? `${item.speakerLabel} · ` : ""}
                            {formatTimestamp(item.startMs)}
                          </button>
                        ) : item.source ? (
                          <span className="rounded bg-card px-1.5 py-0.5 text-[10.5px] text-muted">
                            From {item.source}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
