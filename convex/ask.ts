import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { citationValidator } from "./schema";
import type { Id } from "./_generated/dataModel";

const scopeTypeValidator = v.union(
  v.literal("meeting"),
  v.literal("folder"),
  v.literal("all"),
);

export const listMessages = query({
  args: {
    scopeType: scopeTypeValidator,
    scopeId: v.string(),
  },
  handler: async (ctx, args) => {
    return ctx.db
      .query("askMessages")
      .withIndex("by_scope", (q) =>
        q.eq("scopeType", args.scopeType).eq("scopeId", args.scopeId),
      )
      .order("asc")
      .collect();
  },
});

export const addMessageInternal = internalMutation({
  args: {
    scopeType: scopeTypeValidator,
    scopeId: v.string(),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    citations: v.array(citationValidator),
  },
  handler: async (ctx, args) => {
    return ctx.db.insert("askMessages", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const clearThread = mutation({
  args: {
    scopeType: scopeTypeValidator,
    scopeId: v.string(),
  },
  handler: async (ctx, args) => {
    const msgs = await ctx.db
      .query("askMessages")
      .withIndex("by_scope", (q) =>
        q.eq("scopeType", args.scopeType).eq("scopeId", args.scopeId),
      )
      .collect();
    for (const msg of msgs) {
      await ctx.db.delete(msg._id);
    }
  },
});

export const gatherContextInternal = internalQuery({
  args: {
    scopeType: scopeTypeValidator,
    scopeId: v.string(),
    question: v.string(),
  },
  handler: async (ctx, args) => {
    // Load meetings strictly by scope and recency (updatedAt desc).
    const scopedMeetings =
      args.scopeType === "meeting"
        ? (() => {
            const id = ctx.db.normalizeId("meetings", args.scopeId);
            return id ? ctx.db.get(id).then((m) => (m && !m.trashedAt ? [m] : [])) : Promise.resolve([]);
          })()
        : args.scopeType === "folder"
          ? (() => {
              const folderId = ctx.db.normalizeId("folders", args.scopeId);
              if (!folderId) return Promise.resolve([]);
              return ctx.db
                .query("meetings")
                .withIndex("by_folder", (q) => q.eq("folderId", folderId))
                .order("desc")
                .take(16)
                .then((list) => list.filter((m) => !m.trashedAt));
            })()
          : ctx.db
              .query("meetings")
              .withIndex("by_updatedAt")
              .order("desc")
              .take(16)
              .then((list) => list.filter((m) => !m.trashedAt));

    const meetings = await scopedMeetings;
    if (meetings.length === 0) {
      return { meetingCount: 0, items: [] };
    }

    const segmentItems: Array<{
      meetingId: Id<"meetings">;
      meetingTitle: string;
      startMs?: number;
      speaker?: string;
      text: string;
    }> = [];

    const summaryItems: Array<{
      meetingId: Id<"meetings">;
      meetingTitle: string;
      startMs?: number;
      speaker?: string;
      text: string;
    }> = [];

    const seenSegIds = new Set<string>();

    // Per-meeting filtered full-text search prevents chatty/trashed/other-folder meetings from crowding out hits.
    for (const m of meetings.slice(0, 8)) {
      const speakerMap = new Map(m.speakers.map((sp) => [sp.id, sp.label]));
      const perMeetingLimit = args.scopeType === "meeting" ? 16 : 4;

      const hits = await ctx.db
        .query("transcriptSegments")
        .withSearchIndex("search_text", (idx) =>
          idx.search("text", args.question).eq("meetingId", m._id),
        )
        .take(perMeetingLimit);

      for (const seg of hits) {
        if (seenSegIds.has(seg._id)) continue;
        seenSegIds.add(seg._id);
        segmentItems.push({
          meetingId: m._id,
          meetingTitle: m.title,
          startMs: seg.startMs,
          speaker: speakerMap.get(seg.speakerId) ?? `Speaker ${seg.speakerId}`,
          text: seg.text,
        });
      }

      // Single-meeting fallback: include head + tail segments so late decisions are never missed.
      if (args.scopeType === "meeting") {
        const [head, tail] = await Promise.all([
          ctx.db
            .query("transcriptSegments")
            .withIndex("by_meeting", (q) => q.eq("meetingId", m._id))
            .order("asc")
            .take(6),
          ctx.db
            .query("transcriptSegments")
            .withIndex("by_meeting", (q) => q.eq("meetingId", m._id))
            .order("desc")
            .take(6),
        ]);
        for (const seg of [...head, ...tail.reverse()]) {
          if (seenSegIds.has(seg._id)) continue;
          seenSegIds.add(seg._id);
          segmentItems.push({
            meetingId: m._id,
            meetingTitle: m.title,
            startMs: seg.startMs,
            speaker: speakerMap.get(seg.speakerId) ?? `Speaker ${seg.speakerId}`,
            text: seg.text,
          });
        }
      }

      // Reserve dedicated budget for summaries & personal notes.
      const note = await ctx.db
        .query("notes")
        .withIndex("by_meeting", (q) => q.eq("meetingId", m._id))
        .first();
      if (note?.summary?.trim()) {
        summaryItems.push({
          meetingId: m._id,
          meetingTitle: m.title,
          text: `[Summary] ${note.summary.slice(0, 700)}`,
        });
      }
      if (note?.mine?.trim()) {
        summaryItems.push({
          meetingId: m._id,
          meetingTitle: m.title,
          text: `[Notes] ${note.mine.slice(0, 450)}`,
        });
      }
      if (m.contextText?.trim()) {
        summaryItems.push({
          meetingId: m._id,
          meetingTitle: m.title,
          text: `[Pre-read: ${m.contextTitle || m.contextUrl || "Imported page"}] ${m.contextText.slice(0, 650)}`,
        });
      }
    }

    // Interleave reserved summary budget (up to 10) + top matching segments (up to 22).
    const items = [
      ...segmentItems.slice(0, 22),
      ...summaryItems.slice(0, 10),
    ];

    return {
      meetingCount: meetings.length,
      items,
    };
  },
});
