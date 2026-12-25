import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

const convexUrl = process.env.CONVEX_URL || process.env.NEXT_PUBLIC_CONVEX_URL;
if (!convexUrl) {
  console.error("Set CONVEX_URL or NEXT_PUBLIC_CONVEX_URL in .env.local");
  process.exit(1);
}

const client = new ConvexHttpClient(convexUrl);

console.log(`Smoke testing Kefi against ${convexUrl}...`);

// 1. Check rate limiter status and assert all 6 buckets are present
const usage = await client.query(api.usage.getStatus, {});
for (const bucket of ["summary", "ask", "link", "streamToken", "upload", "transcribe"]) {
  if (!usage[bucket] || typeof usage[bucket].limit !== "number") {
    throw new Error(`Missing rate limiter bucket: ${bucket}`);
  }
}
console.log("Rate limiter status:", JSON.stringify(usage));

// 2. Check Sentry public config endpoint
const reporting = await client.query(api.reporting.config, {});
console.log("Sentry reporting configured:", Boolean(reporting.dsn));

// 3. Create recording meeting, upsert transcript, finish recording, verify quote-checked flow, then clean up
const meetingId = await client.mutation(api.meetings.create, {
  title: "Smoke Test Meeting",
  source: "live",
  status: "recording",
  language: "en",
});

try {
  await client.mutation(api.transcript.upsertTurn, {
    meetingId,
    turnOrder: 0,
    speakerId: "A",
    text: "Let's finalize the pricing page copy before Wednesday morning.",
    startMs: 4_000,
    endMs: 9_000,
    isFinal: true,
  });

  await client.mutation(api.meetings.finishRecording, {
    id: meetingId,
    durationMs: 9_000,
  });

  await client.mutation(api.notes.saveMine, {
    meetingId,
    mine: "We decided to finalize the pricing page copy before Wednesday morning.",
  });

  await client.action(api.assemblyai.generateSummary, { meetingId });
  const note = await client.query(api.notes.getByMeeting, { meetingId });
  if (!note?.summary?.trim()) {
    throw new Error("Summary was empty after generateSummary.");
  }
  console.log(
    "Summary generated:",
    note.summary.length,
    "chars | verification:",
    JSON.stringify(note.verification),
  );
  console.log(
    "Decisions:",
    note.decisions?.length ?? 0,
    "| Action items:",
    note.actionItems.length,
  );

  // 4. Verify streaming token minting
  const tok = await client.action(api.assemblyai.createStreamingToken, {
    expiresInSeconds: 60,
  });
  console.log(
    "Streaming token minted:",
    Boolean(tok.token),
    "model:",
    tok.speechModel,
  );

  console.log("SMOKE TEST PASSED");
} finally {
  await client.mutation(api.meetings.removePermanently, { id: meetingId });
  console.log("Cleaned up smoke test meeting.");
}
