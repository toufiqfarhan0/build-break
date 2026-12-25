import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import staticHosting from "@convex-dev/static-hosting/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  httpPrefix: "/api",
  env: {
    /** Speech-to-text & LLM Gateway (AssemblyAI). */
    ASSEMBLYAI_API_KEY: v.optional(v.string()),
    /** Optional override for AssemblyAI LLM Gateway model id. */
    ASSEMBLYAI_LLM_MODEL: v.optional(v.string()),
    /** Optional: Firecrawl API key for importing pre-read URLs into meetings. */
    FIRECRAWL_API_KEY: v.optional(v.string()),
    /** Optional: public Sentry DSN for scrubbed client-side error reporting. */
    SENTRY_DSN: v.optional(v.string()),
  },
});

// Serves the statically exported Next.js app directly from https://<deployment>.convex.site
app.use(staticHosting, { httpPrefix: "/" });

// Atomic fixed-window daily caps protecting the public demo budget.
app.use(rateLimiter);

export default app;
