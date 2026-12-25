import { DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  ASKS_PER_DAY,
  LINKS_PER_DAY,
  STREAM_TOKENS_PER_DAY,
  SUMMARIES_PER_DAY,
  TRANSCRIPTIONS_PER_DAY,
  UPLOADS_PER_DAY,
} from "./lib/limits";

/**
 * Atomic application-level rate limits protecting the open Week 2 demo budget.
 * When any limit is reached, users get a clear wait message instead of hanging requests.
 */
export const allowance = new RateLimiter(components.rateLimiter, {
  summary: { kind: "fixed window", rate: SUMMARIES_PER_DAY, period: DAY },
  ask: { kind: "fixed window", rate: ASKS_PER_DAY, period: DAY },
  link: { kind: "fixed window", rate: LINKS_PER_DAY, period: DAY },
  streamToken: { kind: "fixed window", rate: STREAM_TOKENS_PER_DAY, period: DAY },
  upload: { kind: "fixed window", rate: UPLOADS_PER_DAY, period: DAY },
  transcribe: { kind: "fixed window", rate: TRANSCRIPTIONS_PER_DAY, period: DAY },
});

export type AllowanceName =
  | "summary"
  | "ask"
  | "link"
  | "streamToken"
  | "upload"
  | "transcribe";

export function comeBack(retryAfterMs: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000));
  if (minutes < 90) {
    return `in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }
  const hours = Math.ceil(minutes / 60);
  return `in about ${hours} hours`;
}

export const consumeInternal = internalMutation({
  args: {
    name: v.union(
      v.literal("summary"),
      v.literal("ask"),
      v.literal("link"),
      v.literal("streamToken"),
      v.literal("upload"),
      v.literal("transcribe"),
    ),
  },
  handler: async (ctx, args) => {
    const status = await allowance.limit(ctx, args.name);
    if (!status.ok) {
      return {
        ok: false as const,
        retryAfter: status.retryAfter ?? 60_000,
        message: `Today's free demo limit for ${args.name} has been reached. Try again ${comeBack(status.retryAfter ?? 60_000)}.`,
      };
    }
    return { ok: true as const };
  },
});

export const getStatus = query({
  args: {},
  handler: async (ctx) => {
    const [summary, ask, link, streamToken, upload, transcribe] =
      await Promise.all([
        allowance.check(ctx, "summary"),
        allowance.check(ctx, "ask"),
        allowance.check(ctx, "link"),
        allowance.check(ctx, "streamToken"),
        allowance.check(ctx, "upload"),
        allowance.check(ctx, "transcribe"),
      ]);
    return {
      summary: { ok: summary.ok, limit: SUMMARIES_PER_DAY },
      ask: { ok: ask.ok, limit: ASKS_PER_DAY },
      link: { ok: link.ok, limit: LINKS_PER_DAY },
      streamToken: { ok: streamToken.ok, limit: STREAM_TOKENS_PER_DAY },
      upload: { ok: upload.ok, limit: UPLOADS_PER_DAY },
      transcribe: { ok: transcribe.ok, limit: TRANSCRIPTIONS_PER_DAY },
    };
  },
});
