import { ConvexError } from "convex/values";
import type { FolderColorName, Speaker } from "./types";

export function formatTimestamp(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return "";
  const mins = Math.round(ms / 60_000);
  if (mins < 1) return `${Math.max(1, Math.round(ms / 1000))}s`;
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDateChip(timestamp: number, now = Date.now()): string {
  const d = new Date(timestamp);
  const n = new Date(now);
  const startOfToday = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  const startOfDate = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / 86_400_000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() !== n.getFullYear() ? { year: "numeric" } : {}),
  });
}

export function formatSpeakersChip(speakers: Speaker[]): string {
  if (speakers.length === 0) return "No speakers yet";
  const labels = speakers.map((s) => s.label).filter(Boolean);
  if (labels.length <= 2) return labels.join(", ");
  return `${labels.slice(0, 2).join(", ")} + ${labels.length - 2}`;
}

export function dateGroupLabel(timestamp: number, now = Date.now()): string {
  const chip = formatDateChip(timestamp, now);
  if (chip === "Today" || chip === "Yesterday") return chip;
  const d = new Date(timestamp);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

const SPEAKER_COLOR_CLASSES = [
  "text-teal-700 dark:text-teal-300",
  "text-amber-700 dark:text-amber-300",
  "text-sky-700 dark:text-sky-300",
  "text-rose-700 dark:text-rose-300",
  "text-emerald-700 dark:text-emerald-300",
  "text-slate-700 dark:text-slate-300",
];

export function speakerColorClass(speakerId: string): string {
  let hash = 0;
  for (let i = 0; i < speakerId.length; i += 1) {
    hash = (hash * 31 + speakerId.charCodeAt(i)) >>> 0;
  }
  return SPEAKER_COLOR_CLASSES[hash % SPEAKER_COLOR_CLASSES.length];
}

export const FOLDER_COLOR_CLASSES: Record<FolderColorName, string> = {
  violet: "text-teal-700 dark:text-teal-300",
  teal: "text-emerald-700 dark:text-emerald-300",
  amber: "text-amber-700 dark:text-amber-300",
  rose: "text-rose-700 dark:text-rose-300",
  blue: "text-sky-700 dark:text-sky-300",
  slate: "text-zinc-500 dark:text-zinc-400",
};

export function friendlyErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (err instanceof ConvexError && typeof err.data === "string" && err.data.trim()) {
    return err.data.trim().slice(0, 240);
  }
  const raw = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  if (!raw.trim()) return fallback;
  // Strip Convex client wrapper/stack traces so users see a concise message.
  const withoutPrefix = raw
    .replace(/^\[CONVEX[^\]]*\]\s*/i, "")
    .replace(/^\[Request ID:[^\]]*\]\s*/i, "")
    .replace(/^Server Error\s*/i, "")
    .replace(/^Uncaught (?:Convex)?Error:\s*/i, "");
  const beforeStack = withoutPrefix.split(/\s+at\s+\S+\s+\(/)[0].trim();
  const clean = beforeStack.replace(/\s*Called by client\s*$/i, "").trim();
  if (clean.includes("does not have access to this LLM Gateway model")) {
    return "This AssemblyAI account does not have access to the configured LLM Gateway model. Set ASSEMBLYAI_LLM_MODEL=qwen3.5-4b-32k-fast and retry.";
  }
  return clean.slice(0, 240) || fallback;
}

export function buildMeetingMarkdown(input: {
  title: string;
  startedAt: number;
  speakers: Speaker[];
  summary?: string;
  mine?: string;
  decisions?: Array<{
    text: string;
    quote: string;
    contextSnippet?: string;
    negationRisk?: boolean;
    speakerLabel?: string;
  }>;
  verification?: {
    mode: string;
    verifiedCount: number;
    totalProposed: number;
    droppedCount: number;
    negationWarningCount?: number;
  };
  actionItems?: Array<{
    text: string;
    owner?: string;
    done: boolean;
    quote?: string;
    quoteVerified?: boolean;
    contextSnippet?: string;
    negationRisk?: boolean;
  }>;
  segments: Array<{ speakerId: string; startMs: number; text: string }>;
}): string {
  const speakerMap = new Map(input.speakers.map((s) => [s.id, s.label]));
  const negCount = input.verification?.negationWarningCount ?? 0;
  const negSuffix = negCount > 0 ? `, ${negCount} negation check${negCount === 1 ? "" : "s"}` : "";
  const lines: string[] = [
    `# ${input.title}`,
    "",
    `**Date:** ${new Date(input.startedAt).toLocaleString("en-US")}`,
    ...(input.speakers.length > 0
      ? [`**Speakers:** ${input.speakers.map((s) => s.label).join(", ")}`]
      : []),
    ...(input.verification && input.verification.mode === "quote-checked"
      ? [
          `**Verification:** Checked by code — ${input.verification.verifiedCount} of ${input.verification.totalProposed} claims backed by verbatim quotes (${input.verification.droppedCount} blocked${negSuffix})`,
        ]
      : []),
    "",
  ];

  if (input.summary?.trim()) {
    lines.push("## Summary", "", input.summary.trim(), "");
  }

  if (input.decisions && input.decisions.length > 0) {
    lines.push("## Verified decisions", "");
    for (const dec of input.decisions) {
      const who = dec.speakerLabel ? ` (${dec.speakerLabel})` : "";
      const warn = dec.negationRisk ? " [check negation]" : "";
      const displayQuote =
        dec.negationRisk && dec.contextSnippet ? dec.contextSnippet : dec.quote;
      lines.push(`- ${dec.text}${warn} — _"${displayQuote}"_${who}`);
    }
    lines.push("");
  }

  if (input.actionItems && input.actionItems.length > 0) {
    lines.push("## Action items", "");
    for (const item of input.actionItems) {
      const box = item.done ? "x" : " ";
      const owner = item.owner ? ` _(${item.owner})_` : "";
      const tag = item.quoteVerified ? " [verified]" : "";
      const warn = item.negationRisk ? " [check negation]" : "";
      const displayQuote =
        item.negationRisk && item.contextSnippet
          ? ` — _"${item.contextSnippet}"_`
          : "";
      lines.push(`- [${box}] ${item.text}${owner}${tag}${warn}${displayQuote}`);
    }
    lines.push("");
  }

  if (input.mine?.trim()) {
    lines.push("## My notes", "", input.mine.trim(), "");
  }

  if (input.segments.length > 0) {
    lines.push("## Transcript", "");
    for (const seg of input.segments) {
      const who = speakerMap.get(seg.speakerId) ?? `Speaker ${seg.speakerId}`;
      lines.push(`- **[${formatTimestamp(seg.startMs)}] ${who}:** ${seg.text}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
