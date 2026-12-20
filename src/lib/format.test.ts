import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMeetingMarkdown,
  formatDateChip,
  formatDuration,
  formatSpeakersChip,
  formatTimestamp,
  friendlyErrorMessage,
  speakerColorClass,
} from "./format.ts";

describe("formatTimestamp", () => {
  it("formats seconds and minutes", () => {
    assert.equal(formatTimestamp(0), "0:00");
    assert.equal(formatTimestamp(12_000), "0:12");
    assert.equal(formatTimestamp(125_000), "2:05");
  });

  it("formats hours cleanly", () => {
    assert.equal(formatTimestamp(3_665_000), "1:01:05");
  });

  it("clamps negative values to 0:00", () => {
    assert.equal(formatTimestamp(-5000), "0:00");
  });
});

describe("formatDuration", () => {
  it("returns empty string for missing or zero values", () => {
    assert.equal(formatDuration(undefined), "");
    assert.equal(formatDuration(0), "");
  });

  it("formats short and long durations", () => {
    assert.equal(formatDuration(15_000), "15s");
    assert.equal(formatDuration(12 * 60_000), "12m");
    assert.equal(formatDuration(60 * 60_000), "1h");
    assert.equal(formatDuration(90 * 60_000), "1h 30m");
  });
});

describe("formatDateChip", () => {
  const fixedNow = new Date(2026, 11, 20, 17, 30).getTime();

  it("labels today and yesterday", () => {
    assert.equal(formatDateChip(fixedNow - 3_600_000, fixedNow), "Today");
    assert.equal(formatDateChip(fixedNow - 24 * 3_600_000, fixedNow), "Yesterday");
  });

  it("formats older dates within the same year", () => {
    const older = new Date(2026, 11, 14, 10, 0).getTime();
    assert.equal(formatDateChip(older, fixedNow), "Dec 14");
  });
});

describe("formatSpeakersChip", () => {
  it("handles empty, short, and long speaker lists", () => {
    assert.equal(formatSpeakersChip([]), "No speakers yet");
    assert.equal(
      formatSpeakersChip([{ id: "A", label: "Kara" }]),
      "Kara",
    );
    assert.equal(
      formatSpeakersChip([
        { id: "A", label: "Kara" },
        { id: "B", label: "Ray" },
      ]),
      "Kara, Ray",
    );
    assert.equal(
      formatSpeakersChip([
        { id: "A", label: "Kara" },
        { id: "B", label: "Ray" },
        { id: "C", label: "Lincoln" },
        { id: "D", label: "Priya" },
      ]),
      "Kara, Ray + 2",
    );
  });
});

describe("speakerColorClass", () => {
  it("returns deterministic color classes", () => {
    assert.equal(speakerColorClass("A"), speakerColorClass("A"));
    assert.match(speakerColorClass("speaker-1"), /^text-/);
  });
});

describe("buildMeetingMarkdown", () => {
  it("exports title, summary, action items, notes, and timestamped transcript", () => {
    const md = buildMeetingMarkdown({
      title: "Launch planning",
      startedAt: Date.UTC(2026, 11, 20, 12, 0),
      speakers: [
        { id: "A", label: "Kara" },
        { id: "B", label: "Ray" },
      ],
      summary: "### Plan\nShip Tuesday.",
      actionItems: [
        { text: "Verify deploy", owner: "Ray", done: true },
        { text: "Publish page", owner: "Kara", done: false },
      ],
      mine: "- Keep demo short",
      segments: [
        { speakerId: "A", startMs: 12_000, text: "Let's ship it." },
        { speakerId: "Z", startMs: 25_000, text: "Sounds good." },
      ],
    });

    assert.match(md, /# Launch planning/);
    assert.match(md, /\*\*Speakers:\*\* Kara, Ray/);
    assert.match(md, /## Summary/);
    assert.match(md, /- \[x\] Verify deploy _\(Ray\)_/);
    assert.match(md, /- \[ \] Publish page _\(Kara\)_/);
    assert.match(md, /## My notes/);
    assert.match(md, /\*\*\[0:12\] Kara:\*\* Let's ship it\./);
    assert.match(md, /\*\*\[0:25\] Speaker Z:\*\* Sounds good\./);
  });
});

describe("friendlyErrorMessage", () => {
  it("strips Convex wrapper and stack trace noise", () => {
    const raw =
      '[CONVEX A(assemblyai:generateSummary)] [Request ID: abc123] Server Error Uncaught Error: Something broke at handler (../convex/assemblyai.ts:10:5) Called by client';
    assert.equal(friendlyErrorMessage(new Error(raw)), "Something broke");
  });

  it("returns friendly message for LLM Gateway access error", () => {
    const raw =
      'AssemblyAI LLM Gateway failed (400): {"metadata":{"errors":["Your account does not have access to this LLM Gateway model"]}}';
    assert.match(friendlyErrorMessage(raw), /ASSEMBLYAI_LLM_MODEL=qwen3\.5-4b-32k-fast/);
  });
});
