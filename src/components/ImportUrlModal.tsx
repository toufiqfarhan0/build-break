"use client";

import { useEffect, useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Globe, Loader2, X } from "lucide-react";
import { friendlyErrorMessage } from "@/lib/format";

function clientCheckUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") {
      return "Only public http:// or https:// links are allowed.";
    }
    return null;
  } catch {
    return "That doesn't look like a valid URL.";
  }
}

export function ImportUrlModal({
  meetingId,
  onClose,
  onImported,
}: {
  meetingId: Id<"meetings">;
  onClose: () => void;
  onImported: (info: { title: string; url: string }) => void;
}) {
  const importUrl = useAction(api.context.importUrl);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Paste a public http:// or https:// URL.");
      return;
    }
    const urlError = clientCheckUrl(trimmed);
    if (urlError) {
      setError(urlError);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await importUrl({ meetingId, url: trimmed });
      onImported({ title: res.title, url: res.url });
      onClose();
    } catch (err) {
      setError(friendlyErrorMessage(err, "Could not fetch that link."));
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={() => !busy && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-line bg-float p-6 shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">
              Import pre-read link
            </h2>
            <p className="mt-0.5 text-[12px] text-muted">
              Reads a public doc, spec, or agenda via Firecrawl to ground your summary and Ask answers.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close import link modal"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="context-url"
              className="block text-[12px] font-medium text-written"
            >
              Public URL
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-accent">
              <Globe className="h-4 w-4 shrink-0 text-muted" />
              <input
                id="context-url"
                autoFocus
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/meeting-agenda"
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted/70"
              />
            </div>
            <p className="text-[11px] text-muted">
              Private/local URLs and login-walled pages are rejected for safety.
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] text-danger">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="h-8 cursor-pointer rounded-lg px-3 text-[13px] text-muted hover:bg-card hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !url.trim()}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-ink hover:opacity-90 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{busy ? "Importing..." : "Import link"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
