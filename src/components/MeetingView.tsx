"use client";

import { useEffect, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  Calendar,
  Check,
  Link2,
  Loader2,
  MessageSquare,
  RotateCw,
  Share2,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  buildMeetingMarkdown,
  formatDateChip,
  formatSpeakersChip,
  friendlyErrorMessage,
} from "@/lib/format";
import { FolderBadgeIcon } from "./MarkdownBlock";
import { TranscriptPane } from "./TranscriptPane";
import { NotesPane } from "./NotesPane";
import { SummaryPane } from "./SummaryPane";
import { ImportUrlModal } from "./ImportUrlModal";
import type { FolderItem } from "./Sidebar";
import type { AskScope, CitationTarget } from "@/lib/types";

type TabId = "transcript" | "notes" | "summary";

export function MeetingView({
  meetingId,
  folders,
  citationTarget,
  onOpenAsk,
  onOpenUploadForMeeting,
  onDeleted,
}: {
  meetingId: Id<"meetings">;
  folders: FolderItem[];
  citationTarget?: CitationTarget | null;
  onOpenAsk: (scope: AskScope) => void;
  onOpenUploadForMeeting: (id: Id<"meetings">) => void;
  onDeleted: () => void;
}) {
  const meeting = useQuery(api.meetings.get, { id: meetingId });
  const segments = useQuery(api.transcript.listByMeeting, { meetingId }) ?? [];
  const note = useQuery(api.notes.getByMeeting, { meetingId });

  const renameMeeting = useMutation(api.meetings.rename);
  const setFolder = useMutation(api.meetings.setFolder);
  const renameSpeaker = useMutation(api.meetings.renameSpeaker);
  const clearContext = useMutation(api.meetings.clearContext);
  const trashMeeting = useMutation(api.meetings.trash);
  const saveMine = useMutation(api.notes.saveMine);
  const toggleActionItem = useMutation(api.notes.toggleActionItem);
  const generateSummary = useAction(api.assemblyai.generateSummary);
  const retryTranscription = useAction(api.assemblyai.transcribeUploadedAudio);

  const [tab, setTab] = useState<TabId>("transcript");
  const [userPickedTab, setUserPickedTab] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [highlightMs, setHighlightMs] = useState<number | undefined>(undefined);
  const [highlightSeq, setHighlightSeq] = useState<number | undefined>(undefined);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Sync title only when not actively editing so streaming updates never erase keystrokes.
  useEffect(() => {
    if (meeting && !isEditingTitle) {
      setTitleDraft(meeting.title);
    }
  }, [meeting?._id, meeting?.title, isEditingTitle]);

  useEffect(() => {
    if (meeting?.status === "recording" && !userPickedTab) {
      setTab("transcript");
    }
  }, [meeting?.status, userPickedTab]);

  // Default to Summary once loaded when a summary already exists and user hasn't picked a tab.
  useEffect(() => {
    if (userPickedTab || citationTarget?.meetingId === meetingId) return;
    if (meeting && note && meeting.status !== "recording") {
      if (note.summary.trim()) {
        setTab("summary");
      } else if (segments.length > 0) {
        setTab("transcript");
      } else {
        setTab("notes");
      }
    }
  }, [meeting, note, segments.length, userPickedTab, citationTarget, meetingId]);

  useEffect(() => {
    if (citationTarget && citationTarget.meetingId === meetingId) {
      setUserPickedTab(true);
      setTab("transcript");
      setHighlightMs(citationTarget.startMs);
      setHighlightSeq(citationTarget.seq);
    }
  }, [citationTarget, meetingId]);

  if (meeting === undefined) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading meeting...
      </div>
    );
  }

  if (meeting === null) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-sm font-medium text-ink">Meeting not found</p>
        <p className="mt-1 text-xs text-muted">
          It may have been moved to Trash or deleted.
        </p>
      </div>
    );
  }

  const canSummarize =
    segments.some((s) => s.text.trim().length > 0) ||
    Boolean(note?.mine?.trim()) ||
    Boolean(meeting.contextText?.trim());

  const handleCopyWatchLink = async () => {
    const url = `${window.location.origin}/app/?meeting=${encodeURIComponent(meetingId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1800);
    } catch {
      setActionError("Clipboard copy failed — copy the URL from your address bar.");
    }
  };

  const handleJumpToQuote = (startMs: number) => {
    setUserPickedTab(true);
    setTab("transcript");
    setHighlightMs(startMs);
    setHighlightSeq(Date.now());
  };

  const handleTitleBlur = async () => {
    setIsEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === meeting.title) {
      setTitleDraft(meeting.title);
      return;
    }
    try {
      await renameMeeting({ id: meetingId, title: trimmed });
    } catch (err) {
      setTitleDraft(meeting.title);
      setActionError(friendlyErrorMessage(err, "Could not rename meeting."));
    }
  };

  const handleGenerateSummary = async () => {
    setActionError(null);
    setUserPickedTab(true);
    setTab("summary");
    try {
      await generateSummary({ meetingId });
    } catch (err) {
      setActionError(
        friendlyErrorMessage(err, "Could not generate summary."),
      );
    }
  };

  const handleRetryTranscription = async () => {
    setActionError(null);
    try {
      await retryTranscription({ meetingId });
    } catch (err) {
      setActionError(
        friendlyErrorMessage(err, "Could not restart transcription."),
      );
    }
  };

  const getMarkdown = () =>
    buildMeetingMarkdown({
      title: meeting.title,
      startedAt: meeting.startedAt,
      speakers: meeting.speakers,
      summary: note?.summary,
      mine: note?.mine,
      decisions: note?.decisions,
      verification: note?.verification,
      actionItems: note?.actionItems,
      segments,
    });

  const handleCopyMarkdown = async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(getMarkdown());
      return true;
    } catch {
      setActionError("Clipboard copy failed — try Export instead.");
      return false;
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([getMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = meeting.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "meeting"}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleTrash = async () => {
    await trashMeeting({ id: meetingId });
    onDeleted();
  };

  const currentFolder = meeting.folder;

  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-4xl flex-col px-8 pt-8 pb-16">
      {/* Title */}
      <input
        value={titleDraft}
        onFocus={() => setIsEditingTitle(true)}
        onChange={(e) => setTitleDraft(e.target.value)}
        onBlur={() => void handleTitleBlur()}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        aria-label="Meeting title"
        className="w-full bg-transparent text-[28px] font-semibold tracking-tight text-ink outline-none placeholder:text-muted/60"
      />

      {/* Metadata chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-line bg-float px-2.5 text-[12px] font-medium text-written shadow-[var(--shadow-soft)]">
          <Calendar className="h-3.5 w-3.5 text-muted" />
          {formatDateChip(meeting.startedAt)}
        </span>

        <button
          onClick={() => {
            setUserPickedTab(true);
            setTab("transcript");
          }}
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-float px-2.5 text-[12px] font-medium text-written shadow-[var(--shadow-soft)] transition-colors hover:bg-card"
        >
          <Users className="h-3.5 w-3.5 text-muted" />
          {formatSpeakersChip(meeting.speakers)}
        </button>

        <div className="relative inline-flex h-7 items-center rounded-lg border border-line bg-float px-2 text-[12px] font-medium text-written shadow-[var(--shadow-soft)]">
          {currentFolder && (
            <FolderBadgeIcon
              icon={currentFolder.icon}
              color={currentFolder.color}
              className="mr-1.5 h-3.5 w-3.5"
            />
          )}
          <select
            aria-label="Meeting folder"
            value={meeting.folderId ?? ""}
            onChange={(e) =>
              void setFolder({
                id: meetingId,
                folderId: e.target.value
                  ? (e.target.value as Id<"folders">)
                  : undefined,
              })
            }
            className="cursor-pointer bg-transparent pr-2 text-[12px] font-medium text-written outline-none"
          >
            <option value="">No folder</option>
            {folders.map((f) => (
              <option key={f._id} value={f._id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => void handleCopyWatchLink()}
            title="Copy live watch link so another tab or person sees updates in real time"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-float px-2.5 text-[12px] font-medium text-written hover:bg-card"
          >
            {shareCopied ? (
              <Check className="h-3.5 w-3.5 text-status-live" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{shareCopied ? "Copied" : "Watch link"}</span>
          </button>

          <button
            onClick={() => setImportModalOpen(true)}
            title="Import a public doc, spec, or agenda URL via Firecrawl"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-float px-2.5 text-[12px] font-medium text-written hover:bg-card"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Link</span>
          </button>

          <button
            onClick={() => onOpenUploadForMeeting(meetingId)}
            title="Upload audio file for this meeting"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-line bg-float px-2.5 text-[12px] font-medium text-written hover:bg-card"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Audio</span>
          </button>

          <button
            onClick={() =>
              onOpenAsk({
                type: "meeting",
                id: meetingId,
                label: meeting.title,
              })
            }
            className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 text-[12px] font-medium text-accent hover:opacity-90"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Ask</span>
          </button>

          <button
            onClick={() => void handleTrash()}
            aria-label="Move meeting to trash"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Imported Firecrawl pre-read context chip */}
      {meeting.contextUrl && /^https?:\/\//i.test(meeting.contextUrl) && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-card/70 px-3 py-2 text-[12px]">
          <a
            href={meeting.contextUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 text-written hover:text-accent"
          >
            <Link2 className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="truncate font-medium">
              {meeting.contextTitle || meeting.contextUrl}
            </span>
            <span className="shrink-0 text-[11px] text-muted">
              Pre-read · Firecrawl{meeting.contextTruncated ? " (trimmed)" : ""}
            </span>
          </a>
          <button
            onClick={() => void clearContext({ id: meetingId })}
            aria-label="Remove imported pre-read link"
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted hover:bg-float hover:text-danger"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Audio player if stored in Convex */}
      {meeting.audioUrl && (
        <div className="mt-4 rounded-xl border border-line bg-card/70 px-3 py-2">
          <audio controls src={meeting.audioUrl} className="h-8 w-full" />
        </div>
      )}

      {/* Status error notice + retry for failed audio jobs (avoid duplicating SummaryPane error) */}
      {(meeting.errorMessage || (actionError && tab !== "summary")) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-danger-soft px-3.5 py-2 text-[12.5px] text-danger">
          <span>
            {friendlyErrorMessage(
              tab !== "summary" && actionError
                ? actionError
                : meeting.errorMessage,
            )}
          </span>
          {meeting.audioStorageId && meeting.status === "error" && (
            <button
              onClick={() => void handleRetryTranscription()}
              className="inline-flex items-center gap-1 rounded-md bg-float px-2 py-1 text-[11.5px] font-medium text-ink shadow-[var(--shadow-soft)] hover:bg-card"
            >
              <RotateCw className="h-3 w-3" />
              Retry transcription
            </button>
          )}
        </div>
      )}

      {/* Tabs: Transcript · My notes · Summary */}
      <div className="mt-6 flex items-center gap-6 border-b border-line">
        {(
          [
            { id: "transcript", label: "Transcript", count: segments.length },
            { id: "notes", label: "My notes" },
            { id: "summary", label: "Summary" },
          ] as Array<{ id: TabId; label: string; count?: number }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setUserPickedTab(true);
                setTab(item.id);
              }}
              className={`relative pb-2.5 text-[13.5px] font-medium transition-colors ${
                active ? "text-ink" : "text-muted hover:text-ink"
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <span className="ml-1.5 text-[11px] text-muted">
                  {item.count}
                </span>
              )}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-accent" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="mt-5">
        {tab === "transcript" && (
          <TranscriptPane
            segments={segments}
            speakers={meeting.speakers}
            status={meeting.status}
            highlightMs={highlightMs}
            highlightSeq={highlightSeq}
            onRenameSpeaker={async (speakerId, label) => {
              await renameSpeaker({ id: meetingId, speakerId, label });
            }}
          />
        )}

        {tab === "notes" && (
          <NotesPane
            initialValue={note?.mine ?? ""}
            canSummarize={canSummarize}
            isSummarizing={note?.summaryStatus === "generating"}
            onSave={async (mine) => {
              await saveMine({ meetingId, mine });
            }}
            onGenerateSummary={handleGenerateSummary}
          />
        )}

        {tab === "summary" && (
          <SummaryPane
            summary={note?.summary ?? ""}
            actionItems={note?.actionItems ?? []}
            decisions={note?.decisions ?? []}
            droppedClaims={note?.droppedClaims ?? []}
            verification={note?.verification}
            summaryStatus={note?.summaryStatus ?? "idle"}
            summaryError={
              actionError ??
              (note?.summaryError
                ? friendlyErrorMessage(note.summaryError)
                : undefined)
            }
            canSummarize={canSummarize}
            onGenerate={handleGenerateSummary}
            onToggleActionItem={async (itemId) => {
              await toggleActionItem({ meetingId, itemId });
            }}
            onJumpToQuote={handleJumpToQuote}
            onCopyMarkdown={handleCopyMarkdown}
            onDownloadMarkdown={handleDownloadMarkdown}
          />
        )}
      </div>

      {importModalOpen && (
        <ImportUrlModal
          meetingId={meetingId}
          onClose={() => setImportModalOpen(false)}
          onImported={() => {
            setActionError(null);
          }}
        />
      )}
      </div>
    </div>
  );
}
