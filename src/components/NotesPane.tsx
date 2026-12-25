"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";

export function NotesPane({
  initialValue,
  canSummarize,
  isSummarizing,
  onSave,
  onGenerateSummary,
}: {
  initialValue: string;
  canSummarize: boolean;
  isSummarizing: boolean;
  onSave: (value: string) => Promise<void>;
  onGenerateSummary: () => Promise<void>;
}) {
  const [value, setValue] = useState(initialValue);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const dirtyRef = useRef(false);
  const valueRef = useRef(initialValue);
  const onSaveRef = useRef(onSave);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  // Sync remote/cross-tab changes whenever there are no local unsaved edits.
  useEffect(() => {
    if (!dirtyRef.current && initialValue !== valueRef.current) {
      valueRef.current = initialValue;
      setValue(initialValue);
    }
  }, [initialValue]);

  const flushSave = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!dirtyRef.current) return;
    const text = valueRef.current;
    const reqId = ++seqRef.current;
    setSaveState("saving");
    try {
      await onSaveRef.current(text);
      if (seqRef.current === reqId) {
        dirtyRef.current = false;
        setSaveState("saved");
      }
    } catch {
      if (seqRef.current === reqId) {
        setSaveState("error");
      }
    }
  }, []);

  // Flush pending edits when switching tabs or unmounting so keystrokes are never lost.
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (dirtyRef.current) {
        void onSaveRef.current(valueRef.current).catch(() => {});
      }
    };
  }, []);

  const handleChange = (next: string) => {
    valueRef.current = next;
    dirtyRef.current = true;
    setValue(next);
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      void flushSave();
    }, 450);
  };

  const handleEnhance = async () => {
    await flushSave();
    await onGenerateSummary();
  };

  return (
    <div className="flex flex-col space-y-3 pb-16">
      <div className="flex items-center justify-between text-[12px] text-muted">
        <span>
          {saveState === "saving" ? (
            <span className="inline-flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin" /> Saving...
            </span>
          ) : saveState === "saved" ? (
            <span className="inline-flex items-center gap-1 text-status-live">
              <Check className="h-3 w-3" /> Saved
            </span>
          ) : saveState === "error" ? (
            <span className="text-danger">Save failed — keep editing to retry</span>
          ) : (
            "Write rough notes — Kefi weaves them into your AI summary."
          )}
        </span>

        <button
          onClick={() => void handleEnhance()}
          disabled={(!canSummarize && !value.trim()) || isSummarizing}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 text-[12px] font-medium text-accent transition-opacity hover:opacity-90 disabled:opacity-45"
        >
          {isSummarizing ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Sparkles className="h-3 w-3" />
          )}
          <span>{isSummarizing ? "Writing summary..." : "Enhance with AI"}</span>
        </button>
      </div>

      <textarea
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={
          "Jot down key takeaways, questions, or decisions...\n\n- Topics to follow up\n- Owners and deadlines"
        }
        rows={16}
        maxLength={50_000}
        className="w-full resize-y rounded-xl border border-line bg-float p-5 text-[14px] leading-relaxed text-ink shadow-[var(--shadow-soft)] outline-none placeholder:text-muted/70 focus:border-accent/60"
      />
    </div>
  );
}
