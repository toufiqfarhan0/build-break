"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useMemo, type ReactNode } from "react";
import { AudioWaveform, Terminal } from "lucide-react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

function SetupRequiredBanner() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-bg p-6 text-ink">
      <div className="max-w-lg rounded-2xl border border-line bg-float p-8 shadow-[var(--shadow-float)]">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <AudioWaveform className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Kefi</h1>
            <p className="text-xs text-muted">
              Convex + AssemblyAI meeting notes
            </p>
          </div>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-written">
          Connect a Convex deployment to start saving meetings, live transcripts,
          notes, and AI summaries in real time.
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
          Once <code className="rounded bg-card px-1.5 py-0.5">NEXT_PUBLIC_CONVEX_URL</code>{" "}
          is set in <code className="rounded bg-card px-1.5 py-0.5">.env.local</code>,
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

  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
