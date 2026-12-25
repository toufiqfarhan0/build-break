import { MAX_ACTION_ITEMS, MAX_DECISIONS, MIN_QUOTE_WORDS } from "./limits";

export interface SourceSegment {
  speakerId: string;
  text: string;
  startMs: number;
  endMs?: number;
}

export interface SpeakerEntry {
  id: string;
  label: string;
}

export interface QuoteMatch {
  quote: string;
  speakerId?: string;
  speakerLabel?: string;
  startMs?: number;
  source: "transcript" | "notes";
}

export interface ProposedClaim {
  text?: string;
  owner?: string;
  quote?: string;
}

export interface VerifiedActionItem {
  id: string;
  text: string;
  owner?: string;
  done: boolean;
  quote: string;
  quoteVerified: true;
  startMs?: number;
  speakerLabel?: string;
  source: "transcript" | "notes";
}

export interface VerifiedDecision {
  id: string;
  text: string;
  quote: string;
  quoteVerified: true;
  startMs?: number;
  speakerLabel?: string;
  source: "transcript" | "notes";
}

export interface VerificationReport {
  mode: "quote-checked" | "checklist-fallback";
  totalProposed: number;
  verifiedCount: number;
  droppedCount: number;
  checkedAt: number;
}

/**
 * Normalizes text for deterministic literal quote matching:
 * - Lowercases
 * - Converts curly quotes/dashes to ASCII equivalents
 * - Strips punctuation so minor transcript comma/period differences don't cause false drops
 * - Collapses whitespace to single spaces
 */
export function normalizeForQuoteMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201F\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, " ")
    .replace(/\.{2,}|\u2026/g, " ")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function countNormalizedWords(input: string): number {
  const norm = normalizeForQuoteMatch(input);
  return norm ? norm.split(" ").length : 0;
}

/**
 * Strips leading speaker labels or timestamps an LLM might echo inside a quote,
 * e.g. `[0:41] Kara: "Let's lock..."` -> `Let's lock...`.
 */
export function cleanCandidateQuote(raw: string): string {
  return raw
    .trim()
    .replace(/^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*/g, "")
    .replace(/^[^:]{1,32}:\s+/, "")
    .replace(/^["'\u201C\u201D\u2018\u2019]+|["'\u201C\u201D\u2018\u2019]+$/g, "")
    .trim();
}

/**
 * Verifies that a quote actually appears word-for-word (after punctuation/case normalization)
 * in either a transcript segment or the user's personal notes.
 * Returns null if the quote is missing, too short (< MIN_QUOTE_WORDS), or fabricated.
 */
export function findVerifiedQuote(
  rawQuote: string | undefined,
  segments: SourceSegment[],
  speakers: SpeakerEntry[],
  personalNotes = "",
): QuoteMatch | null {
  if (!rawQuote || typeof rawQuote !== "string") return null;

  const cleaned = cleanCandidateQuote(rawQuote);
  const normQuote = normalizeForQuoteMatch(cleaned);
  if (!normQuote) return null;

  const words = normQuote.split(" ");
  if (words.length < MIN_QUOTE_WORDS) return null;

  const speakerMap = new Map(speakers.map((s) => [s.id, s.label]));
  const paddedNeedle = ` ${normQuote} `;

  // 1. Check single transcript segments first for exact speaker + timestamp attribution.
  for (const seg of segments) {
    const normSeg = ` ${normalizeForQuoteMatch(seg.text)} `;
    if (normSeg.includes(paddedNeedle)) {
      return {
        quote: cleaned,
        speakerId: seg.speakerId,
        speakerLabel: speakerMap.get(seg.speakerId) ?? `Speaker ${seg.speakerId}`,
        startMs: seg.startMs,
        source: "transcript",
      };
    }
  }

  // 2. Check across adjacent segments (handles quotes that span a speaker turn boundary).
  for (let i = 0; i < segments.length - 1; i += 1) {
    const combined = ` ${normalizeForQuoteMatch(`${segments[i].text} ${segments[i + 1].text}`)} `;
    if (combined.includes(paddedNeedle)) {
      return {
        quote: cleaned,
        speakerId: segments[i].speakerId,
        speakerLabel:
          speakerMap.get(segments[i].speakerId) ?? `Speaker ${segments[i].speakerId}`,
        startMs: segments[i].startMs,
        source: "transcript",
      };
    }
  }

  // 3. Fall back to personal notes written by the user.
  if (personalNotes.trim()) {
    const normNotes = ` ${normalizeForQuoteMatch(personalNotes)} `;
    if (normNotes.includes(paddedNeedle)) {
      return {
        quote: cleaned,
        source: "notes",
      };
    }
  }

  return null;
}

/**
 * Verifies AI-proposed action items and decisions deterministically.
 * Every kept item is guaranteed to carry a verbatim quote verified in the source text.
 * Any fabricated, unquoted, or under-specified claim is dropped and counted transparently.
 */
export function verifyMeetingClaims(input: {
  proposedActionItems: ProposedClaim[];
  proposedDecisions: ProposedClaim[];
  segments: SourceSegment[];
  speakers: SpeakerEntry[];
  personalNotes?: string;
  now?: number;
}): {
  actionItems: VerifiedActionItem[];
  decisions: VerifiedDecision[];
  verification: VerificationReport;
} {
  const now = input.now ?? Date.now();
  const notes = input.personalNotes ?? "";

  const actionItems: VerifiedActionItem[] = [];
  const decisions: VerifiedDecision[] = [];
  const seenActionTexts = new Set<string>();
  const seenDecisionTexts = new Set<string>();

  let totalProposed = 0;
  let droppedCount = 0;

  for (const item of input.proposedActionItems.slice(0, MAX_ACTION_ITEMS + 6)) {
    if (actionItems.length >= MAX_ACTION_ITEMS) break;
    if (!item || typeof item !== "object") continue;
    const text = typeof item.text === "string" ? item.text.trim() : "";
    if (!text) continue;
    const dedupeKey = normalizeForQuoteMatch(text);
    if (!dedupeKey || seenActionTexts.has(dedupeKey)) continue;
    seenActionTexts.add(dedupeKey);

    totalProposed += 1;
    const match = findVerifiedQuote(item.quote, input.segments, input.speakers, notes);
    if (!match) {
      droppedCount += 1;
      continue;
    }

    actionItems.push({
      id: `ai-${now}-${actionItems.length}`,
      text: text.slice(0, 240),
      owner:
        typeof item.owner === "string" && item.owner.trim()
          ? item.owner.trim().slice(0, 48)
          : undefined,
      done: false,
      quote: match.quote.slice(0, 260),
      quoteVerified: true,
      startMs: match.startMs,
      speakerLabel: match.speakerLabel,
      source: match.source,
    });
  }

  for (const dec of input.proposedDecisions.slice(0, MAX_DECISIONS + 4)) {
    if (decisions.length >= MAX_DECISIONS) break;
    if (!dec || typeof dec !== "object") continue;
    const text = typeof dec.text === "string" ? dec.text.trim() : "";
    if (!text) continue;
    const dedupeKey = normalizeForQuoteMatch(text);
    if (!dedupeKey || seenDecisionTexts.has(dedupeKey)) continue;
    seenDecisionTexts.add(dedupeKey);

    totalProposed += 1;
    const match = findVerifiedQuote(dec.quote, input.segments, input.speakers, notes);
    if (!match) {
      droppedCount += 1;
      continue;
    }

    decisions.push({
      id: `dec-${now}-${decisions.length}`,
      text: text.slice(0, 240),
      quote: match.quote.slice(0, 260),
      quoteVerified: true,
      startMs: match.startMs,
      speakerLabel: match.speakerLabel,
      source: match.source,
    });
  }

  return {
    actionItems,
    decisions,
    verification: {
      mode: "quote-checked",
      totalProposed,
      verifiedCount: actionItems.length + decisions.length,
      droppedCount,
      checkedAt: now,
    },
  };
}
