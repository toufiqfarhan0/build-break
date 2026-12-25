// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";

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
});
