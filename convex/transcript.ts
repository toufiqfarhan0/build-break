import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

const MAX_TURN_TEXT_CHARS = 4_000;
const MAX_SPEAKER_ID_CHARS = 32;
const MAX_SPEAKERS_PER_MEETING = 32;
const MAX_SEGMENTS_PER_MEETING = 5_000;

async function ensureSpeaker(
  ctx: MutationCtx,
  meetingId: Id<"meetings">,
  speakerId: string,
) {
  const meeting = await ctx.db.get(meetingId);
  if (!meeting) return null;
  if (
    !meeting.speakers.some((s) => s.id === speakerId) &&
    meeting.speakers.length < MAX_SPEAKERS_PER_MEETING
  ) {
    await ctx.db.patch(meetingId, {
      speakers: [
        ...meeting.speakers,
        { id: speakerId, label: `Speaker ${speakerId}` },
      ],
      updatedAt: Date.now(),
    });
  } else {
    await ctx.db.patch(meetingId, { updatedAt: Date.now() });
  }
  return meeting;
}

export const listByMeeting = query({
  args: { meetingId: v.id("meetings") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("transcriptSegments")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .order("asc")
      .collect();
  },
});

export const listByMeetingInternal = internalQuery({
  args: { meetingId: v.id("meetings") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("transcriptSegments")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .order("asc")
      .collect();
  },
});

export const upsertTurn = mutation({
  args: {
    meetingId: v.id("meetings"),
    turnOrder: v.number(),
    speakerId: v.string(),
    text: v.string(),
    startMs: v.number(),
    endMs: v.number(),
    isFinal: v.boolean(),
  },
  handler: async (ctx, args) => {
    const trimmed = args.text.trim().slice(0, MAX_TURN_TEXT_CHARS);
    if (!trimmed) return null;
    const safeSpeakerId = args.speakerId.trim().slice(0, MAX_SPEAKER_ID_CHARS) || "A";

    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting || meeting.status !== "recording") return null;

    const existing = await ctx.db
      .query("transcriptSegments")
      .withIndex("by_meeting", (q) =>
        q.eq("meetingId", args.meetingId).eq("turnOrder", args.turnOrder),
      )
      .first();

    if (existing) {
      // Never let a late-arriving partial downgrade a finalized turn.
      if (existing.isFinal && !args.isFinal) {
        return existing._id;
      }
      await ctx.db.patch(existing._id, {
        speakerId: safeSpeakerId,
        text: trimmed,
        endMs: Math.max(existing.endMs, args.endMs),
        isFinal: args.isFinal,
      });
      await ensureSpeaker(ctx, args.meetingId, safeSpeakerId);
      return existing._id;
    }

    if (args.turnOrder < 0 || args.turnOrder >= MAX_SEGMENTS_PER_MEETING) {
      return null;
    }

    const id = await ctx.db.insert("transcriptSegments", {
      meetingId: args.meetingId,
      turnOrder: args.turnOrder,
      speakerId: safeSpeakerId,
      text: trimmed,
      startMs: args.startMs,
      endMs: args.endMs,
      isFinal: args.isFinal,
    });

    await ensureSpeaker(ctx, args.meetingId, safeSpeakerId);
    return id;
  },
});

export const replaceAllInternal = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    segments: v.array(
      v.object({
        turnOrder: v.number(),
        speakerId: v.string(),
        text: v.string(),
        startMs: v.number(),
        endMs: v.number(),
        isFinal: v.boolean(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const old = await ctx.db
      .query("transcriptSegments")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .collect();
    for (const seg of old) {
      await ctx.db.delete(seg._id);
    }

    for (const seg of args.segments) {
      await ctx.db.insert("transcriptSegments", {
        meetingId: args.meetingId,
        ...seg,
      });
    }
  },
});
