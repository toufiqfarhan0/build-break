"use node";

import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { ConvexError, v } from "convex/values";
import { cleanScrapedMarkdown, validatePublicUrl } from "./lib/link";

const FIRECRAWL_ENDPOINT = "https://api.firecrawl.dev/v2/scrape";

/**
 * Imports a public web page (agenda, brief, product spec, or RFC) via Firecrawl
 * to ground a meeting's summary and Ask Q&A.
 * Enforces SSRF protection and daily rate limits. Degrades cleanly if FIRECRAWL_API_KEY is unset.
 */
export const importUrl = action({
  args: {
    meetingId: v.id("meetings"),
    url: v.string(),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ title: string; url: string; truncated: boolean; chars: number }> => {
    const check = validatePublicUrl(args.url);
    if (!check.ok) {
      throw new ConvexError(check.error);
    }

    const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
    if (!apiKey) {
      throw new ConvexError(
        "Link import is not configured yet (FIRECRAWL_API_KEY is not set in Convex).",
      );
    }

    const meeting = await ctx.runQuery(internal.meetings.getInternal, {
      id: args.meetingId,
    });
    if (!meeting) {
      throw new ConvexError("Meeting not found.");
    }

    const allowance = await ctx.runMutation(internal.usage.consumeInternal, {
      name: "link",
    });
    if (!allowance.ok) {
      throw new ConvexError(allowance.message);
    }

    const response = await fetch(FIRECRAWL_ENDPOINT, {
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

    if (!response.ok) {
      throw new ConvexError(
        "Could not read that page via Firecrawl. Make sure the URL is public and reachable.",
      );
    }

    let payload: {
      success?: boolean;
      data?: {
        markdown?: string;
        metadata?: { title?: unknown };
      };
      error?: string;
    };
    try {
      payload = (await response.json()) as typeof payload;
    } catch {
      throw new ConvexError("Firecrawl returned an unexpected response.");
    }

    const rawMarkdown = payload.data?.markdown?.trim() ?? "";
    if (payload.success === false || !rawMarkdown) {
      throw new ConvexError(
        "That page returned no readable text. Paste notes instead.",
      );
    }

    const { text, truncated } = cleanScrapedMarkdown(rawMarkdown);
    const metaTitle =
      typeof payload.data?.metadata?.title === "string"
        ? payload.data.metadata.title.trim().slice(0, 140)
        : "";
    const title = metaTitle || new URL(check.url).hostname;

    await ctx.runMutation(internal.meetings.setContextInternal, {
      id: args.meetingId,
      contextUrl: check.url,
      contextTitle: title,
      contextText: text,
      contextTruncated: truncated,
    });

    return {
      title,
      url: check.url,
      truncated,
      chars: text.length,
    };
  },
});
