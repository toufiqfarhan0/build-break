"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Pencil, Search } from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import type { Speaker } from "@/lib/types";
import { formatTimestamp, speakerColorClass } from "@/lib/format";

export interface TranscriptSegmentItem {
  _id: Id<"transcriptSegments">;
  turnOrder: number;
  speakerId: string;
  text: string;
  startMs: number;
  endMs: number;
  isFinal: boolean;
}

export function TranscriptPane({
  segments,
  speakers,
  status,
  highlightMs,
  highlightSeq,
  onRenameSpeaker,
}: {
  segments: TranscriptSegmentItem[];
  speakers: Speaker[];
  status: string;
  highlightMs?: number;
  highlightSeq?: number;
  onRenameSpeaker: (speakerId: string, label: string) => Promise<void>;
}) {
  const [filter, setFilter] = useState("");
  const [editingSpeaker, setEditingSpeaker] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const committedRef = useRef(false);

  const speakerMap = useMemo(
    () => new Map(speakers.map((s) => [s.id, s.label])),
    [speakers],
  );

  // Pick the single closest segment to highlightMs rather than matching multiple adjacent turns.
  const highlightedSegmentId = useMemo(() => {
    if (highlightMs === undefined || segments.length === 0) return null;
    let bestId: Id<"transcriptSegments"> | null = null;
    let bestDiff = Number.POSITIVE_INFINITY;
    for (const seg of segments) {
      const diff = Math.abs(seg.startMs - highlightMs);
      if (diff < bestDiff && diff <= 10_000) {
        bestDiff = diff;
        bestId = seg._id;
      }
    }
    return bestId;
  }, [highlightMs, segments]);

  useEffect(() => {
    if (highlightMs !== undefined) {
      setFilter("");
    }
  }, [highlightMs, highlightSeq]);

  useEffect(() => {
    if (highlightedSegmentId && highlightRef.current) {
      highlightRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [highlightedSegmentId, highlightSeq, segments.length]);

  const filtered = filter.trim()
    ? segments.filter((s) => {
        const who = speakerMap.get(s.speakerId) ?? `Speaker ${s.speakerId}`;
        const q = filter.toLowerCase();
        return s.text.toLowerCase().includes(q) || who.toLowerCase().includes(q);
      })
    : segments;

  const startEdit = (speakerId: string) => {
    committedRef.current = false;
    setEditingSpeaker(speakerId);
    setDraftLabel(speakerMap.get(speakerId) ?? `Speaker ${speakerId}`);
  };

  const commitEdit = async (speakerId: string) => {
    if (committedRef.current) return;
    committedRef.current = true;
    const trimmed = draftLabel.trim();
    setEditingSpeaker(null);
    if (!trimmed) return;
    await onRenameSpeaker(speakerId, trimmed);
  };

  if (segments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-card/40 px-6 py-14 text-center">
        {status === "transcribing" || status === "uploading" ? (
          <>
            <Loader2 className="mb-3 h-5 w-5 animate-spin text-accent" />
            <p className="text-sm font-medium text-ink">
              Transcribing with AssemblyAI...
            </p>
            <p className="mt-1 text-xs text-muted">
              Speaker labels and timestamps will appear automatically.
            </p>
          </>
        ) : status === "recording" ? (
          <>
            <span className="mb-3 h-2.5 w-2.5 animate-pulse rounded-full bg-status-live" />
            <p className="text-sm font-medium text-ink">Listening live...</p>
            <p className="mt-1 text-xs text-muted">
              Start speaking and your words will stream in real time with speaker
              labels.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-ink">No transcript yet</p>
            <p className="mt-1 text-xs text-muted">
              Record live from your mic or upload an audio file to generate a
              speaker-labeled transcript.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-line bg-float px-2.5 py-1.5 shadow-[var(--shadow-soft)]">
        <Search className="h-3.5 w-3.5 text-muted" />
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Find in transcript..."
          className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
        />
        {filter && (
          <span className="text-[11px] whitespace-nowrap text-muted">
            {filtered.length} {filtered.length === 1 ? "match" : "matches"}
          </span>
        )}
      </div>

      <div className="space-y-3 pb-16">
        {filtered.map((seg) => {
          const who = speakerMap.get(seg.speakerId) ?? `Speaker ${seg.speakerId}`;
          const isHighlighted = seg._id === highlightedSegmentId;

          return (
            <div
              key={seg._id}
              ref={isHighlighted ? highlightRef : undefined}
              className={`group rounded-xl border px-4 py-3 transition-colors ${
                isHighlighted
                  ? "border-accent/60 bg-accent-soft/60"
                  : "border-transparent hover:border-line hover:bg-card/60"
              }`}
            >
              <div className="mb-1 flex items-center gap-2">
                {editingSpeaker === seg.speakerId ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void commitEdit(seg.speakerId);
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      autoFocus
                      value={draftLabel}
                      onChange={(e) => setDraftLabel(e.target.value)}
                      onBlur={() => void commitEdit(seg.speakerId)}
                      className="rounded border border-accent bg-float px-1.5 py-0.5 text-[12px] font-medium text-ink outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Save speaker name"
                      className="text-accent"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={() => startEdit(seg.speakerId)}
                    title="Click to rename speaker across this meeting"
                    className={`inline-flex items-center gap-1 text-[12.5px] font-semibold ${speakerColorClass(
                      seg.speakerId,
                    )} hover:underline`}
                  >
                    <span>{who}</span>
                    <Pencil className="h-2.5 w-2.5 opacity-0 transition-opacity group-hover:opacity-70" />
                  </button>
                )}

                <span className="font-mono text-[11px] text-muted">
                  {formatTimestamp(seg.startMs)}
                </span>

                {!seg.isFinal && (
                  <span className="text-[10.5px] text-accent">live</span>
                )}
              </div>

              <p
                className={`text-[14px] leading-relaxed ${
                  seg.isFinal ? "text-ink" : "text-muted italic"
                }`}
              >
                {seg.text}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
