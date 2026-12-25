import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { ConvexError, v } from "convex/values";
import { speakerValidator } from "./schema";
import { allowance, comeBack } from "./usage";

const MAX_AUDIO_BYTES = 250 * 1024 * 1024; // 250 MB safety cap

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
  "audio/x-flac",
  "video/mp4",
  "video/webm",
]);

const ALLOWED_LANGUAGES = new Set([
  "auto", "af", "ar", "ca", "da", "de", "en", "es", "et", "fa", "fi", "fr",
  "gl", "he", "hi", "it", "ja", "ko", "mr", "nl", "nn", "no", "pt", "ro",
  "ru", "sv", "tr", "ur", "vi", "xh", "yue", "zh", "zu",
]);

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[\u0000-\u001f\u007f-\u009f/\\]/g, "_").trim();
  return (cleaned || "audio").slice(0, 180);
}

export const list = query({
  args: {
    folderId: v.optional(v.id("folders")),
    includeTrashed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const base =
      !args.includeTrashed && args.folderId
        ? await ctx.db
            .query("meetings")
            .withIndex("by_folder", (q) => q.eq("folderId", args.folderId))
            .order("desc")
            .take(100)
        : await ctx.db
            .query("meetings")
            .withIndex("by_updatedAt")
            .order("desc")
            .take(100);

    const filtered = base.filter((m) =>
      args.includeTrashed ? Boolean(m.trashedAt) : !m.trashedAt,
    );

    const enriched = await Promise.all(
      filtered.map(async (meeting) => {
        const [note, firstSegment] = await Promise.all([
          ctx.db
            .query("notes")
            .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
            .first(),
          ctx.db
            .query("transcriptSegments")
            .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
            .first(),
        ]);

        const preview =
          firstSegment?.text ||
          note?.summary?.replace(/^#+\s*/gm, "").trim() ||
          note?.mine?.trim() ||
          "";

        return {
          ...meeting,
          preview: preview.slice(0, 140),
          hasSummary: Boolean(note?.summary?.trim()),
          hasTranscript: Boolean(firstSegment),
        };
      }),
    );

    return enriched;
  },
});

export const get = query({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) return null;

    const [folder, audioUrl] = await Promise.all([
      meeting.folderId ? ctx.db.get(meeting.folderId) : Promise.resolve(null),
      meeting.audioStorageId
        ? ctx.storage.getUrl(meeting.audioStorageId)
        : Promise.resolve(null),
    ]);

    return {
      ...meeting,
      folder,
      audioUrl,
    };
  },
});

/** Safe lookup for URL route params — returns null instead of throwing on invalid IDs. */
export const normalizeId = query({
  args: { rawId: v.string() },
  handler: async (ctx, args) => {
    return ctx.db.normalizeId("meetings", args.rawId);
  },
});

export const getInternal = internalQuery({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) return null;
    const audioUrl = meeting.audioStorageId
      ? await ctx.storage.getUrl(meeting.audioStorageId)
      : null;
    return { ...meeting, audioUrl };
  },
});

export const search = query({
  args: { queryText: v.string() },
  handler: async (ctx, args) => {
    const q = args.queryText.trim().slice(0, 200);
    if (!q) return [];

    const [titleMatches, segmentMatches, summaryMatches] = await Promise.all([
      ctx.db
        .query("meetings")
        .withSearchIndex("search_title", (idx) => idx.search("title", q))
        .take(20),
      ctx.db
        .query("transcriptSegments")
        .withSearchIndex("search_text", (idx) => idx.search("text", q))
        .take(60),
      ctx.db
        .query("notes")
        .withSearchIndex("search_summary", (idx) => idx.search("summary", q))
        .take(20),
    ]);

    const results = new Map<
      string,
      {
        meetingId: string;
        title: string;
        snippet: string;
        startMs?: number;
        updatedAt: number;
      }
    >();

    for (const m of titleMatches) {
      if (m.trashedAt) continue;
      results.set(m._id, {
        meetingId: m._id,
        title: m.title,
        snippet: "Matched meeting title",
        updatedAt: m.updatedAt,
      });
    }

    for (const seg of segmentMatches) {
      if (results.has(seg.meetingId)) continue;
      const m = await ctx.db.get(seg.meetingId);
      if (!m || m.trashedAt) continue;
      results.set(m._id, {
        meetingId: m._id,
        title: m.title,
        snippet: seg.text.slice(0, 140),
        startMs: seg.startMs,
        updatedAt: m.updatedAt,
      });
    }

    for (const note of summaryMatches) {
      if (results.has(note.meetingId)) continue;
      const m = await ctx.db.get(note.meetingId);
      if (!m || m.trashedAt) continue;
      results.set(m._id, {
        meetingId: m._id,
        title: m.title,
        snippet: note.summary.replace(/^#+\s*/gm, "").trim().slice(0, 140),
        updatedAt: m.updatedAt,
      });
    }

    return Array.from(results.values())
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 15);
  },
});

export const create = mutation({
  args: {
    title: v.optional(v.string()),
    folderId: v.optional(v.id("folders")),
    source: v.union(v.literal("live"), v.literal("upload"), v.literal("note")),
    status: v.optional(
      v.union(
        v.literal("idle"),
        v.literal("recording"),
        v.literal("uploading"),
        v.literal("transcribing"),
        v.literal("summarizing"),
        v.literal("ready"),
        v.literal("error"),
      ),
    ),
    language: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const safeTitle = (args.title?.trim() || "Untitled meeting").slice(0, 120);
    const requestedLang = args.language?.trim().toLowerCase() || "en";
    const safeLang = ALLOWED_LANGUAGES.has(requestedLang) ? requestedLang : "en";
    const meetingId = await ctx.db.insert("meetings", {
      title: safeTitle,
      folderId: args.folderId,
      source: args.source,
      status: args.status ?? (args.source === "live" ? "recording" : "idle"),
      language: safeLang,
      // Streaming diarization emits real speaker IDs ("A", "B", ...) dynamically.
      speakers: [],
      startedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("notes", {
      meetingId,
      mine: "",
      summary: "",
      actionItems: [],
      summaryStatus: "idle",
      updatedAt: now,
    });

    return meetingId;
  },
});

export const rename = mutation({
  args: {
    id: v.id("meetings"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    const trimmed = args.title.trim();
    await ctx.db.patch(args.id, {
      title: trimmed ? trimmed.slice(0, 120) : "Untitled meeting",
      updatedAt: Date.now(),
    });
  },
});

export const setFolder = mutation({
  args: {
    id: v.id("meetings"),
    folderId: v.optional(v.id("folders")),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    await ctx.db.patch(args.id, {
      folderId: args.folderId,
      updatedAt: Date.now(),
    });
  },
});

export const renameSpeaker = mutation({
  args: {
    id: v.id("meetings"),
    speakerId: v.string(),
    label: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) throw new Error("Meeting not found.");
    const trimmed = args.label.trim().slice(0, 40);
    if (!trimmed) return;
    const exists = meeting.speakers.some((s) => s.id === args.speakerId);
    const speakers = exists
      ? meeting.speakers.map((s) =>
          s.id === args.speakerId ? { ...s, label: trimmed } : s,
        )
      : [...meeting.speakers, { id: args.speakerId, label: trimmed }];
    await ctx.db.patch(args.id, { speakers, updatedAt: Date.now() });
  },
});

export const finishRecording = mutation({
  args: {
    id: v.id("meetings"),
    durationMs: v.number(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) return;
    await ctx.db.patch(args.id, {
      status: "ready",
      durationMs: Math.max(0, Math.round(args.durationMs)),
      updatedAt: Date.now(),
    });
  },
});

export const markFailed = mutation({
  args: {
    id: v.id("meetings"),
    errorMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) return;
    await ctx.db.patch(args.id, {
      status: "error",
      errorMessage: args.errorMessage.slice(0, 300),
      updatedAt: Date.now(),
    });
  },
});

export const setContextInternal = internalMutation({
  args: {
    id: v.id("meetings"),
    contextUrl: v.optional(v.string()),
    contextTitle: v.optional(v.string()),
    contextText: v.optional(v.string()),
    contextTruncated: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    await ctx.db.patch(args.id, {
      contextUrl: args.contextUrl,
      contextTitle: args.contextTitle,
      contextText: args.contextText,
      contextTruncated: args.contextTruncated,
      updatedAt: Date.now(),
    });
  },
});

export const clearContext = mutation({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    await ctx.db.patch(args.id, {
      contextUrl: undefined,
      contextTitle: undefined,
      contextText: undefined,
      contextTruncated: undefined,
      updatedAt: Date.now(),
    });
  },
});

export const setStatusInternal = internalMutation({
  args: {
    id: v.id("meetings"),
    status: v.union(
      v.literal("idle"),
      v.literal("recording"),
      v.literal("uploading"),
      v.literal("transcribing"),
      v.literal("summarizing"),
      v.literal("ready"),
      v.literal("error"),
    ),
    errorMessage: v.optional(v.string()),
    assemblyTranscriptId: v.optional(v.string()),
    durationMs: v.optional(v.number()),
    speakers: v.optional(v.array(speakerValidator)),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    const { id, ...patch } = args;
    await ctx.db.patch(id, {
      ...patch,
      updatedAt: Date.now(),
    });
  },
});

export const trash = mutation({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    await ctx.db.patch(args.id, { trashedAt: Date.now() });
  },
});

export const restore = mutation({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    await ctx.db.patch(args.id, { trashedAt: undefined });
  },
});

export const removePermanently = mutation({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) return;

    if (meeting.audioStorageId) {
      await ctx.storage.delete(meeting.audioStorageId);
    }

    const segments = await ctx.db
      .query("transcriptSegments")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.id))
      .collect();
    for (const seg of segments) await ctx.db.delete(seg._id);

    const notes = await ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.id))
      .collect();
    for (const n of notes) await ctx.db.delete(n._id);

    const askMsgs = await ctx.db
      .query("askMessages")
      .withIndex("by_scope", (q) =>
        q.eq("scopeType", "meeting").eq("scopeId", args.id),
      )
      .collect();
    for (const msg of askMsgs) await ctx.db.delete(msg._id);

    // Strip stale citations pointing to this deleted meeting in folder/all threads.
    const allAskMsgs = await ctx.db.query("askMessages").collect();
    for (const msg of allAskMsgs) {
      if (msg.citations.some((c) => c.meetingId === args.id)) {
        await ctx.db.patch(msg._id, {
          citations: msg.citations.filter((c) => c.meetingId !== args.id),
        });
      }
    }

    await ctx.db.delete(args.id);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const limit = await allowance.limit(ctx, "upload");
    if (!limit.ok) {
      throw new ConvexError(
        `Today's free demo limit for uploads has been reached. Try again ${comeBack(limit.retryAfter ?? 60_000)}.`,
      );
    }
    return ctx.storage.generateUploadUrl();
  },
});

export const tryStartTranscriptionInternal = internalMutation({
  args: { id: v.id("meetings") },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) {
      return { ok: false as const, reason: "not_found" as const, message: "Meeting not found." };
    }
    if (meeting.assemblyTranscriptId) {
      return { ok: false as const, reason: "already_started" as const, message: "" };
    }
    if (!meeting.audioStorageId) {
      await ctx.db.patch(args.id, {
        status: "error",
        errorMessage: "No audio file attached to this meeting.",
        updatedAt: Date.now(),
      });
      return { ok: false as const, reason: "no_audio" as const, message: "No audio file attached to this meeting." };
    }
    const limit = await allowance.limit(ctx, "transcribe");
    if (!limit.ok) {
      const msg = `Today's free demo limit for transcriptions has been reached. Try again ${comeBack(limit.retryAfter ?? 60_000)}.`;
      await ctx.db.patch(args.id, {
        status: "error",
        errorMessage: msg,
        updatedAt: Date.now(),
      });
      return { ok: false as const, reason: "rate_limited" as const, message: msg };
    }
    await ctx.db.patch(args.id, {
      status: "transcribing",
      errorMessage: undefined,
      updatedAt: Date.now(),
    });
    return { ok: true as const };
  },
});

export const attachAudio = mutation({
  args: {
    id: v.id("meetings"),
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.id);
    if (!meeting) {
      // Never delete an unverified storageId when the target meeting doesn't exist.
      throw new ConvexError("Meeting not found.");
    }

    const meta = await ctx.storage.getMetadata(args.storageId);
    if (!meta) {
      throw new ConvexError("Uploaded audio file was not found in storage.");
    }
    if (meta.size <= 0) {
      throw new ConvexError("Audio file is empty.");
    }
    if (meta.size > MAX_AUDIO_BYTES) {
      throw new ConvexError("Audio file exceeds the 250 MB limit.");
    }

    const rawMime = (meta.contentType || args.mimeType || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (!ALLOWED_AUDIO_MIMES.has(rawMime)) {
      throw new ConvexError(
        "Unsupported file type. Upload MP3, M4A, WAV, OGG, FLAC, or WebM.",
      );
    }

    // Refuse attaching a storage blob that already belongs to another meeting.
    const existingOwners = await ctx.db
      .query("meetings")
      .withIndex("by_updatedAt")
      .order("desc")
      .take(200);
    if (
      existingOwners.some(
        (m) => m._id !== args.id && m.audioStorageId === args.storageId,
      )
    ) {
      throw new ConvexError("That audio file is already attached to another meeting.");
    }

    // Delete replaced audio blob to prevent storage leaks.
    if (meeting.audioStorageId && meeting.audioStorageId !== args.storageId) {
      await ctx.storage.delete(meeting.audioStorageId);
    }

    await ctx.db.patch(args.id, {
      audioStorageId: args.storageId,
      audioFileName: sanitizeFileName(args.fileName),
      audioMimeType: rawMime,
      assemblyTranscriptId: undefined,
      status: "uploading",
      errorMessage: undefined,
      updatedAt: Date.now(),
    });

    // Schedule transcription server-side so tab close never orphans the job.
    // startTranscriptionJob atomically transitions status "uploading" -> "transcribing".
    await ctx.scheduler.runAfter(
      0,
      internal.assemblyai.transcribeUploadedAudioInternal,
      { meetingId: args.id },
    );
  },
});
