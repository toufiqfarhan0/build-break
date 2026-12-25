"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { friendlyErrorMessage } from "@/lib/format";
import { reportClientError } from "@/lib/sentry";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void reportClientError(error);
  }, [error]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-bg p-6 text-ink">
      <div className="max-w-md rounded-2xl border border-line bg-float p-6 shadow-[var(--shadow-float)]">
        <div className="mb-3 flex items-center gap-2 text-danger">
          <AlertCircle className="h-5 w-5" />
          <h1 className="text-[16px] font-semibold text-ink">
            Something went wrong
          </h1>
        </div>
        <p className="mb-4 text-[13px] leading-relaxed text-written">
          {friendlyErrorMessage(
            error,
            "An unexpected error occurred while loading Kefi.",
          )}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={reset}
            className="h-8 rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-ink hover:opacity-90"
          >
            Try again
          </button>
          <a
            href="/app/"
            className="inline-flex h-8 items-center rounded-lg border border-line px-3 text-[13px] font-medium text-ink hover:bg-card"
          >
            Back to Meetings
          </a>
        </div>
      </div>
    </div>
  );
}
