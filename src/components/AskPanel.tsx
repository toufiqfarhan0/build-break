"use client";

import { useEffect, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ArrowUp, Loader2, Maximize2, Minimize2, RotateCcw, X } from "lucide-react";
import type { AskScope, Citation, CitationTarget } from "@/lib/types";
import { formatTimestamp, friendlyErrorMessage } from "@/lib/format";
import { MarkdownBlock } from "./MarkdownBlock";

export function AskPanel({
  scope,
  floating = false,
  onClose,
  onToggleExpand,
  onJumpToCitation,
}: {
  scope: AskScope;
  floating?: boolean;
  onClose?: () => void;
  onToggleExpand?: () => void;
  onJumpToCitation: (target: CitationTarget) => void;
}) {
  const messages =
    useQuery(api.ask.listMessages, {
      scopeType: scope.type,
      scopeId: scope.id,
    }) ?? [];
  const askMeetings = useAction(api.assemblyai.askMeetings);
  const clearThread = useMutation(api.ask.clearThread);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, asking]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || asking) return;
    setQuestion("");
    setError(null);
    setAsking(true);
    try {
      await askMeetings({
        scopeType: scope.type,
        scopeId: scope.id,
        question: trimmed,
      });
    } catch (err) {
      setError(
        friendlyErrorMessage(err, "Could not answer question right now."),
      );
    } finally {
      setAsking(false);
    }
  };

  const handleCitation = (c: Citation) => {
    onJumpToCitation({
      meetingId: c.meetingId,
      startMs: c.startMs,
      excerpt: c.excerpt,
      seq: Date.now(),
    });
  };

  return (
    <div
      className={
        floating
          ? "fixed right-5 bottom-5 z-30 flex h-[480px] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-line bg-float shadow-[var(--shadow-float)]"
          : "mx-auto flex h-full w-full max-w-3xl flex-col px-8 py-8"
      }
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between gap-2 ${
          floating ? "border-b border-line px-4 py-3" : "mb-5"
        }`}
      >
        <div className="min-w-0">
          <h2
            className={`truncate font-semibold text-ink ${
              floating ? "text-[13.5px]" : "text-2xl tracking-tight"
            }`}
          >
            {floating ? scope.label : `Ask: ${scope.label}`}
          </h2>
          {!floating && (
            <p className="mt-1 text-[13px] text-muted">
              Answers are grounded in your Convex transcripts and notes, with
              clickable timestamped sources.
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={() =>
                void clearThread({ scopeType: scope.type, scopeId: scope.id })
              }
              title="Clear thread"
              aria-label="Clear Ask thread"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          {onToggleExpand && (
            <button
              onClick={onToggleExpand}
              title={floating ? "Open full view" : "Pop out"}
              aria-label={floating ? "Open full Ask view" : "Pop out Ask panel"}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
            >
              {floating ? (
                <Maximize2 className="h-3.5 w-3.5" />
              ) : (
                <Minimize2 className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close Ask"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        className={`flex-1 space-y-4 overflow-y-auto ${
          floating ? "px-4 py-3" : "pr-1 pb-4"
        }`}
      >
        {messages.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-[13px] font-medium text-ink">
              Ask anything about {scope.type === "all" ? "your meetings" : scope.label}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {[
                "What did we decide about launch?",
                "Summarize the key action items",
                "What risks or blockers came up?",
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setQuestion(prompt)}
                  className="rounded-full border border-line bg-card px-3 py-1 text-[11.5px] text-written hover:border-accent/40 hover:text-ink"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg._id}
            className={
              msg.role === "user" ? "flex justify-end" : "space-y-2 text-left"
            }
          >
            {msg.role === "user" ? (
              <div className="max-w-[85%] rounded-2xl bg-card px-3.5 py-2 text-[13px] text-ink">
                {msg.content}
              </div>
            ) : (
              <div className="space-y-2">
                <MarkdownBlock content={msg.content} />
                {msg.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.citations.map((c, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleCitation(c)}
                        title={c.excerpt}
                        className="citation-link inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-[11.5px] text-muted transition-colors"
                      >
                        <span className="max-w-36 truncate">{c.meetingTitle}</span>
                        {c.startMs !== undefined ? (
                          <span className="font-mono text-[10.5px]">
                            {formatTimestamp(c.startMs)}
                          </span>
                        ) : (
                          <span className="text-[10.5px] opacity-75">
                            {c.excerpt.startsWith("[Notes]") ? "Notes" : "Summary"}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {asking && (
          <div className="flex items-center gap-2 text-[12.5px] text-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            <span>Searching transcripts via AssemblyAI LLM Gateway...</span>
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] text-danger">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className={floating ? "border-t border-line p-3" : "pt-3"}
      >
        <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-accent/60">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question..."
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={!question.trim() || asking}
            aria-label="Send question"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-ink transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
