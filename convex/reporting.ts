import { query } from "./_generated/server";

const SENTRY_DSN_PATTERN = /^https:\/\/[a-f0-9]+@[a-z0-9.-]+\/\d+$/i;

/**
 * Exposes the public Sentry DSN only when configured in Convex environment variables
 * and matching the standard Sentry public DSN format (prevents leaking mis-assigned secrets).
 */
export const config = query({
  args: {},
  handler: async () => {
    const dsn = process.env.SENTRY_DSN?.trim();
    if (!dsn || !SENTRY_DSN_PATTERN.test(dsn)) {
      return { dsn: null };
    }
    return { dsn };
  },
});
