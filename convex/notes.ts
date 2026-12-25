import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  actionItemValidator,
  decisionValidator,
  droppedClaimValidator,
  verificationValidator,
} from "./schema";
import { STALE_GENERATING_MS } from "./lib/limits";
import { allowance, comeBack } from "./usage";

const MAX_NOTE_LENGTH = 50_000;

export const getByMeeting = query({
  args: { meetingId: v.id("meetings") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();
  },
});

export const getByMeetingInternal = internalQuery({
  args: { meetingId: v.id("meetings") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();
  },
});

export const saveMine = mutation({
  args: {
    meetingId: v.id("meetings"),
    mine: v.string(),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return;

    const now = Date.now();
    const safeMine = args.mine.slice(0, MAX_NOTE_LENGTH);
    const existing = await ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { mine: safeMine, updatedAt: now });
    } else {
      await ctx.db.insert("notes", {
        meetingId: args.meetingId,
        mine: safeMine,
        summary: "",
        actionItems: [],
        summaryStatus: "idle",
        updatedAt: now,
      });
    }
    await ctx.db.patch(args.meetingId, { updatedAt: now });
  },
});

export const toggleActionItem = mutation({
  args: {
    meetingId: v.id("meetings"),
    itemId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();
    if (!existing) return;

    const actionItems = existing.actionItems.map((item) =>
      item.id === args.itemId ? { ...item, done: !item.done } : item,
    );
    await ctx.db.patch(existing._id, { actionItems, updatedAt: Date.now() });
  },
});

/**
 * Atomically claims summary generation (prevents double-click races & stale deadlocks)
 * and consumes one daily rate-limit token in the same transaction.
 */
export const tryStartSummaryInternal = internalMutation({
  args: { meetingId: v.id("meetings") },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      return {
        ok: false as const,
        reason: "not_found" as const,
        message: "Meeting not found.",
      };
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();

    if (
      existing?.summaryStatus === "generating" &&
      now - (existing.summaryStartedAt ?? existing.updatedAt) < STALE_GENERATING_MS
    ) {
      return { ok: false as const, reason: "busy" as const, message: "" };
    }

    const limit = await allowance.limit(ctx, "summary");
    if (!limit.ok) {
      return {
        ok: false as const,
        reason: "rate_limited" as const,
        message: `Today's free demo limit for summaries has been reached. Try again ${comeBack(limit.retryAfter ?? 60_000)}.`,
      };
    }

    if (existing) {
      await ctx.db.patch(existing._id, {
        summaryStatus: "generating",
        summaryStartedAt: now,
        summaryError: undefined,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("notes", {
        meetingId: args.meetingId,
        mine: "",
        summary: "",
        actionItems: [],
        summaryStatus: "generating",
        summaryStartedAt: now,
        updatedAt: now,
      });
    }
    await ctx.db.patch(args.meetingId, { updatedAt: now });
    return { ok: true as const };
  },
});

/** Preserves existing summary, actionItems, decisions, and verification on regeneration failure. */
export const setSummaryErrorInternal = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    summaryError: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();
    if (!existing) return;
    await ctx.db.patch(existing._id, {
      summaryStatus: "error",
      summaryStartedAt: undefined,
      summaryError: args.summaryError.slice(0, 300),
      updatedAt: Date.now(),
    });
  },
});

export const saveSummaryInternal = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    summary: v.string(),
    actionItems: v.array(actionItemValidator),
    decisions: v.optional(v.array(decisionValidator)),
    droppedClaims: v.optional(v.array(droppedClaimValidator)),
    verification: v.optional(verificationValidator),
    summaryStatus: v.union(
      v.literal("idle"),
      v.literal("generating"),
      v.literal("ready"),
      v.literal("error"),
    ),
    summaryError: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return;

    const now = Date.now();
    const existing = await ctx.db
      .query("notes")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        summary: args.summary,
        actionItems: args.actionItems,
        decisions: args.decisions,
        droppedClaims: args.droppedClaims,
        verification: args.verification,
        summaryStatus: args.summaryStatus,
        summaryStartedAt: undefined,
        summaryError: args.summaryError,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("notes", {
        meetingId: args.meetingId,
        mine: "",
        summary: args.summary,
        actionItems: args.actionItems,
        decisions: args.decisions,
        droppedClaims: args.droppedClaims,
        verification: args.verification,
        summaryStatus: args.summaryStatus,
        summaryError: args.summaryError,
        updatedAt: now,
      });
    }
    await ctx.db.patch(args.meetingId, { updatedAt: now });
  },
});
