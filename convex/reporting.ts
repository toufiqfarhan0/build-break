import { query } from "./_generated/server";

/**
 * Exposes the public Sentry DSN only when configured in Convex environment variables.
 * Never returns secrets; DSN is public by design.
 */
export const config = query({
  args: {},
  handler: async () => {
    const dsn = process.env.SENTRY_DSN?.trim();
    return { dsn: dsn || null };
  },
});
