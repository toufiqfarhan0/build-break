import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { actionItemValidator } from "./schema";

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

export const saveSummaryInternal = internalMutation({
  args: {
    meetingId: v.id("meetings"),
    summary: v.string(),
    actionItems: v.array(actionItemValidator),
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
        summaryStatus: args.summaryStatus,
        summaryError: args.summaryError,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("notes", {
        meetingId: args.meetingId,
        mine: "",
        summary: args.summary,
        actionItems: args.actionItems,
        summaryStatus: args.summaryStatus,
        summaryError: args.summaryError,
        updatedAt: now,
      });
    }
    await ctx.db.patch(args.meetingId, { updatedAt: now });
  },
});
