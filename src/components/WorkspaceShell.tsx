"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { ArrowLeft, MessageSquare, MonitorUp, PanelLeft } from "lucide-react";
import { AssemblyStreamClient } from "@/lib/audioStream";
import type {
  AskScope,
  CitationTarget,
  FolderColorName,
  FolderIconName,
} from "@/lib/types";
import { Sidebar, type FolderItem } from "./Sidebar";
import { MeetingsHome, type MeetingSummaryRow } from "./MeetingsHome";
import { MeetingView } from "./MeetingView";
import { AskPanel } from "./AskPanel";
import { SearchModal } from "./SearchModal";
import { UploadModal } from "./UploadModal";
import { LiveRecorderPill } from "./LiveRecorderPill";
import { SessionSetupModal, type SessionConfig } from "./SessionSetupModal";
import {
  FloatingPipWindow,
  type PipTranscriptLine,
} from "./FloatingPipWindow";

type ViewMode = "meetings" | "ask" | "folder" | "trash" | "meeting";

export function WorkspaceShell({
  initialMeetingId,
}: {
  initialMeetingId?: Id<"meetings">;
}) {
  const [view, setView] = useState<ViewMode>(
    initialMeetingId ? "meeting" : "meetings",
  );
  const [selectedFolderId, setSelectedFolderId] = useState<
    Id<"folders"> | undefined
  >(undefined);
  const [selectedMeetingId, setSelectedMeetingId] = useState<
    Id<"meetings"> | undefined
  >(initialMeetingId);
  const [rawUrlMeetingId, setRawUrlMeetingId] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startingRef = useRef(false);

  // Clean up any pending toast timer on unmount.
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Resolve deep links (?meeting=<id> or legacy /meetings/<id>) safely for static hosting.
  useEffect(() => {
    if (initialMeetingId || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("meeting")?.trim();
    const pathMatch = window.location.pathname.match(/^\/meetings\/([^/]+)\/?$/);
    let fromPath: string | null = null;
    if (pathMatch) {
      try {
        fromPath = decodeURIComponent(pathMatch[1]);
      } catch {
        setToastError("That meeting link is invalid or malformed.");
        window.history.replaceState(null, "", "/app/");
        return;
      }
    }
    const candidate = fromQuery || fromPath;
    if (candidate) {
      setRawUrlMeetingId(candidate);
    }
  }, [initialMeetingId]);

  const normalizedUrlMeetingId = useQuery(
    api.meetings.normalizeId,
    rawUrlMeetingId ? { rawId: rawUrlMeetingId } : "skip",
  );

  useEffect(() => {
    if (!rawUrlMeetingId || normalizedUrlMeetingId === undefined) return;
    if (normalizedUrlMeetingId) {
      setSelectedMeetingId(normalizedUrlMeetingId);
      setView("meeting");
    } else {
      setToastError("That meeting link is invalid or no longer exists.");
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToastError(null), 5500);
      window.history.replaceState(null, "", "/app/");
    }
    setRawUrlMeetingId(null);
  }, [rawUrlMeetingId, normalizedUrlMeetingId]);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  // Auto-collapse sidebar on narrow mobile viewports so meeting content stays readable.
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [uploadState, setUploadState] = useState<{
    open: boolean;
    meetingId?: Id<"meetings">;
  }>({ open: false });
  const [sessionModalOpen, setSessionModalOpen] = useState(false);

  const [floatingAsk, setFloatingAsk] = useState<AskScope | null>(null);
  const [citationTarget, setCitationTarget] = useState<CitationTarget | null>(
    null,
  );
  const [toastError, setToastError] = useState<string | null>(null);

  // Live recording + Document PiP state
  const streamRef = useRef<AssemblyStreamClient | null>(null);
  const pipRef = useRef<Window | null>(null);
  const stoppingRef = useRef(false);
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [pipSupported, setPipSupported] = useState(false);
  const [recording, setRecording] = useState<{
    meetingId: Id<"meetings">;
    startedAt: number;
    muted: boolean;
    level: number;
    statusLabel: string;
    languageCode: string;
    wordCount: number;
    lines: PipTranscriptLine[];
  } | null>(null);

  useEffect(() => {
    setPipSupported(
      typeof window !== "undefined" && "documentPictureInPicture" in window,
    );
  }, []);

  const folders = (useQuery(api.folders.list) ?? []) as FolderItem[];
  const meetingsRaw = useQuery(api.meetings.list, {
    folderId: view === "folder" ? selectedFolderId : undefined,
    includeTrashed: view === "trash",
  });
  const meetings = (meetingsRaw ?? []) as MeetingSummaryRow[];

  const createFolder = useMutation(api.folders.create);
  const deleteFolder = useMutation(api.folders.remove);
  const createMeeting = useMutation(api.meetings.create);
  const finishRecording = useMutation(api.meetings.finishRecording);
  const upsertTurn = useMutation(api.transcript.upsertTurn);
  const restoreMeeting = useMutation(api.meetings.restore);
  const removePermanently = useMutation(api.meetings.removePermanently);
  const loadSampleWorkspace = useMutation(api.seed.loadSampleWorkspace);

  const createStreamingToken = useAction(api.assemblyai.createStreamingToken);
  const generateSummary = useAction(api.assemblyai.generateSummary);

  // Hydrate dark mode preference
  useEffect(() => {
    const saved = window.localStorage.getItem("kefi-theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    const isDark = saved ? saved === "dark" : prefersDark;
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleDark = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("kefi-theme", next ? "dark" : "light");
      return next;
    });
  };

  // Global ⌘K / Ctrl+K shortcut for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setFloatingAsk(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openPipWindow = useCallback(async () => {
    if (
      typeof window === "undefined" ||
      !("documentPictureInPicture" in window)
    ) {
      return null;
    }
    if (pipRef.current) {
      try {
        pipRef.current.focus();
      } catch {
        // Ignore focus error on closing window.
      }
      return pipRef.current;
    }
    try {
      const pipApi = (
        window as Window & {
          documentPictureInPicture: {
            requestWindow: (opts: {
              width: number;
              height: number;
            }) => Promise<Window>;
          };
        }
      ).documentPictureInPicture;
      const win = await pipApi.requestWindow({ width: 460, height: 240 });
      win.document.documentElement.style.margin = "0";
      win.document.documentElement.style.padding = "0";
      win.document.documentElement.style.overflow = "hidden";
      win.document.documentElement.style.background = "#131315";
      win.document.body.style.margin = "0";
      win.document.body.style.padding = "0";
      win.document.body.style.overflow = "hidden";
      win.document.body.style.background = "#131315";
      pipRef.current = win;
      setPipWindow(win);
      win.addEventListener("pagehide", () => {
        pipRef.current = null;
        setPipWindow(null);
      });
      return win;
    } catch {
      return null;
    }
  }, []);

  const closePipWindow = useCallback(() => {
    if (pipRef.current) {
      try {
        pipRef.current.close();
      } catch {
        // Ignore already-closed window.
      }
      pipRef.current = null;
      setPipWindow(null);
    }
  }, []);

  // Clean up live stream & PiP window on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        void streamRef.current.stop();
      }
      if (pipRef.current) {
        try {
          pipRef.current.close();
        } catch {
          // Ignore already-closed window.
        }
      }
    };
  }, []);

  const openMeeting = useCallback((id: Id<"meetings">, startMs?: number) => {
    setSelectedMeetingId(id);
    setView("meeting");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/app/?meeting=${encodeURIComponent(id)}`);
    }
    if (startMs !== undefined) {
      setCitationTarget({ meetingId: id, startMs, seq: Date.now() });
    }
  }, []);

  const showError = useCallback((message: string) => {
    setToastError(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastError(null), 5500);
  }, []);

  const finishActiveRecording = useCallback(
    async (meetingId: Id<"meetings">, startedAt: number, reason?: string) => {
      if (stoppingRef.current) return;
      stoppingRef.current = true;
      try {
        if (streamRef.current) {
          await streamRef.current.stop();
          streamRef.current = null;
        }
        closePipWindow();
        setRecording(null);
        await finishRecording({
          id: meetingId,
          durationMs: Date.now() - startedAt,
        });
        if (reason) {
          showError(reason);
        }
        void generateSummary({ meetingId }).catch(() => {
          // User can also retry summary manually from the Summary tab.
        });
      } finally {
        stoppingRef.current = false;
      }
    },
    [closePipWindow, finishRecording, generateSummary, showError],
  );

  const handleStartRecording = async (config?: SessionConfig) => {
    if (recording || startingRef.current) return;
    startingRef.current = true;
    setToastError(null);
    setSessionModalOpen(false);

    const languageCode = config?.languageCode ?? "auto";
    const wantsPip = config?.openPip ?? false;
    const customTitle = config?.title?.trim();

    // Open Document PiP synchronously within the click gesture before any await.
    if (wantsPip) {
      void openPipWindow();
    }

    try {
      const tokenResult = await createStreamingToken({
        expiresInSeconds: 60,
      });

      const client = new AssemblyStreamClient();
      streamRef.current = client;

      const defaultTitle = `Live recording — ${new Date().toLocaleTimeString(
        "en-US",
        {
          hour: "numeric",
          minute: "2-digit",
        },
      )}`;

      const meetingId = await createMeeting({
        title: customTitle || defaultTitle,
        folderId: view === "folder" ? selectedFolderId : undefined,
        source: "live",
        status: "recording",
        language: languageCode,
      });

      const startedAt = Date.now();
      setRecording({
        meetingId,
        startedAt,
        muted: false,
        level: 0,
        statusLabel: "Pick tab...",
        languageCode,
        wordCount: 0,
        lines: [],
      });
      openMeeting(meetingId);

      try {
        await client.start({
          token: tokenResult.token,
          speechModel: tokenResult.speechModel,
          languageCode,
          captureTab: true,
          onOpen: (_sessionId, hasTabAudio) => {
            setRecording((prev) =>
              prev
                ? { ...prev, statusLabel: hasTabAudio ? "Tab + Mic" : "Live" }
                : null,
            );
          },
          onLevel: (level) => {
            setRecording((prev) => (prev ? { ...prev, level } : null));
          },
          onTurn: (turn) => {
            setRecording((prev) => {
              if (!prev) return null;
              const existingIdx = prev.lines.findIndex(
                (l) => l.turnOrder === turn.turnOrder,
              );
              const nextLine: PipTranscriptLine = {
                turnOrder: turn.turnOrder,
                speakerId: turn.speakerId,
                text: turn.text,
                isFinal: turn.isFinal,
              };
              const lines =
                existingIdx >= 0
                  ? prev.lines.map((l, i) => (i === existingIdx ? nextLine : l))
                  : [...prev.lines, nextLine].sort(
                      (a, b) => a.turnOrder - b.turnOrder,
                    );
              const wordCount = lines.reduce((sum, l) => {
                if (!l.isFinal) return sum;
                const trimmed = l.text.trim();
                return sum + (trimmed ? trimmed.split(/\s+/).length : 0);
              }, 0);
              return {
                ...prev,
                lines,
                wordCount,
                languageCode:
                  languageCode === "auto" && turn.languageCode
                    ? turn.languageCode
                    : prev.languageCode,
              };
            });

            void upsertTurn({
              meetingId,
              turnOrder: turn.turnOrder,
              speakerId: turn.speakerId,
              text: turn.text,
              startMs: turn.startMs,
              endMs: turn.endMs,
              isFinal: turn.isFinal,
            }).catch(() => {
              // Transient network hiccups will be overwritten by the next turn update.
            });
          },
          onWarning: (msg) => {
            showError(msg);
          },
          onError: (msg) => {
            showError(msg);
          },
          onShareEnded: () => {
            void finishActiveRecording(meetingId, startedAt);
          },
          onClose: (code, reason) => {
            const detail =
              code === 1000
                ? undefined
                : reason || `Live stream closed (${code}). Recording stopped.`;
            void finishActiveRecording(meetingId, startedAt, detail);
          },
        });
      } catch (startErr) {
        await finishActiveRecording(meetingId, startedAt).catch(() => {});
        throw startErr;
      }
    } catch (err) {
      if (streamRef.current) {
        await streamRef.current.stop();
        streamRef.current = null;
      }
      closePipWindow();
      setRecording(null);
      showError(
        err instanceof Error
          ? err.message
          : "Could not start live recording. Check microphone permissions and ASSEMBLYAI_API_KEY.",
      );
    } finally {
      startingRef.current = false;
    }
  };

  const handleStopRecording = async () => {
    if (!recording) return;
    await finishActiveRecording(recording.meetingId, recording.startedAt);
  };

  const handleToggleMute = () => {
    setRecording((prev) => {
      if (!prev) return null;
      const muted = !prev.muted;
      streamRef.current?.setMuted(muted);
      return { ...prev, muted };
    });
  };

  const handleCreateNote = async () => {
    const meetingId = await createMeeting({
      title: "Untitled meeting",
      folderId: view === "folder" ? selectedFolderId : undefined,
      source: "note",
      status: "idle",
    });
    openMeeting(meetingId);
  };

  const syncHomeUrl = useCallback(() => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/app/");
    }
  }, []);

  const handleCreateFolder = async (input: {
    name: string;
    icon: FolderIconName;
    color: FolderColorName;
  }) => {
    const id = await createFolder(input);
    setSelectedFolderId(id);
    setView("folder");
    syncHomeUrl();
  };

  const handleDeleteFolder = async (id: Id<"folders">) => {
    await deleteFolder({ id });
    if (selectedFolderId === id) {
      setSelectedFolderId(undefined);
      setView("meetings");
      syncHomeUrl();
    }
  };

  const selectedFolder = folders.find((f) => f._id === selectedFolderId);

  const mainHeading =
    view === "trash"
      ? "Trash"
      : view === "folder"
        ? selectedFolder?.name || "Folder"
        : "Meetings";

  const fullAskScope: AskScope =
    view === "folder" && selectedFolder
      ? {
          type: "folder",
          id: selectedFolder._id,
          label: selectedFolder.name,
        }
      : {
          type: "all",
          id: "all",
          label: "All meetings",
        };

  const closeSidebarOnMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-bg text-ink">
      {sidebarOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/35 md:hidden"
          />
          <div className="fixed inset-y-0 left-0 z-40 flex h-full md:static md:z-auto">
            <Sidebar
              folders={folders}
              activeView={view}
              selectedFolderId={selectedFolderId}
              darkMode={darkMode}
              onToggleDark={toggleDark}
              onSelectMeetings={() => {
                setSelectedFolderId(undefined);
                setView("meetings");
                syncHomeUrl();
                closeSidebarOnMobile();
              }}
              onSelectAsk={() => {
                setFloatingAsk(null);
                setView("ask");
                syncHomeUrl();
                closeSidebarOnMobile();
              }}
              onSelectFolder={(id) => {
                setSelectedFolderId(id);
                setView("folder");
                syncHomeUrl();
                closeSidebarOnMobile();
              }}
              onSelectTrash={() => {
                setView("trash");
                syncHomeUrl();
                closeSidebarOnMobile();
              }}
              onOpenSearch={() => {
                setSearchOpen(true);
                closeSidebarOnMobile();
              }}
              onCreateFolder={handleCreateFolder}
              onDeleteFolder={handleDeleteFolder}
            />
          </div>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-line/70 bg-bg px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle sidebar"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-[var(--row-hover)] hover:text-ink"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            {view === "meeting" && (
              <button
                onClick={() => {
                  setView("meetings");
                  syncHomeUrl();
                }}
                className="flex h-7 items-center gap-1 rounded-md px-2 text-[12.5px] text-muted hover:bg-[var(--row-hover)] hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Meetings</span>
              </button>
            )}

            <span className="truncate text-[13px] font-medium text-ink">
              {view === "meeting"
                ? ""
                : view === "ask"
                  ? "Ask"
                  : mainHeading}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {view !== "ask" && view !== "meeting" && (
              <button
                onClick={() => setFloatingAsk(fullAskScope)}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-muted hover:bg-[var(--row-hover)] hover:text-ink"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ask</span>
              </button>
            )}

            {!recording && view !== "meetings" && view !== "folder" && (
              <button
                onClick={() => setSessionModalOpen(true)}
                title="Capture audio from a YouTube, Google Meet, or Zoom browser tab mixed with your mic"
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 text-[12.5px] font-medium text-accent transition-opacity hover:opacity-85"
              >
                <MonitorUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Record</span>
              </button>
            )}
          </div>
        </header>

        {/* Main reading surface */}
        <main className="relative min-h-0 flex-1 overflow-hidden">
          {toastError && (
            <div className="absolute top-3 left-1/2 z-40 max-w-md -translate-x-1/2 rounded-xl border border-danger/30 bg-danger-soft px-4 py-2 text-[12.5px] text-danger shadow-[var(--shadow-soft)]">
              {toastError}
            </div>
          )}

          {(view === "meetings" || view === "folder" || view === "trash") && (
            <MeetingsHome
              heading={mainHeading}
              meetings={meetings}
              folders={folders}
              isTrash={view === "trash"}
              isFolder={view === "folder"}
              isLoading={meetingsRaw === undefined}
              isRecording={Boolean(recording)}
              onSelectMeeting={(id) => openMeeting(id)}
              onStartTabRecording={() => setSessionModalOpen(true)}
              onOpenUpload={() => setUploadState({ open: true })}
              onCreateNote={() => void handleCreateNote()}
              onLoadSamples={async () => {
                await loadSampleWorkspace({});
              }}
              onRestoreMeeting={async (id) => {
                await restoreMeeting({ id });
              }}
              onDeleteForever={async (id) => {
                await removePermanently({ id });
              }}
            />
          )}

          {view === "meeting" && selectedMeetingId && (
            <MeetingView
              key={selectedMeetingId}
              meetingId={selectedMeetingId}
              folders={folders}
              citationTarget={citationTarget}
              onOpenAsk={(scope) => setFloatingAsk(scope)}
              onOpenUploadForMeeting={(id) =>
                setUploadState({ open: true, meetingId: id })
              }
              onDeleted={() => {
                setSelectedMeetingId(undefined);
                setView("meetings");
              }}
            />
          )}

          {view === "ask" && (
            <AskPanel
              key={`${fullAskScope.type}:${fullAskScope.id}`}
              scope={fullAskScope}
              onToggleExpand={() => {
                setFloatingAsk(fullAskScope);
                setView("meetings");
              }}
              onJumpToCitation={(target) => {
                setCitationTarget(target);
                openMeeting(target.meetingId, target.startMs);
              }}
            />
          )}
        </main>
      </div>

      {/* Floating Ask panel */}
      {floatingAsk && (
        <AskPanel
          key={`float:${floatingAsk.type}:${floatingAsk.id}`}
          scope={floatingAsk}
          floating
          onClose={() => setFloatingAsk(null)}
          onToggleExpand={() => {
            setFloatingAsk(null);
            setView("ask");
          }}
          onJumpToCitation={(target) => {
            setCitationTarget(target);
            openMeeting(target.meetingId, target.startMs);
          }}
        />
      )}

      {/* Floating dark recording pill */}
      {recording && (
        <LiveRecorderPill
          startedAt={recording.startedAt}
          level={recording.level}
          muted={recording.muted}
          wordCount={recording.wordCount}
          languageCode={recording.languageCode}
          statusLabel={recording.statusLabel}
          pipSupported={pipSupported}
          pipOpen={Boolean(pipWindow)}
          onToggleMute={handleToggleMute}
          onTogglePip={() => void openPipWindow()}
          onStop={() => void handleStopRecording()}
          onOpenMeeting={() => openMeeting(recording.meetingId)}
        />
      )}

      {/* Always-on-top Document Picture-in-Picture window */}
      {recording && pipWindow && (
        <FloatingPipWindow
          pipWindow={pipWindow}
          startedAt={recording.startedAt}
          wordCount={recording.wordCount}
          languageCode={recording.languageCode}
          lines={recording.lines}
          onStop={() => void handleStopRecording()}
          onFocusMain={() => {
            if (typeof window !== "undefined") window.focus();
          }}
        />
      )}

      {/* Session Setup Modal (Curie language pills + PiP toggle) */}
      {sessionModalOpen && (
        <SessionSetupModal
          onClose={() => setSessionModalOpen(false)}
          onStart={(config) => void handleStartRecording(config)}
        />
      )}

      {/* Search Modal (⌘K) */}
      {searchOpen && (
        <SearchModal
          onClose={() => setSearchOpen(false)}
          onSelect={(meetingId, startMs) => openMeeting(meetingId, startMs)}
        />
      )}

      {/* Upload Audio Modal */}
      {uploadState.open && (
        <UploadModal
          folderId={view === "folder" ? selectedFolderId : undefined}
          existingMeetingId={uploadState.meetingId}
          onClose={() => setUploadState({ open: false })}
          onUploaded={(meetingId) => openMeeting(meetingId)}
        />
      )}
    </div>
  );
}
