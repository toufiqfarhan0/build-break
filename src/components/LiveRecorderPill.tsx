"use client";

import { useEffect, useState } from "react";
import { Mic, MicOff, PictureInPicture2, Square } from "lucide-react";
import { formatTimestamp } from "@/lib/format";
import { languageLabel } from "@/lib/languages";

export function LiveRecorderPill({
  startedAt,
  level,
  muted,
  wordCount = 0,
  languageCode = "auto",
  statusLabel,
  pipSupported = false,
  pipOpen = false,
  onToggleMute,
  onTogglePip,
  onStop,
  onOpenMeeting,
}: {
  startedAt: number;
  level: number;
  muted: boolean;
  wordCount?: number;
  languageCode?: string;
  statusLabel?: string;
  pipSupported?: boolean;
  pipOpen?: boolean;
  onToggleMute: () => void;
  onTogglePip?: () => void;
  onStop: () => void;
  onOpenMeeting: () => void;
}) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 500);
    return () => clearInterval(id);
  }, [startedAt]);

  const bars = [0.45, 0.85, 1, 0.7, 0.5];

  return (
    <div className="kefi-pill fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full px-3.5 py-2">
      <button
        onClick={onOpenMeeting}
        className="flex cursor-pointer items-center gap-2.5 text-left"
        title="Open active recording"
      >
        {/* Animated Kefi Pine waveform */}
        <span className="flex h-5 items-center gap-[3px]" aria-hidden="true">
          {bars.map((mult, idx) => {
            const height = muted
              ? 4
              : Math.max(4, Math.min(18, 4 + level * 16 * mult));
            return (
              <span
                key={idx}
                className="w-[2.5px] rounded-full transition-all duration-100"
                style={{
                  height: `${height}px`,
                  backgroundColor: muted ? "#9a9ba9" : "var(--pill-accent)",
                }}
              />
            );
          })}
        </span>

        <span className="font-mono text-[12px] font-medium text-white/95">
          {formatTimestamp(elapsedMs)}
        </span>

        <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white/85 sm:inline">
          {languageLabel(languageCode)}
        </span>

        {wordCount > 0 && (
          <span className="hidden text-[11px] text-white/65 sm:inline">
            {wordCount.toLocaleString()} w
          </span>
        )}

        {statusLabel && (
          <span className="max-w-28 truncate text-[11px] text-white/65">
            {statusLabel}
          </span>
        )}
      </button>

      <div className="h-4 w-px bg-white/15" />

      {pipSupported && onTogglePip && (
        <button
          onClick={onTogglePip}
          aria-label={pipOpen ? "Focus floating captions" : "Pop out live captions"}
          title={pipOpen ? "Focus floating captions" : "Float live captions over call tab"}
          className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
            pipOpen
              ? "bg-[var(--pill-accent)]/20 text-[var(--pill-accent)]"
              : "text-white/85 hover:bg-white/10"
          }`}
        >
          <PictureInPicture2 className="h-3.5 w-3.5" />
        </button>
      )}

      <button
        onClick={onToggleMute}
        aria-label={muted ? "Unmute microphone" : "Mute microphone"}
        className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
          muted
            ? "bg-red-500/20 text-red-300"
            : "text-white/85 hover:bg-white/10"
        }`}
      >
        {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
      </button>

      <button
        onClick={onStop}
        aria-label="Stop and summarize recording"
        className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-red-600 px-2.5 text-[11.5px] font-medium text-white transition-colors hover:bg-red-500"
      >
        <Square className="h-2.5 w-2.5 fill-current" />
        <span>Stop</span>
      </button>
    </div>
  );
}
