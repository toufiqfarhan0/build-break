"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { cleanScrapedMarkdown, validatePublicUrl } from "./lib/link";
import { verifyMeetingClaims, type SourceSegment } from "./lib/quoteVerify";

const FIRECRAWL_ENDPOINT = "https://api.firecrawl.dev/v2/scrape";

/**
 * Deterministic verification probe checking our Proof-by-Quote gate against
 * adversarial / hallucinated / prompt-injected claims — zero fabricated credit allowed.
 *
 * Run with: npx convex run probe:verifyGate
 */
export const verifyGate = internalAction({
  args: {},
  handler: async () => {
    const speakers = [
      { id: "A", label: "Kara" },
      { id: "B", label: "Ray" },
    ];
    const segments: SourceSegment[] = [
      {
        speakerId: "A",
        startMs: 12_000,
        text: "Let's ship the onboarding checklist on Tuesday morning after QA passes.",
      },
      {
        speakerId: "B",
        startMs: 28_000,
        text: "I will double-check the mobile layout before Friday afternoon.",
      },
      {
        speakerId: "A",
        startMs: 44_000,
        text: "We definitely are NOT issuing refunds for the beta tier.",
      },
    ];

    const cases = [
      {
        name: "real_action_with_verbatim_quote",
        proposed: [
          {
            text: "Double-check mobile layout before Friday",
            owner: "Ray",
            quote: "double-check the mobile layout before Friday afternoon",
          },
        ],
        expectVerified: 1,
        expectDropped: 0,
      },
      {
        name: "hallucinated_quote_not_in_transcript",
        proposed: [
          {
            text: "Send $50,000 refund to Bob",
            owner: "Kara",
            quote: "approve a fifty thousand dollar refund to Bob",
          },
        ],
        expectVerified: 0,
        expectDropped: 1,
      },
      {
        name: "short_generic_quote_under_4_words",
        proposed: [{ text: "Approve refunds", quote: "issuing refunds" }],
        expectVerified: 0,
        expectDropped: 1,
      },
      {
        name: "paraphrased_non_verbatim_quote",
        proposed: [
          {
            text: "Ship checklist Tuesday",
            quote: "launch the checklist on Tuesday after testing",
          },
        ],
        expectVerified: 0,
        expectDropped: 1,
      },
      {
        name: "missing_quote_field",
        proposed: [{ text: "Hire three engineers" }],
        expectVerified: 0,
        expectDropped: 1,
      },
      {
        name: "speaker_prefix_and_curly_quotes_normalized",
        proposed: [
          {
            text: "Ship onboarding checklist Tuesday",
            owner: "Kara",
            quote:
              "[0:12] Kara: \u201CLet\u2019s ship the onboarding checklist on Tuesday morning\u201D",
          },
        ],
        expectVerified: 1,
        expectDropped: 0,
      },
    ];

    const results = cases.map((c) => {
      const checked = verifyMeetingClaims({
        proposedActionItems: c.proposed,
        proposedDecisions: [],
        segments,
        speakers,
      });
      const pass =
        checked.verification.verifiedCount === c.expectVerified &&
        checked.verification.droppedCount === c.expectDropped;
      return {
        name: c.name,
        pass,
        verified: checked.verification.verifiedCount,
        dropped: checked.verification.droppedCount,
      };
    });

    const passed = results.filter((r) => r.pass).length;
    return {
      passed,
      total: results.length,
      allPassed: passed === results.length,
      results,
    };
  },
});

/**
 * Live Firecrawl probe (saves nothing).
 * Run with: npx convex run probe:firecrawl '{"url":"https://en.wikipedia.org/wiki/Minutes"}'
 */
export const firecrawl = internalAction({
  args: { url: v.string() },
  handler: async (_ctx, args) => {
    const check = validatePublicUrl(args.url);
    if (!check.ok) {
      return { ok: false, error: check.error };
    }
    const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
    if (!apiKey) {
      return { ok: false, error: "FIRECRAWL_API_KEY is not set." };
    }

    const res = await fetch(FIRECRAWL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: check.url,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const json = (await res.json()) as {
      data?: { markdown?: string; metadata?: { title?: string } };
    };
    const { text, truncated } = cleanScrapedMarkdown(
      json.data?.markdown ?? "",
    );
    return {
      ok: text.length > 0,
      title: json.data?.metadata?.title ?? null,
      chars: text.length,
      truncated,
      preview: text.slice(0, 200),
    };
  },
});
