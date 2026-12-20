import type { Id } from "../../convex/_generated/dataModel";

export type FolderIconName =
  | "rocket"
  | "users"
  | "message"
  | "sparkles"
  | "folder"
  | "briefcase";

export type FolderColorName =
  | "violet"
  | "teal"
  | "amber"
  | "rose"
  | "blue"
  | "slate";

export type MeetingStatus =
  | "idle"
  | "recording"
  | "uploading"
  | "transcribing"
  | "summarizing"
  | "ready"
  | "error";

export type MeetingSource = "live" | "upload" | "note";

export interface Speaker {
  id: string;
  label: string;
}

export interface ActionItem {
  id: string;
  text: string;
  owner?: string;
  done: boolean;
}

export interface Citation {
  meetingId: Id<"meetings">;
  meetingTitle: string;
  startMs?: number;
  speaker?: string;
  excerpt: string;
}

export interface AskScope {
  type: "meeting" | "folder" | "all";
  id: string;
  label: string;
}

export interface CitationTarget {
  meetingId: Id<"meetings">;
  startMs?: number;
  excerpt?: string;
  seq: number;
}
