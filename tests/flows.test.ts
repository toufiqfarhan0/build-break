// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";

const modules = import.meta.glob("../convex/**/*.*s");

describe("Convex meeting flows", () => {
  it("creates, renames, saves notes, upserts transcripts monotonically, and trashes/restores", async () => {
    const t = convexTest(schema, modules);

    const folderId = await t.mutation(api.folders.create, {
      name: "Product",
      icon: "rocket",
      color: "teal",
    });
    const meetingId = await t.mutation(api.meetings.create, {
      title: "Sprint review",
      folderId,
      source: "live",
      status: "recording",
      language: "auto",
    });

    // Save partial, then final, then late partial (must NOT overwrite final!)
    await t.mutation(api.transcript.upsertTurn, {
      meetingId,
      turnOrder: 0,
      speakerId: "A",
      text: "Let's ship on",
      startMs: 1000,
      endMs: 2000,
      isFinal: false,
    });
    await t.mutation(api.transcript.upsertTurn, {
      meetingId,
      turnOrder: 0,
      speakerId: "A",
      text: "Let's ship on Tuesday morning.",
      startMs: 1000,
      endMs: 3200,
      isFinal: true,
    });
    await t.mutation(api.transcript.upsertTurn, {
      meetingId,
      turnOrder: 0,
      speakerId: "A",
      text: "stale partial",
      startMs: 1000,
      endMs: 2000,
      isFinal: false,
    });

    const segments = await t.query(api.transcript.listByMeeting, { meetingId });
    expect(segments).toHaveLength(1);
    expect(segments[0].text).toBe("Let's ship on Tuesday morning.");
    expect(segments[0].isFinal).toBe(true);

    // Inline speaker rename persists
    await t.mutation(api.meetings.renameSpeaker, {
      id: meetingId,
      speakerId: "A",
      label: "Kara",
    });
    const fetched = await t.query(api.meetings.get, { id: meetingId });
    expect(fetched?.speakers).toEqual([{ id: "A", label: "Kara" }]);

    // Notes autosave
    await t.mutation(api.notes.saveMine, {
      meetingId,
      mine: "Check mobile layout before launch.",
    });
    const note = await t.query(api.notes.getByMeeting, { meetingId });
    expect(note?.mine).toBe("Check mobile layout before launch.");

    // Normalize invalid route ID returns null safely
    expect(await t.query(api.meetings.normalizeId, { rawId: "not-an-id" })).toBeNull();
    expect(await t.query(api.meetings.normalizeId, { rawId: meetingId })).toBe(meetingId);

    // Trash & restore
    await t.mutation(api.meetings.trash, { id: meetingId });
    expect(await t.query(api.meetings.list, {})).toHaveLength(0);
    expect(await t.query(api.meetings.list, { includeTrashed: true })).toHaveLength(1);
    await t.mutation(api.meetings.restore, { id: meetingId });
    expect(await t.query(api.meetings.list, {})).toHaveLength(1);

    // Clean delete
    await t.mutation(api.meetings.removePermanently, { id: meetingId });
    expect(await t.query(api.meetings.list, {})).toHaveLength(0);
  });

  it("seeds sample workspace idempotently", async () => {
    const t = convexTest(schema, modules);
    const first = await t.mutation(api.seed.loadSampleWorkspace, {});
    expect(first.seeded).toBe(true);
    const second = await t.mutation(api.seed.loadSampleWorkspace, {});
    expect(second.seeded).toBe(false);
    expect(await t.query(api.meetings.list, {})).toHaveLength(3);
  });

  it("preserves verified decisions, droppedClaims, and verification when summary regen fails", async () => {
    const t = convexTest(schema, modules);
    const meetingId = await t.mutation(api.meetings.create, {
      title: "Policy sync",
      source: "note",
      status: "ready",
    });

    await t.mutation(internal.notes.saveSummaryInternal, {
      meetingId,
      summary: "### Decisions\nNo beta refunds.",
      actionItems: [
        {
          id: "ai-1",
          text: "Update FAQ",
          done: false,
          quote: "update the FAQ page today",
          quoteVerified: true,
          source: "notes",
        },
      ],
      decisions: [
        {
          id: "dec-1",
          text: "No beta refunds",
          quote: "we are not issuing beta refunds",
          quoteVerified: true,
          source: "notes",
        },
      ],
      droppedClaims: [
        {
          kind: "action",
          text: "Fake task",
          reason: "not_verbatim",
        },
      ],
      verification: {
        mode: "quote-checked",
        totalProposed: 3,
        verifiedCount: 2,
        droppedCount: 1,
        checkedAt: 1000,
      },
      summaryStatus: "ready",
    });

    await t.mutation(internal.notes.setSummaryErrorInternal, {
      meetingId,
      summaryError: "Transient timeout",
    });

    const note = await t.query(api.notes.getByMeeting, { meetingId });
    expect(note?.summaryStatus).toBe("error");
    expect(note?.summaryError).toBe("Transient timeout");
    expect(note?.decisions).toHaveLength(1);
    expect(note?.droppedClaims).toHaveLength(1);
    expect(note?.verification?.verifiedCount).toBe(2);
    expect(note?.actionItems).toHaveLength(1);
  });

  it("handles Ask clearThread and empty search gracefully", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(api.meetings.search, { queryText: "   " })).toEqual([]);

    await t.mutation(internal.ask.addMessageInternal, {
      scopeType: "all",
      scopeId: "all",
      role: "user",
      content: "What did we decide?",
      citations: [],
    });
    expect(
      await t.query(api.ask.listMessages, { scopeType: "all", scopeId: "all" }),
    ).toHaveLength(1);

    await t.mutation(api.ask.clearThread, { scopeType: "all", scopeId: "all" });
    expect(
      await t.query(api.ask.listMessages, { scopeType: "all", scopeId: "all" }),
    ).toHaveLength(0);
  });

  it("rejects upsertTurn on non-recording meetings and keeps summaryStartedAt independent of note edits", async () => {
    const t = convexTest(schema, modules);
    const meetingId = await t.mutation(api.meetings.create, {
      title: "Completed call",
      source: "note",
      status: "ready",
    });

    // Cannot inject fake transcript turns into completed meetings
    const rejected = await t.mutation(api.transcript.upsertTurn, {
      meetingId,
      turnOrder: 0,
      speakerId: "A",
      text: "fake injected quote",
      startMs: 0,
      endMs: 1000,
      isFinal: true,
    });
    expect(rejected).toBeNull();
    expect(await t.query(api.transcript.listByMeeting, { meetingId })).toHaveLength(0);

    // summaryStartedAt stays intact when user edits personal notes while generating
    await t.mutation(internal.notes.saveSummaryInternal, {
      meetingId,
      summary: "Old summary",
      actionItems: [],
      summaryStatus: "generating",
    });
    const before = await t.query(api.notes.getByMeeting, { meetingId });
    await t.mutation(api.notes.saveMine, { meetingId, mine: "Updated personal notes" });
    const after = await t.query(api.notes.getByMeeting, { meetingId });
    expect(after?.summaryStartedAt).toBe(before?.summaryStartedAt);
  });

  it("refuses deleting unverified storageId when meeting does not exist", async () => {
    const t = convexTest(schema, modules);
    const fakeMeetingId = await t.mutation(api.meetings.create, {
      title: "Temp",
      source: "note",
      status: "ready",
    });
    await t.mutation(api.meetings.removePermanently, { id: fakeMeetingId });
    // Calling attachAudio with a deleted meeting ID must throw ConvexError
    const blobId = await t.run(async (ctx) => {
      return await ctx.storage.store(new Blob(["abc"], { type: "audio/mpeg" }));
    });
    await expect(
      t.mutation(api.meetings.attachAudio, {
        id: fakeMeetingId,
        storageId: blobId,
        fileName: "test.mp3",
        mimeType: "audio/mpeg",
      }),
    ).rejects.toThrow("Meeting not found");
    // The unverified blob must NOT have been deleted (use getUrl; convex-test lacks storageGetMetadata)
    const stillThere = await t.run(async (ctx) => await ctx.storage.getUrl(blobId));
    expect(stillThere).not.toBeNull();
  });
});
