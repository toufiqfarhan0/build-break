import { describe, expect, it } from "vitest";
import {
  buildMeetingMarkdown,
  formatDateChip,
  formatDuration,
  formatSpeakersChip,
  formatTimestamp,
  friendlyErrorMessage,
  speakerColorClass,
} from "../src/lib/format";
import { SUPPORTED_LANGUAGES, languageLabel } from "../src/lib/languages";

describe("format helpers", () => {
  it("formats timestamps and clamps negatives", () => {
    expect(formatTimestamp(0)).toBe("0:00");
    expect(formatTimestamp(41_000)).toBe("0:41");
    expect(formatTimestamp(3_665_000)).toBe("1:01:05");
    expect(formatTimestamp(-500)).toBe("0:00");
  });

  it("formats durations and date chips", () => {
    expect(formatDuration(0)).toBe("");
    expect(formatDuration(165_000)).toBe("3m");
    expect(formatDateChip(Date.now())).toBe("Today");
  });

  it("formats speakers and deterministic colors", () => {
    expect(formatSpeakersChip([])).toBe("No speakers yet");
    expect(formatSpeakersChip([{ id: "A", label: "Kara" }])).toBe("Kara");
    expect(speakerColorClass("A")).toBe(speakerColorClass("A"));
  });

  it("builds Markdown export and strips Convex stack noise", () => {
    const md = buildMeetingMarkdown({
      title: "Launch sync",
      startedAt: Date.now(),
      speakers: [{ id: "A", label: "Kara" }],
      summary: "### Summary\nAll green.",
      mine: "Double-check links.",
      verification: {
        mode: "quote-checked",
        verifiedCount: 2,
        totalProposed: 3,
        droppedCount: 1,
      },
      decisions: [
        {
          text: "Publish Tuesday",
          quote: "publish the landing page on Tuesday",
          speakerLabel: "Kara",
        },
      ],
      actionItems: [
        {
          id: "1",
          text: "Ship Tuesday",
          done: false,
          quoteVerified: true,
        },
      ],
      segments: [{ speakerId: "A", startMs: 12_000, text: "Ship Tuesday." }],
    });
    expect(md).toContain("# Launch sync");
    expect(md).toContain("Checked by code — 2 of 3 claims");
    expect(md).toContain("## Verified decisions");
    expect(md).toContain("[verified]");
    expect(friendlyErrorMessage("[CONVEX A(x)] [Request ID: 1] Error: boom")).toBe(
      "Error: boom",
    );
  });

  it("includes Auto plus all 32 AssemblyAI streaming languages", () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(33);
    expect(languageLabel("auto")).toBe("Auto");
    expect(languageLabel("hi")).toBe("Hindi");
    expect(languageLabel("mr")).toBe("Marathi");
  });
});
