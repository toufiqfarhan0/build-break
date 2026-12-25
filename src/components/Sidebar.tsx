"use client";

import { useState } from "react";
import {
  FileText,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import type { FolderColorName, FolderIconName } from "@/lib/types";
import { FolderBadgeIcon } from "./MarkdownBlock";

export interface FolderItem {
  _id: Id<"folders">;
  name: string;
  icon: FolderIconName;
  color: FolderColorName;
  meetingCount: number;
}

const FOLDER_ICONS: FolderIconName[] = [
  "rocket",
  "users",
  "message",
  "sparkles",
  "briefcase",
  "folder",
];
const FOLDER_COLORS: FolderColorName[] = [
  "violet",
  "teal",
  "amber",
  "rose",
  "blue",
  "slate",
];

export function Sidebar({
  folders,
  activeView,
  selectedFolderId,
  darkMode,
  onToggleDark,
  onSelectMeetings,
  onSelectAsk,
  onSelectFolder,
  onSelectTrash,
  onOpenSearch,
  onCreateFolder,
  onDeleteFolder,
}: {
  folders: FolderItem[];
  activeView: "meetings" | "ask" | "folder" | "trash" | "meeting";
  selectedFolderId?: Id<"folders">;
  darkMode: boolean;
  onToggleDark: () => void;
  onSelectMeetings: () => void;
  onSelectAsk: () => void;
  onSelectFolder: (id: Id<"folders">) => void;
  onSelectTrash: () => void;
  onOpenSearch: () => void;
  onCreateFolder: (input: {
    name: string;
    icon: FolderIconName;
    color: FolderColorName;
  }) => Promise<void>;
  onDeleteFolder: (id: Id<"folders">) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    try {
      const idx = folders.length % FOLDER_ICONS.length;
      await onCreateFolder({
        name: trimmed,
        icon: FOLDER_ICONS[idx],
        color: FOLDER_COLORS[idx],
      });
      setName("");
      setAdding(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create folder.");
    }
  };

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-line bg-chrome select-none">
      {/* Brand wordmark (no logo icon) */}
      <div className="flex h-12 items-center justify-between px-4">
        <a
          href="/"
          className="font-display text-[17px] font-semibold tracking-[-0.04em] text-ink transition-opacity hover:opacity-75"
        >
          kefi
        </a>

        <button
          onClick={onToggleDark}
          aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-[var(--row-hover)] hover:text-ink"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      {/* Search button */}
      <div className="px-3 pb-3">
        <button
          onClick={onOpenSearch}
          className="flex w-full items-center justify-between rounded-lg border border-line bg-float px-2.5 py-1.5 text-[13px] text-muted shadow-[var(--shadow-soft)] transition-colors hover:border-muted/40 hover:text-ink"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </span>
          <kbd className="font-sans text-[11px] text-muted/80">⌘K</kbd>
        </button>
      </div>

      {/* Primary nav */}
      <nav className="space-y-0.5 px-2">
        <button
          onClick={onSelectMeetings}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
            activeView === "meetings"
              ? "bg-[var(--selected)] text-ink"
              : "text-written hover:bg-[var(--row-hover)] hover:text-ink"
          }`}
        >
          <FileText className="h-4 w-4 shrink-0 text-muted" />
          <span>Meetings</span>
        </button>

        <button
          onClick={onSelectAsk}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
            activeView === "ask"
              ? "bg-[var(--selected)] text-ink"
              : "text-written hover:bg-[var(--row-hover)] hover:text-ink"
          }`}
        >
          <MessageSquare className="h-4 w-4 shrink-0 text-muted" />
          <span>Ask</span>
        </button>
      </nav>

      {/* Workspace Folders */}
      <div className="mt-6 flex-1 overflow-y-auto px-2">
        <div className="mb-1.5 flex items-center justify-between px-2.5">
          <span className="text-[11px] font-medium text-muted">
            Your workspace
          </span>
          <button
            onClick={() => setAdding((v) => !v)}
            aria-label="New folder"
            className="flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-[var(--row-hover)] hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-0.5">
          {folders.map((folder) => {
            const isActive =
              activeView === "folder" && selectedFolderId === folder._id;
            return (
              <div
                key={folder._id}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors ${
                  isActive
                    ? "bg-[var(--selected)] text-ink"
                    : "text-written hover:bg-[var(--row-hover)] hover:text-ink"
                }`}
              >
                <button
                  onClick={() => onSelectFolder(folder._id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-[13px] font-medium"
                >
                  <FolderBadgeIcon icon={folder.icon} color={folder.color} />
                  <span className="truncate">{folder.name}</span>
                </button>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-muted group-hover:hidden">
                    {folder.meetingCount || ""}
                  </span>
                  <button
                    onClick={() => void onDeleteFolder(folder._id)}
                    aria-label={`Delete folder ${folder.name}`}
                    className="hidden rounded p-0.5 text-muted hover:text-danger group-hover:block"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {adding && (
          <form onSubmit={handleCreate} className="mt-2 px-1">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Folder name..."
              className="w-full rounded-lg border border-line bg-float px-2.5 py-1.5 text-[13px] text-ink outline-none focus:border-accent"
            />
            {error && <p className="mt-1 text-[11px] text-danger">{error}</p>}
            <div className="mt-1.5 flex items-center gap-1.5">
              <button
                type="submit"
                className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-ink hover:opacity-90"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setName("");
                  setError(null);
                }}
                className="rounded-md px-2 py-1 text-[11px] text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer: Trash & Partner badge */}
      <div className="border-t border-line/70 px-2 py-2.5">
        <button
          onClick={onSelectTrash}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
            activeView === "trash"
              ? "bg-[var(--selected)] text-ink"
              : "text-muted hover:bg-[var(--row-hover)] hover:text-ink"
          }`}
        >
          <Trash2 className="h-4 w-4 shrink-0" />
          <span>Trash</span>
        </button>
        <p className="mt-2 px-2.5 text-[10px] leading-tight text-muted/80">
          Convex · AssemblyAI · Firecrawl · Sentry
        </p>
      </div>
    </aside>
  );
}
