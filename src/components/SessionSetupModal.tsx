"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Globe,
  MonitorUp,
  PictureInPicture2,
  X,
} from "lucide-react";
import { EXTRA_LANGUAGES, FEATURED_LANGUAGES } from "@/lib/languages";

export interface SessionConfig {
  title: string;
  languageCode: string;
  openPip: boolean;
}

export function SessionSetupModal({
  onClose,
  onStart,
}: {
  onClose: () => void;
  onStart: (config: SessionConfig) => void;
}) {
  const [title, setTitle] = useState("");
  const [languageCode, setLanguageCode] = useState("auto");
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const [openPip, setOpenPip] = useState(true);
  const [pipSupported, setPipSupported] = useState(false);

  useEffect(() => {
    setPipSupported(
      typeof window !== "undefined" && "documentPictureInPicture" in window,
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const userAgent =
    typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
  const isFirefox = userAgent.includes("firefox");
  const isSafari =
    userAgent.includes("safari") &&
    !userAgent.includes("chrome") &&
    !userAgent.includes("chromium");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart({
      title: title.trim(),
      languageCode,
      openPip: openPip && pipSupported,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-float p-6 shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">
              New live recording
            </h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Captures browser tab audio + mic via AssemblyAI Streaming v3.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session setup"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Meeting name */}
          <div className="space-y-1.5">
            <label
              htmlFor="session-title"
              className="block text-[12px] font-medium text-written"
            >
              Meeting title <span className="text-muted">(optional)</span>
            </label>
            <input
              id="session-title"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Product Weekly, Sprint Planning..."
              className="w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-[13px] text-ink outline-none placeholder:text-muted/70 focus:border-accent"
            />
          </div>

          {/* Language pills (Curie layout upgraded with all 32 AssemblyAI v3 languages) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-written">
                <Globe className="h-3.5 w-3.5 text-muted" />
                Meeting language
              </span>
              <span className="text-[11px] text-muted">
                {languageCode === "auto"
                  ? "Code-switches across 32 languages"
                  : `Steered to ${languageCode.toUpperCase()}`}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FEATURED_LANGUAGES.map((lang) => {
                const active = languageCode === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguageCode(lang.code)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-ink"
                        : "border-line bg-bg text-written hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowAllLanguages((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-line-strong bg-transparent px-3 py-1.5 text-[12px] font-medium text-muted transition-colors hover:border-accent hover:text-ink"
              >
                <span>
                  {showAllLanguages
                    ? "Fewer languages"
                    : `+${EXTRA_LANGUAGES.length} more`}
                </span>
                {showAllLanguages ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            </div>

            {showAllLanguages && (
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-card/60 p-2.5">
                {EXTRA_LANGUAGES.map((lang) => {
                  const active = languageCode === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguageCode(lang.code)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-ink"
                          : "border-line bg-float text-written hover:border-line-strong hover:text-ink"
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Floating PiP toggle */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-card/60 px-3.5 py-2.5">
            <span className="flex items-center gap-2.5">
              <PictureInPicture2 className="h-4 w-4 shrink-0 text-accent" />
              <span>
                <span className="block text-[12.5px] font-medium text-ink">
                  Float live captions over call tab
                </span>
                <span className="block text-[11px] text-muted">
                  {pipSupported
                    ? "Opens an always-on-top Picture-in-Picture window with live transcript."
                    : "Requires Chrome or Edge desktop."}
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={openPip && pipSupported}
              disabled={!pipSupported}
              onChange={(e) => setOpenPip(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
          </label>

          {/* Browser tip */}
          {isFirefox || isSafari ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11.5px] text-amber-800 dark:text-amber-200">
              {isFirefox ? "Firefox" : "Safari"} does not support capturing tab
              audio. Open kefi in <strong>Chrome</strong>, <strong>Edge</strong>
              , or <strong>Brave</strong> for digital tab audio.
            </p>
          ) : (
            <p className="text-[11.5px] text-muted">
              <strong className="font-medium text-written">Tip:</strong> In
              Chrome&apos;s share picker, select your YouTube, Meet, or Zoom tab
              and check{" "}
              <strong className="font-medium text-written">
                &ldquo;Also share tab audio&rdquo;
              </strong>
              .
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-lg px-3.5 text-[13px] font-medium text-muted hover:bg-card hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-ink transition-colors hover:bg-accent-hover active:scale-[0.98]"
            >
              <MonitorUp className="h-3.5 w-3.5" />
              <span>Start recording</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
