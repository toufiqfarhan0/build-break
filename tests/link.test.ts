import { describe, expect, it } from "vitest";
import { cleanScrapedMarkdown, validatePublicUrl } from "../convex/lib/link";
import { MAX_SOURCE_CHARS } from "../convex/lib/limits";

describe("validatePublicUrl", () => {
  it("accepts clean public http/https URLs", () => {
    expect(validatePublicUrl("https://en.wikipedia.org/wiki/Minutes")).toEqual({
      ok: true,
      url: "https://en.wikipedia.org/wiki/Minutes",
    });
    expect(validatePublicUrl("http://example.com/agenda").ok).toBe(true);
  });

  it("rejects non-http schemes and credentials", () => {
    expect(validatePublicUrl("file:///etc/passwd").ok).toBe(false);
    expect(validatePublicUrl("javascript:alert(1)").ok).toBe(false);
    expect(validatePublicUrl("https://user:pass@example.com").ok).toBe(false);
  });

  it("blocks localhost, loopback, private IPv4, link-local metadata, and internal hosts", () => {
    const blocked = [
      "http://localhost:3000/secret",
      "http://127.0.0.1/admin",
      "http://10.0.0.5/internal",
      "http://172.16.1.1/status",
      "http://192.168.1.10/router",
      "http://169.254.169.254/latest/meta-data/",
      "http://metadata.google.internal/",
      "http://0.0.0.0:8080/",
      "http://[::1]/",
      "https://db.internal/dump",
      "http://printer.local/",
      "http://localhost./",
      "http://foo.localhost./",
      "http://metadata.google.internal./",
      "http://[::]/",
      "http://[::ffff:127.0.0.1]/",
      "http://[::ffff:169.254.169.254]/",
      "http://[fe90::1]/",
      "http://[64:ff9b::169.254.169.254]/",
      "http://198.18.0.1/",
      "http://224.0.0.1/",
      "http://255.255.255.255/",
    ];
    for (const url of blocked) {
      expect(validatePublicUrl(url).ok, `expected blocked: ${url}`).toBe(false);
    }
  });

  it("rejects empty or malformed URLs", () => {
    expect(validatePublicUrl("").ok).toBe(false);
    expect(validatePublicUrl("not a url").ok).toBe(false);
  });
});

describe("cleanScrapedMarkdown", () => {
  it("strips images, unwraps markdown links, and removes separator rules", () => {
    const raw = [
      "![banner](https://cdn.example.com/a.png)",
      "Read the [Q4 plan](https://example.com/plan).",
      "---",
      "",
      "",
      "Final note.",
    ].join("\n");
    const res = cleanScrapedMarkdown(raw);
    expect(res.truncated).toBe(false);
    expect(res.text).toBe("Read the Q4 plan.\n\nFinal note.");
  });

  it("truncates cleanly at MAX_SOURCE_CHARS", () => {
    const longText = "a".repeat(MAX_SOURCE_CHARS + 500);
    const res = cleanScrapedMarkdown(longText);
    expect(res.truncated).toBe(true);
    expect(res.text.length).toBe(MAX_SOURCE_CHARS);
  });
});
