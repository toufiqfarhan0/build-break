"use client";

import {
  AudioWaveform,
  FilePlus2,
  Loader2,
  MonitorUp,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import type { MeetingSource, MeetingStatus, Speaker } from "@/lib/types";
import { dateGroupLabel, formatDuration, formatSpeakersChip } from "@/lib/format";
import { FolderBadgeIcon } from "./MarkdownBlock";
import type { FolderItem } from "./Sidebar";

export interface MeetingSummaryRow {
  _id: Id<"meetings">;
  title: string;
  folderId?: Id<"folders">;
  source: MeetingSource;
  status: MeetingStatus;
  durationMs?: number;
  speakers: Speaker[];
  startedAt: number;
  updatedAt: number;
  trashedAt?: number;
  preview: string;
  hasSummary: boolean;
  hasTranscript: boolean;
}

function StatusBadge({ status }: { status: MeetingStatus }) {
  if (status === "recording") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-status-live/15 px-2 py-0.5 text-[11px] font-medium text-status-live">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-live" />
        Recording
      </span>
    );
  }
  if (status === "transcribing" || status === "summarizing" || status === "uploading") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
        <Loader2 className="h-3 w-3 animate-spin" />
        {status === "summarizing" ? "Summarizing" : "Transcribing"}
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger">
        Error
      </span>
    );
  }
  return null;
}

export function MeetingsHome({
  heading,
  meetings,
  folders,
  isTrash = false,
  isFolder = false,
  isLoading,
  isRecording,
  onSelectMeeting,
  onStartTabRecording,
  onOpenUpload,
  onCreateNote,
  onLoadSamples,
  onRestoreMeeting,
  onDeleteForever,
}: {
  heading: string;
  meetings: MeetingSummaryRow[];
  folders: FolderItem[];
  isTrash?: boolean;
  isFolder?: boolean;
  isLoading: boolean;
  isRecording: boolean;
  onSelectMeeting: (id: Id<"meetings">) => void;
  onStartTabRecording: () => void;
  onOpenUpload: () => void;
  onCreateNote: () => void;
  onLoadSamples: () => Promise<void>;
  onRestoreMeeting: (id: Id<"meetings">) => Promise<void>;
  onDeleteForever: (id: Id<"meetings">) => Promise<void>;
}) {
  const folderById = new Map(folders.map((f) => [f._id, f]));

  // Group meetings by day
  const groups = new Map<string, MeetingSummaryRow[]>();
  for (const m of meetings) {
    const label = dateGroupLabel(m.startedAt);
    const list = groups.get(label) ?? [];
    list.push(m);
    groups.set(label, list);
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-8 py-8">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {heading}
          </h1>
          <p className="mt-1 max-w-lg text-[13px] whitespace-nowrap text-muted">
            {isTrash
              ? "Restore deleted meetings or remove them permanently."
              : "Record tab + mic audio, upload files, or jot notes — no bot joins."}
          </p>
        </div>

        {!isTrash && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={onStartTabRecording}
              disabled={isRecording}
              title="Capture audio from a YouTube, Google Meet, or Zoom browser tab mixed with your mic"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-ink transition-all hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
            >
              <MonitorUp className="h-3.5 w-3.5" />
              <span>{isRecording ? "Recording..." : "Record"}</span>
            </button>
            <button
              onClick={onOpenUpload}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-float px-3 text-[13px] font-medium text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-card"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload audio</span>
            </button>
            <button
              onClick={onCreateNote}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-float px-3 text-[13px] font-medium text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-card"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>New note</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading meetings...
        </div>
      ) : meetings.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-card/50 p-10 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <AudioWaveform className="h-5 w-5" />
          </div>
          <h2 className="text-[15px] font-semibold text-ink">
            {isTrash
              ? "Trash is empty"
              : isFolder
                ? "No meetings in this folder"
                : "No meetings yet"}
          </h2>
          <p className="mt-1 max-w-sm text-[13px] text-muted">
            {isTrash
              ? "Deleted meetings show up here until you remove them forever."
              : isFolder
                ? "Move a meeting into this folder, record live, or upload an audio file."
                : "Start a live recording with AssemblyAI streaming, upload an MP3/M4A/WAV, or explore with sample meetings."}
          </p>
          {!isTrash && !isFolder && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => void onLoadSamples()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-float px-3 text-[13px] font-medium text-ink shadow-[var(--shadow-soft)] hover:bg-card"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Load sample meetings</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 space-y-6 overflow-y-auto pr-1 pb-16">
          {Array.from(groups.entries()).map(([label, items]) => (
            <section key={label}>
              <h2 className="mb-2 px-2 text-[11px] font-medium tracking-wide text-muted uppercase">
                {label}
              </h2>
              <div className="divide-y divide-line/60 overflow-hidden rounded-xl border border-line bg-float shadow-[var(--shadow-soft)]">
                {items.map((meeting) => {
                  const folder = meeting.folderId
                    ? folderById.get(meeting.folderId)
                    : undefined;
                  const duration = formatDuration(meeting.durationMs);
                  return (
                    <div
                      key={meeting._id}
                      className="group flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-[var(--row-hover)]"
                    >
                      {isTrash ? (
                        <div className="min-w-0 flex-1 text-left">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[14px] font-medium text-ink">
                              {meeting.title}
                            </span>
                            <StatusBadge status={meeting.status} />
                          </div>
                          {meeting.preview ? (
                            <p className="mt-0.5 truncate text-[12.5px] text-muted">
                              {meeting.preview}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[12.5px] text-muted/75">
                              {meeting.source === "note"
                                ? "Empty note"
                                : "No transcript captured yet"}
                            </p>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => onSelectMeeting(meeting._id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[14px] font-medium text-ink">
                              {meeting.title}
                            </span>
                            <StatusBadge status={meeting.status} />
                            {meeting.hasSummary && meeting.status === "ready" && (
                              <span className="rounded-full bg-card px-1.5 py-0.5 text-[10.5px] text-muted">
                                Summary
                              </span>
                            )}
                          </div>
                          {meeting.preview ? (
                            <p className="mt-0.5 truncate text-[12.5px] text-muted">
                              {meeting.preview}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[12.5px] text-muted/75">
                              {meeting.source === "note"
                                ? "Empty note"
                                : "No transcript captured yet"}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-muted">
                            {duration && <span>{duration}</span>}
                            {meeting.speakers.length > 0 && (
                              <span>{formatSpeakersChip(meeting.speakers)}</span>
                            )}
                            {folder && (
                              <span className="inline-flex items-center gap-1">
                                <FolderBadgeIcon
                                  icon={folder.icon}
                                  color={folder.color}
                                  className="h-3 w-3"
                                />
                                {folder.name}
                              </span>
                            )}
                          </div>
                        </button>
                      )}

                      {isTrash && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => void onRestoreMeeting(meeting._id)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-float px-2.5 text-[12px] font-medium text-ink hover:bg-card"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restore
                          </button>
                          <button
                            onClick={() => void onDeleteForever(meeting._id)}
                            aria-label="Delete permanently"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
