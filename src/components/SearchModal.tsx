"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { FileText, Search, X } from "lucide-react";
import { formatTimestamp } from "@/lib/format";

export function SearchModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (meetingId: Id<"meetings">, startMs?: number) => void;
}) {
  const [queryText, setQueryText] = useState("");
  const results =
    useQuery(
      api.meetings.search,
      queryText.trim() ? { queryText } : "skip",
    ) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[14vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-float shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 text-muted" />
          <input
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search meetings or spoken words..."
            className="w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
          />
          <button
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-0.5 text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {!queryText.trim() ? (
            <p className="px-3 py-8 text-center text-[12.5px] text-muted">
              Type a keyword to search meeting titles and transcripts via Convex
              full-text search.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12.5px] text-muted">
              No matches for “{queryText}”.
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.meetingId}
                onClick={() => {
                  onSelect(item.meetingId as Id<"meetings">, item.startMs);
                  onClose();
                }}
                className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--row-hover)]"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[13.5px] font-medium text-ink">
                      {item.title}
                    </span>
                    {item.startMs !== undefined && (
                      <span className="font-mono text-[11px] text-accent">
                        {formatTimestamp(item.startMs)}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-muted">
                    {item.snippet}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
