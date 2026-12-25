import { MAX_SOURCE_CHARS } from "./limits";

/**
 * Validates user-supplied URLs before passing them to Firecrawl.
 * Refuses non-HTTP(S) schemes, credentials, localhost, and private/metadata IP ranges (SSRF protection).
 */
export function validatePublicUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste a public http:// or https:// link." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "That doesn't look like a valid URL." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "Only public http:// or https:// links are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "Links with embedded credentials aren't allowed." };
  }

  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    return { ok: false, error: "Only standard HTTP/HTTPS ports (80/443) are allowed." };
  }

  const host = parsed.hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".svc") ||
    host === "0.0.0.0" ||
    host === "::" ||
    host === "::1" ||
    host === "metadata.google.internal" ||
    host === "metadata.goog"
  ) {
    return { ok: false, error: "Private or local addresses can't be fetched." };
  }

  // Block raw IPv4 private / loopback / link-local / CGNAT / TEST-NET / benchmarking / multicast / reserved ranges.
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const octets = ipv4.slice(1).map((n) => Number(n));
    if (octets.some((n) => n > 255)) {
      return { ok: false, error: "Invalid IP address." };
    }
    const [a, b, c] = octets;
    const isBlocked =
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224;
    if (isBlocked) {
      return { ok: false, error: "Private or loopback IP addresses can't be fetched." };
    }
  }

  // Block IPv4-mapped, IPv4-compatible, NAT64, 6to4, site-local, multicast, ULA, and link-local IPv6 literals.
  if (
    host.includes(":") &&
    (host.startsWith("::ffff:") ||
      /^::[0-9a-f]{1,4}:[0-9a-f]{1,4}$/i.test(host) ||
      host.startsWith("64:ff9b:") ||
      /^2002:/i.test(host) ||
      /^fe[89ab][0-9a-f]:/i.test(host) ||
      /^fec[0-9a-f]:/i.test(host) ||
      /^ff[0-9a-f]{2}:/i.test(host) ||
      /^f[cd][0-9a-f]{0,2}:/i.test(host))
  ) {
    return { ok: false, error: "Private IPv6 addresses can't be fetched." };
  }

  return { ok: true, url: parsed.toString() };
}

/**
 * Cleans scraped Markdown into compact meeting context (strips excessive links/images/noise).
 */
export function cleanScrapedMarkdown(raw: string): {
  text: string;
  truncated: boolean;
} {
  // Cap raw input before regex passes to bound CPU time on huge pages.
  const preCapped = raw.length > 200_000 ? raw.slice(0, 200_000) : raw;
  const cleaned = preCapped
    // Strip markdown images
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    // Unwrap links to keep readable anchor text only
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Drop pure separator/boilerplate lines
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => !/^\s*[-*_=]{3,}\s*$/.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleaned.length <= MAX_SOURCE_CHARS) {
    return { text: cleaned, truncated: false };
  }
  return {
    text: cleaned.slice(0, MAX_SOURCE_CHARS).trimEnd(),
    truncated: true,
  };
}
