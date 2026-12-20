"use client";

import { use } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { Loader2 } from "lucide-react";

export default function MeetingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const normalizedId = useQuery(api.meetings.normalizeId, { rawId: id });

  if (normalizedId === undefined) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-bg text-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Opening meeting...
      </div>
    );
  }

  if (normalizedId === null) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-bg p-6 text-center text-ink">
        <h1 className="text-lg font-semibold">Meeting not found</h1>
        <p className="mt-1 text-[13px] text-muted">
          That meeting link is invalid or no longer exists.
        </p>
        <a
          href="/app"
          className="mt-4 inline-flex h-8 items-center rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-ink hover:opacity-90"
        >
          Go to Meetings
        </a>
      </div>
    );
  }

  return <WorkspaceShell initialMeetingId={normalizedId} />;
}
