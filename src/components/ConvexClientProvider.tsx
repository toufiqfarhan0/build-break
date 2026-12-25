"use client";

import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import { useEffect, useMemo, type ReactNode } from "react";
import { Terminal } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { ensureSentry } from "@/lib/sentry";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

function SentryBootstrap() {
  const cfg = useQuery(api.reporting.config);
  useEffect(() => {
    if (cfg?.dsn) {
      void ensureSentry(cfg.dsn);
    }
  }, [cfg?.dsn]);
  return null;
}

function SetupRequiredBanner() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-bg p-6 text-ink">
      <div className="max-w-lg rounded-2xl border border-line bg-float p-8 shadow-[var(--shadow-float)]">
        <div className="mb-4">
          <h1 className="font-display text-[22px] font-semibold tracking-[-0.04em]">
            kefi
          </h1>
          <p className="text-xs text-muted">
            Convex + AssemblyAI + Firecrawl + Sentry
          </p>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-written">
          Connect a Convex deployment to start saving meetings, live transcripts,
          notes, and quote-verified AI summaries in real time.
        </p>

        <div className="space-y-2.5 rounded-xl border border-line bg-card p-4 font-mono text-xs text-ink">
          <div className="flex items-center gap-2 text-muted">
            <Terminal className="h-3.5 w-3.5" />
            <span>Quick setup</span>
          </div>
          <p className="select-all">1. npx convex dev</p>
          <p className="select-all">
            2. npx convex env set ASSEMBLYAI_API_KEY &lt;your-key&gt;
          </p>
          <p className="select-all">3. npm run dev</p>
        </div>

        <p className="mt-4 text-xs text-muted">
          Once{" "}
          <code className="rounded bg-card px-1.5 py-0.5">
            NEXT_PUBLIC_CONVEX_URL
          </code>{" "}
          is set in{" "}
          <code className="rounded bg-card px-1.5 py-0.5">.env.local</code>,
          reload this page.
        </p>
      </div>
    </div>
  );
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => {
    if (!convexUrl || !convexUrl.startsWith("http")) return null;
    return new ConvexReactClient(convexUrl);
  }, []);

  if (!client) {
    return <SetupRequiredBanner />;
  }

  return (
    <ConvexProvider client={client}>
      <SentryBootstrap />
      {children}
    </ConvexProvider>
  );
}
