import { describe, expect, it } from "vitest";
import {
  MAX_ERROR_MESSAGE_CHARS,
  scrubErrorMessage,
  scrubSentryEvent,
  scrubUrlForTelemetry,
} from "../src/lib/scrub";

describe("scrubUrlForTelemetry", () => {
  it("strips query tokens, hashes, and meeting IDs", () => {
    expect(
      scrubUrlForTelemetry(
        "https://kindhearted-gnu-990.convex.site/app/?meeting=jd766mkacsc69v1hm1xv18j7bh8mfsws&token=secret123#frag",
      ),
    ).toBe("https://kindhearted-gnu-990.convex.site/app/");

    expect(
      scrubUrlForTelemetry(
        "https://example.com/meetings/jd766mkacsc69v1hm1xv18j7bh8mfsws?x=1",
      ),
    ).toBe("https://example.com/meetings/[id]");
  });
});

describe("scrubErrorMessage", () => {
  it("keeps only Convex function name and request id", () => {
    const raw =
      "[CONVEX A(assemblyai:generateSummary)] [Request ID: e9a429a447c73129] Server Error Uncaught Error: sensitive transcript words here";
    expect(scrubErrorMessage(raw)).toBe(
      "[CONVEX A(assemblyai:generateSummary)] [Request ID: e9a429a447c73129] server error",
    );
  });

  it("redacts bearer credentials, query tokens, Firecrawl keys, emails, and long hex keys", () => {
    const scrubbed = scrubErrorMessage(
      "Fetch failed ?token=abc123&meeting=m1 Bearer my.secret.jwt key=0123456789abcdef0123456789abcdef fc-testkey1234567890 user@example.com",
    );
    expect(scrubbed).not.toContain("abc123");
    expect(scrubbed).not.toContain("my.secret.jwt");
    expect(scrubbed).not.toContain("0123456789abcdef0123456789abcdef");
    expect(scrubbed).not.toContain("fc-testkey1234567890");
    expect(scrubbed).not.toContain("user@example.com");
  });

  it("caps error messages at MAX_ERROR_MESSAGE_CHARS", () => {
    expect(scrubErrorMessage("x".repeat(900)).length).toBe(
      MAX_ERROR_MESSAGE_CHARS,
    );
  });
});

describe("scrubSentryEvent", () => {
  it("removes user, breadcrumbs, extra, cookies, and headers", () => {
    const cleaned = scrubSentryEvent({
      user: { email: "private@example.com", ip_address: "1.2.3.4" },
      breadcrumbs: [{ message: "typed secret meeting note" }],
      extra: { transcript: "confidential call" },
      request: {
        url: "https://kindhearted-gnu-990.convex.site/app/?meeting=abc&token=xyz",
        cookies: "session=secret",
        headers: { Authorization: "secret" },
      },
      exception: {
        values: [
          {
            type: "Error",
            value: "Failed ?token=secret999",
          },
        ],
      },
    });

    expect(cleaned.user).toBeUndefined();
    expect(cleaned.breadcrumbs).toBeUndefined();
    expect(cleaned.extra).toBeUndefined();
    expect(cleaned.request).toEqual({
      url: "https://kindhearted-gnu-990.convex.site/app/",
    });
    expect(cleaned.exception?.values?.[0].value).toBe(
      "Failed ?token=[redacted]",
    );
  });

  it("scrubs message, transaction, culprit, contexts, tags, logentry, and frame paths", () => {
    const cleaned = scrubSentryEvent({
      message: "Crash on ?meeting=abc123 email user@example.com",
      transaction: "https://kindhearted-gnu-990.convex.site/app/?meeting=abc&token=xyz",
      culprit: "Bearer tok.en.123 fc-abcdefghijklmnop",
      tags: { transcript: "secret" },
      contexts: { custom: { note: "private" } },
      logentry: { message: "secret log" },
      exception: {
        values: [
          {
            type: "Error",
            value: "Boom",
            stacktrace: {
              frames: [
                {
                  abs_path: "https://kindhearted-gnu-990.convex.site/app/?token=secret#x",
                  filename: "https://kindhearted-gnu-990.convex.site/meetings/jd7dfakgkv37awj25q9r4xam558mettv",
                },
              ],
            },
          },
        ],
      },
    });

    expect(cleaned.tags).toBeUndefined();
    expect(cleaned.contexts).toBeUndefined();
    expect(cleaned.logentry).toBeUndefined();
    expect(cleaned.message).not.toContain("abc123");
    expect(cleaned.message).not.toContain("user@example.com");
    expect(cleaned.transaction).toBe("https://kindhearted-gnu-990.convex.site/app/");
    expect(cleaned.culprit).not.toContain("tok.en.123");
    expect(cleaned.culprit).not.toContain("fc-abcdefghijklmnop");
    expect(cleaned.exception?.values?.[0].stacktrace?.frames?.[0].abs_path).toBe(
      "https://kindhearted-gnu-990.convex.site/app/",
    );
    expect(cleaned.exception?.values?.[0].stacktrace?.frames?.[0].filename).toBe(
      "https://kindhearted-gnu-990.convex.site/meetings/[id]",
    );
  });
});
