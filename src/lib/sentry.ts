"use client";

import { scrubSentryEvent } from "./scrub";

let initPromise: Promise<typeof import("@sentry/react") | null> | null = null;
let cachedDsn: string | null = null;

/**
 * Lazily loads and initializes Sentry v11 only when the Convex backend provides a DSN.
 * Every report is scrubbed in the browser before leaving the device.
 */
export function ensureSentry(
  dsn: string | null,
): Promise<typeof import("@sentry/react") | null> {
  if (!dsn) return Promise.resolve(null);
  if (initPromise && cachedDsn === dsn) return initPromise;

  cachedDsn = dsn;
  initPromise = import("@sentry/react")
    .then((Sentry) => {
      if (Sentry.getClient()) return Sentry;
      Sentry.init({
        dsn,
        environment:
          typeof window !== "undefined" ? window.location.hostname : "browser",
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: { request: { allow: ["User-Agent"] }, response: false },
          httpBodies: [],
          urlQueryParams: false,
          stackFrameVariables: false,
        },
        sendClientReports: false,
        tracesSampleRate: 0,
        beforeSend(event) {
          return scrubSentryEvent(event);
        },
        beforeBreadcrumb() {
          // Drop all UI/console breadcrumbs so user transcript words never leak.
          return null;
        },
        beforeSendLog: () => null,
        beforeSendMetric: () => null,
      });
      return Sentry;
    })
    .catch(() => {
      initPromise = null;
      return null;
    });

  return initPromise;
}

export async function reportClientError(error: unknown): Promise<void> {
  if (!cachedDsn) return;
  const Sentry = await ensureSentry(cachedDsn);
  if (!Sentry) return;
  Sentry.captureException(error);
}
