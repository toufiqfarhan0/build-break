"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { ChevronDown, ChevronUp, FileAudio, Globe, Loader2, Upload, X } from "lucide-react";
import { EXTRA_LANGUAGES, FEATURED_LANGUAGES } from "@/lib/languages";

export function UploadModal({
  folderId,
  existingMeetingId,
  onClose,
  onUploaded,
}: {
  folderId?: Id<"folders">;
  existingMeetingId?: Id<"meetings">;
  onClose: () => void;
  onUploaded: (meetingId: Id<"meetings">) => void;
}) {
  const createMeeting = useMutation(api.meetings.create);
  const generateUploadUrl = useMutation(api.meetings.generateUploadUrl);
  const attachAudio = useMutation(api.meetings.attachAudio);
  const markFailed = useMutation(api.meetings.markFailed);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [languageCode, setLanguageCode] = useState("auto");
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const pickFile = (next: File | null) => {
    if (!next) return;
    setFile(next);
    setError(null);
    if (!title.trim()) {
      setTitle(next.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Pick an MP3, M4A, WAV, or WebM audio file first.");
      return;
    }

    setBusy(true);
    setError(null);

    let createdMeetingId: Id<"meetings"> | null = null;
    try {
      setStep("Preparing meeting...");
      const meetingId =
        existingMeetingId ??
        (await createMeeting({
          title: title.trim() || file.name.replace(/\.[^.]+$/, ""),
          folderId,
          source: "upload",
          status: "uploading",
          language: languageCode,
        }));
      if (!existingMeetingId) createdMeetingId = meetingId;

      setStep("Uploading audio to Convex File Storage...");
      const uploadUrl = await generateUploadUrl({});
      const uploadRes = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "audio/mpeg" },
        body: file,
      });
      if (!uploadRes.ok) {
        throw new Error(`Upload failed (${uploadRes.status}).`);
      }

      const { storageId } = (await uploadRes.json()) as {
        storageId: Id<"_storage">;
      };

      setStep("Queuing AssemblyAI transcription...");
      // attachAudio schedules transcription server-side so tab close never orphans the job.
      await attachAudio({
        id: meetingId,
        storageId,
        fileName: file.name,
        mimeType: file.type || "audio/mpeg",
      });

      onUploaded(meetingId);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Audio upload failed.";
      if (createdMeetingId) {
        void markFailed({ id: createdMeetingId, errorMessage: msg }).catch(() => {});
      }
      setError(msg);
      setBusy(false);
      setStep("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onClick={() => !busy && onClose()}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-float p-6 shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Upload audio</h2>
            <p className="text-[12px] text-muted">
              Stored in Convex · Transcribed with AssemblyAI
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            aria-label="Close upload modal"
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleUpload} className="space-y-4">
          {!existingMeetingId && (
            <div>
              <label className="mb-1 block text-[12px] font-medium text-written">
                Meeting title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekly design sync"
                className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-[13px] text-ink outline-none focus:border-accent"
              />
            </div>
          )}

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pickFile(e.dataTransfer.files?.[0] ?? null);
            }}
            onClick={() => inputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-card/60 px-4 py-8 text-center transition-colors hover:border-accent/50"
          >
            <input
              ref={inputRef}
              type="file"
              accept="audio/*,video/mp4,video/webm"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <>
                <FileAudio className="mb-2 h-6 w-6 text-accent" />
                <p className="text-[13px] font-medium text-ink">{file.name}</p>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {(file.size / (1024 * 1024)).toFixed(1)} MB · Click to change
                </p>
              </>
            ) : (
              <>
                <Upload className="mb-2 h-6 w-6 text-muted" />
                <p className="text-[13px] font-medium text-ink">
                  Drop an audio file here
                </p>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  MP3, M4A, WAV, OGG, or WebM
                </p>
              </>
            )}
          </div>

          {!existingMeetingId && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-written">
                  <Globe className="h-3.5 w-3.5 text-muted" />
                  Audio language
                </span>
                <span className="text-[11px] text-muted">
                  {languageCode === "auto" ? "Auto-detect" : languageCode.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FEATURED_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguageCode(lang.code)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                      languageCode === lang.code
                        ? "border-primary bg-primary text-primary-ink"
                        : "border-line bg-bg text-written hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowAllLanguages((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-dashed border-line-strong px-2.5 py-1 text-[11.5px] font-medium text-muted hover:text-ink"
                >
                  <span>{showAllLanguages ? "Less" : `+${EXTRA_LANGUAGES.length}`}</span>
                  {showAllLanguages ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
              {showAllLanguages && (
                <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-card/60 p-2">
                  {EXTRA_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguageCode(lang.code)}
                      className={`cursor-pointer rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        languageCode === lang.code
                          ? "border-primary bg-primary text-primary-ink"
                          : "border-line bg-float text-written hover:text-ink"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] text-danger">
              {error}
            </p>
          )}

          {step && (
            <p className="flex items-center gap-2 text-[12px] text-accent">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {step}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-8 rounded-lg px-3 text-[13px] text-muted hover:bg-card hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !file}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-ink hover:opacity-90 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Transcribe & summarize</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
