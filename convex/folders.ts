import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const folderIcon = v.union(
  v.literal("rocket"),
  v.literal("users"),
  v.literal("message"),
  v.literal("sparkles"),
  v.literal("folder"),
  v.literal("briefcase"),
);

const folderColor = v.union(
  v.literal("violet"),
  v.literal("teal"),
  v.literal("amber"),
  v.literal("rose"),
  v.literal("blue"),
  v.literal("slate"),
);

export const list = query({
  args: {},
  handler: async (ctx) => {
    const folders = await ctx.db
      .query("folders")
      .withIndex("by_createdAt")
      .order("asc")
      .collect();

    const meetings = await ctx.db.query("meetings").collect();
    const activeMeetings = meetings.filter((m) => !m.trashedAt);

    return folders.map((folder) => ({
      ...folder,
      meetingCount: activeMeetings.filter((m) => m.folderId === folder._id)
        .length,
    }));
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    icon: v.optional(folderIcon),
    color: v.optional(folderColor),
  },
  handler: async (ctx, args) => {
    const trimmed = args.name.trim();
    if (!trimmed) {
      throw new Error("Folder name cannot be empty.");
    }
    return ctx.db.insert("folders", {
      name: trimmed.slice(0, 60),
      icon: args.icon ?? "folder",
      color: args.color ?? "violet",
      createdAt: Date.now(),
    });
  },
});

export const rename = mutation({
  args: {
    id: v.id("folders"),
    name: v.string(),
    icon: v.optional(folderIcon),
    color: v.optional(folderColor),
  },
  handler: async (ctx, args) => {
    const trimmed = args.name.trim();
    if (!trimmed) {
      throw new Error("Folder name cannot be empty.");
    }
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Folder not found.");
    await ctx.db.patch(args.id, {
      name: trimmed.slice(0, 60),
      ...(args.icon ? { icon: args.icon } : {}),
      ...(args.color ? { color: args.color } : {}),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("folders") },
  handler: async (ctx, args) => {
    const meetings = await ctx.db
      .query("meetings")
      .withIndex("by_folder", (q) => q.eq("folderId", args.id))
      .collect();
    for (const meeting of meetings) {
      await ctx.db.patch(meeting._id, { folderId: undefined });
    }
    await ctx.db.delete(args.id);
  },
});
