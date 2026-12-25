import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const speakerValidator = v.object({
  id: v.string(),
  label: v.string(),
});

export const quoteSourceValidator = v.union(
  v.literal("transcript"),
  v.literal("notes"),
);

export const actionItemValidator = v.object({
  id: v.string(),
  text: v.string(),
  owner: v.optional(v.string()),
  done: v.boolean(),
  quote: v.optional(v.string()),
  quoteVerified: v.optional(v.boolean()),
  contextSnippet: v.optional(v.string()),
  negationRisk: v.optional(v.boolean()),
  startMs: v.optional(v.number()),
  speakerLabel: v.optional(v.string()),
  source: v.optional(quoteSourceValidator),
});

export const decisionValidator = v.object({
  id: v.string(),
  text: v.string(),
  quote: v.string(),
  quoteVerified: v.boolean(),
  contextSnippet: v.optional(v.string()),
  negationRisk: v.optional(v.boolean()),
  startMs: v.optional(v.number()),
  speakerLabel: v.optional(v.string()),
  source: quoteSourceValidator,
});

export const droppedClaimValidator = v.object({
  kind: v.union(v.literal("action"), v.literal("decision")),
  text: v.string(),
  reason: v.union(
    v.literal("missing_quote"),
    v.literal("too_short"),
    v.literal("not_verbatim"),
  ),
  attemptedQuote: v.optional(v.string()),
});

export const verificationValidator = v.object({
  mode: v.union(v.literal("quote-checked"), v.literal("checklist-fallback")),
  totalProposed: v.number(),
  verifiedCount: v.number(),
  droppedCount: v.number(),
  negationWarningCount: v.optional(v.number()),
  checkedAt: v.number(),
});

export const citationValidator = v.object({
  meetingId: v.id("meetings"),
  meetingTitle: v.string(),
  startMs: v.optional(v.number()),
  speaker: v.optional(v.string()),
  excerpt: v.string(),
});

export default defineSchema({
  folders: defineTable({
    name: v.string(),
    icon: v.union(
      v.literal("rocket"),
      v.literal("users"),
      v.literal("message"),
      v.literal("sparkles"),
      v.literal("folder"),
      v.literal("briefcase"),
    ),
    color: v.union(
      v.literal("violet"),
      v.literal("teal"),
      v.literal("amber"),
      v.literal("rose"),
      v.literal("blue"),
      v.literal("slate"),
    ),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),

  meetings: defineTable({
    title: v.string(),
    folderId: v.optional(v.id("folders")),
    source: v.union(v.literal("live"), v.literal("upload"), v.literal("note")),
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
    audioStorageId: v.optional(v.id("_storage")),
    audioFileName: v.optional(v.string()),
    audioMimeType: v.optional(v.string()),
    assemblyTranscriptId: v.optional(v.string()),
    durationMs: v.optional(v.number()),
    language: v.optional(v.string()),
    contextUrl: v.optional(v.string()),
    contextTitle: v.optional(v.string()),
    contextText: v.optional(v.string()),
    contextTruncated: v.optional(v.boolean()),
    speakers: v.array(speakerValidator),
    startedAt: v.number(),
    updatedAt: v.number(),
    trashedAt: v.optional(v.number()),
  })
    .index("by_updatedAt", ["updatedAt"])
    .index("by_folder", ["folderId", "updatedAt"])
    .searchIndex("search_title", {
      searchField: "title",
    }),

  transcriptSegments: defineTable({
    meetingId: v.id("meetings"),
    turnOrder: v.number(),
    speakerId: v.string(),
    text: v.string(),
    startMs: v.number(),
    endMs: v.number(),
    isFinal: v.boolean(),
  })
    .index("by_meeting", ["meetingId", "turnOrder"])
    .searchIndex("search_text", {
      searchField: "text",
      filterFields: ["meetingId"],
    }),

  notes: defineTable({
    meetingId: v.id("meetings"),
    mine: v.string(),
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
    summaryStartedAt: v.optional(v.number()),
    summaryError: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_meeting", ["meetingId"])
    .searchIndex("search_summary", {
      searchField: "summary",
      filterFields: ["meetingId"],
    }),

  askMessages: defineTable({
    scopeType: v.union(
      v.literal("meeting"),
      v.literal("folder"),
      v.literal("all"),
    ),
    scopeId: v.string(),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    citations: v.array(citationValidator),
    createdAt: v.number(),
  }).index("by_scope", ["scopeType", "scopeId", "createdAt"]),
});
