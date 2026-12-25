export const MAX_ERROR_MESSAGE_CHARS = 300;

/**
 * Scrubs sensitive user content, session tokens, meeting IDs, and backend details
 * before any client-side error leaves the browser for Sentry.
 */
export function scrubUrlForTelemetry(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      const safePath = parsed.pathname
        .replace(/\/meetings\/[^/]+/gi, "/meetings/[id]")
        .replace(/\/[a-z0-9_-]{24,}/gi, "/[id]");
      return `${parsed.protocol}//${safePath}`;
    }
    // Drop query string & hash (temporary streaming tokens / meeting IDs live there).
    const safePath = parsed.pathname
      .replace(/\/meetings\/[^/]+/gi, "/meetings/[id]")
      .replace(/\/[a-z0-9_-]{24,}/gi, "/[id]");
    return `${parsed.origin}${safePath}`;
  } catch {
    return (
      rawUrl.split("?")[0]?.split("#")[0]?.slice(0, 120) ?? "[redacted-url]"
    );
  }
}

export function scrubErrorMessage(message: string): string {
  const cleaned = message
    // Replace Convex server error wrappers keeping only function name + request ID.
    .replace(
      /\[CONVEX\s+([A-Z]\([^)]+\))\]\s*\[Request ID:\s*([a-z0-9]+)\][\s\S]*/i,
      "[CONVEX $1] [Request ID: $2] server error",
    )
    // Strip query or fragment params (raw or URL-encoded) that may carry tokens or IDs.
    .replace(
      /([?&#](?:token|key|api_key|apikey|access_token|secret|password|signature|auth|meeting|meetingId|storageId)=)[^&#\s]+/gi,
      "$1[redacted]",
    )
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [redacted]")
    // Strip JWTs, Sentry/GitHub/Firecrawl/OpenAI tokens, Convex deploy keys, and long hex keys.
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, "[redacted-jwt]")
    .replace(/\b(?:prod|dev):[A-Za-z0-9_-]+\|[A-Za-z0-9_=+.-]+/g, "[redacted-key]")
    .replace(/\b(?:fc|sk|sntrys|ghp|github_pat)[-_][A-Za-z0-9_-]{12,}/g, "[redacted]")
    .replace(/[a-f0-9]{32,}/gi, "[redacted]")
    // Strip email addresses.
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .trim();

  return cleaned.slice(0, MAX_ERROR_MESSAGE_CHARS);
}

export interface ScrubbableEvent {
  message?: string;
  transaction?: string;
  culprit?: string;
  tags?: unknown;
  request?: {
    url?: string;
    headers?: Record<string, unknown>;
    cookies?: unknown;
    data?: unknown;
  };
  user?: unknown;
  breadcrumbs?: unknown[];
  extra?: unknown;
  contexts?: Record<string, unknown>;
  logentry?: unknown;
  exception?: {
    values?: Array<{
      type?: string;
      value?: string;
      stacktrace?: {
        frames?: Array<{
          abs_path?: string;
          filename?: string;
        }>;
      };
    }>;
  };
}

export function scrubSentryEvent<T extends ScrubbableEvent>(event: T): T {
  const next: ScrubbableEvent = { ...event };

  // Never send personal data, cookies, request bodies, tags, extra contexts, or breadcrumbs.
  delete next.user;
  delete next.breadcrumbs;
  delete next.extra;
  delete next.contexts;
  delete next.tags;
  delete next.logentry;
  delete (next as Record<string, unknown>).threads;
  delete (next as Record<string, unknown>).spans;

  if (typeof next.message === "string") {
    next.message = scrubErrorMessage(next.message);
  }
  if (typeof next.transaction === "string") {
    next.transaction = scrubUrlForTelemetry(next.transaction);
  }
  if (typeof next.culprit === "string") {
    next.culprit = scrubErrorMessage(next.culprit);
  }

  if (next.request) {
    next.request = {
      url:
        typeof next.request.url === "string"
          ? scrubUrlForTelemetry(next.request.url)
          : undefined,
    };
  }

  if (next.exception?.values) {
    next.exception = {
      values: next.exception.values.map((v) => ({
        ...v,
        value:
          typeof v.value === "string" ? scrubErrorMessage(v.value) : v.value,
        stacktrace: v.stacktrace?.frames
          ? {
              ...v.stacktrace,
              frames: v.stacktrace.frames.map((frame) => {
                const rest = { ...(frame as Record<string, unknown>) };
                delete rest.vars;
                delete rest.pre_context;
                delete rest.context_line;
                delete rest.post_context;
                return {
                  ...rest,
                  abs_path:
                    typeof frame.abs_path === "string"
                      ? scrubUrlForTelemetry(frame.abs_path)
                      : frame.abs_path,
                  filename:
                    typeof frame.filename === "string"
                      ? scrubUrlForTelemetry(frame.filename)
                      : frame.filename,
                };
              }),
            }
          : v.stacktrace,
      })),
    };
  }

  return next as T;
}
