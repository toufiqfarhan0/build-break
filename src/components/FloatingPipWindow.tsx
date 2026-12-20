"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, Square } from "lucide-react";
import { formatTimestamp } from "@/lib/format";
import { languageLabel } from "@/lib/languages";

export interface PipTranscriptLine {
  turnOrder: number;
  speakerId: string;
  text: string;
  isFinal: boolean;
}

export function FloatingPipWindow({
  pipWindow,
  startedAt,
  wordCount,
  languageCode,
  lines,
  onStop,
  onFocusMain,
}: {
  pipWindow: Window | null;
  startedAt: number;
  wordCount: number;
  languageCode: string;
  lines: PipTranscriptLine[];
  onStop: () => void;
  onFocusMain: () => void;
}) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [expanded, setExpanded] = useState(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pipWindow) return;
    const doc = pipWindow.document;
    doc.title = "kefi — live captions";

    const styleId = "kefi-pip-reset";
    if (!doc.getElementById(styleId)) {
      const style = doc.createElement("style");
      style.id = styleId;
      style.textContent = `
        *, *::before, *::after { box-sizing: border-box; }
        html, body {
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
          background: #131315;
          color: #F1F1EF;
          color-scheme: dark;
        }
        .kefi-pip-scroll {
          scrollbar-width: thin;
          scrollbar-color: #2B2B30 transparent;
        }
        .kefi-pip-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .kefi-pip-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .kefi-pip-scroll::-webkit-scrollbar-thumb {
          background: #2B2B30;
          border-radius: 999px;
        }
        .kefi-pip-scroll::-webkit-scrollbar-thumb:hover {
          background: #3F3F46;
        }
      `;
      doc.head.appendChild(style);
    }

    const id = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 500);
    return () => clearInterval(id);
  }, [pipWindow, startedAt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const toggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    if (pipWindow) {
      try {
        pipWindow.resizeTo(460, next ? 260 : 136);
      } catch {
        // Browser may disallow resizing in some modes.
      }
    }
  };

  if (!pipWindow) return null;

  return createPortal(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "12px 14px",
        background: "#131315",
        color: "#F1F1EF",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {/* Top bar — pure kefi wordmark, timer, language pill */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingBottom: 8,
          borderBottom: "1px solid #2B2B30",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: "-0.04em" }}>
            kefi
          </span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              padding: "2px 7px",
              borderRadius: 999,
              background: "#182C28",
              color: "#6FD1BD",
            }}
          >
            {languageLabel(languageCode)}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#EF4444",
              display: "inline-block",
            }}
          />
          <span
            style={{
              fontFamily: "ui-monospace, SFMono-Regular, monospace",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {formatTimestamp(elapsedMs)}
          </span>
        </div>
      </div>

      {/* Scrollable live captions */}
      {expanded && (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginTop: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 6,
              fontSize: 10,
              color: "#9E9EA7",
              flexShrink: 0,
            }}
          >
            <span style={{ color: "#6FD1BD", fontWeight: 600, letterSpacing: "0.06em" }}>
              LIVE CAPTIONS
            </span>
            <span>{wordCount.toLocaleString()} words</span>
          </div>

          <div
            ref={scrollRef}
            className="kefi-pip-scroll"
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
              fontSize: 13,
              lineHeight: 1.45,
              paddingRight: 6,
            }}
          >
            {lines.length === 0 ? (
              <span style={{ color: "#9E9EA7", fontStyle: "italic" }}>
                Listening to tab + mic audio in real time...
              </span>
            ) : (
              lines.slice(-16).map((line) => (
                <p
                  key={`${line.turnOrder}`}
                  style={{
                    margin: "0 0 6px 0",
                    color: line.isFinal ? "#F1F1EF" : "#9E9EA7",
                    fontStyle: line.isFinal ? "normal" : "italic",
                    overflowWrap: "anywhere",
                  }}
                >
                  <strong style={{ color: "#6FD1BD", fontWeight: 600 }}>
                    Speaker {line.speakerId}:{" "}
                  </strong>
                  {line.text}
                </p>
              ))
            )}
          </div>
        </div>
      )}

      {/* Footer controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingTop: 8,
          marginTop: "auto",
          borderTop: "1px solid #2B2B30",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onStop}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            background: "#DC2626",
            color: "#FFFFFF",
            border: "none",
            borderRadius: 8,
            padding: "5px 10px",
            fontSize: 11.5,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <Square size={10} fill="currentColor" />
          Stop &amp; Summarize
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={toggleExpand}
            aria-label={expanded ? "Collapse captions" : "Expand captions"}
            style={{
              background: "transparent",
              border: "none",
              color: "#6FD1BD",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              padding: 2,
            }}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            type="button"
            onClick={onFocusMain}
            style={{
              background: "transparent",
              border: "none",
              color: "#6FD1BD",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Open kefi
          </button>
        </div>
      </div>
    </div>,
    pipWindow.document.body,
  );
}
