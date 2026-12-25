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
  contextSnippet: string;
  negationRisk: boolean;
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

export type DropReason = "missing_quote" | "too_short" | "not_verbatim";

export interface DroppedClaim {
  kind: "action" | "decision";
  text: string;
  reason: DropReason;
  attemptedQuote?: string;
}

export interface VerifiedActionItem {
  id: string;
  text: string;
  owner?: string;
  done: boolean;
  quote: string;
  quoteVerified: true;
  contextSnippet?: string;
  negationRisk?: boolean;
  startMs?: number;
  speakerLabel?: string;
  source: "transcript" | "notes";
}

export interface VerifiedDecision {
  id: string;
  text: string;
  quote: string;
  quoteVerified: true;
  contextSnippet?: string;
  negationRisk?: boolean;
  startMs?: number;
  speakerLabel?: string;
  source: "transcript" | "notes";
}

export interface VerificationReport {
  mode: "quote-checked" | "checklist-fallback";
  totalProposed: number;
  verifiedCount: number;
  droppedCount: number;
  negationWarningCount?: number;
  checkedAt: number;
}

const NEGATION_PATTERN =
  /\b(?:not|never|no|none|neither|nor|don't|dont|doesn't|doesnt|won't|wont|can't|cant|cannot|didn't|didnt|haven't|havent|hasn't|hasnt|hadn't|hadnt|isn't|isnt|aren't|arent|wasn't|wasnt|weren't|werent|shouldn't|shouldnt|wouldn't|wouldnt|couldn't|couldnt|mustn't|mustnt|without|unless|refuse|refused|reject|rejected|cancel|canceled|cancelled|postpone|postponed|delay|delayed|defer|deferred|pause|paused|avoid|halt)\b/i;

const CLAIM_NEGATION_PATTERN =
  /\b(?:not|never|no|none|neither|nor|don't|dont|doesn't|doesnt|won't|wont|can't|cant|cannot|didn't|didnt|haven't|havent|hasn't|hasnt|hadn't|hadnt|isn't|isnt|aren't|arent|wasn't|wasnt|weren't|werent|shouldn't|shouldnt|wouldn't|wouldnt|couldn't|couldnt|mustn't|mustnt|without|unless|refuse|refused|reject|rejected|cancel|canceled|cancelled|postpone|postponed|delay|delayed|defer|deferred|pause|paused|avoid|halt)\b/i;

const CJK_SCRIPT_PATTERN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/;

/**
 * Normalizes text for deterministic literal quote matching (Unicode-safe across all 32 languages):
 * - Lowercases
 * - Converts curly quotes/dashes to ASCII equivalents
 * - Keeps Unicode letters, combining marks, numbers, and apostrophes (so Devanagari, Arabic, CJK, accented Latin stay intact)
 * - Collapses whitespace to single spaces
 */
export function normalizeForQuoteMatch(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFC")
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201F\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, " ")
    .replace(/\.{2,}|\u2026/g, " ")
    .replace(/[^\p{L}\p{M}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function countNormalizedWords(input: string): number {
  const norm = normalizeForQuoteMatch(input);
  return norm ? norm.split(" ").length : 0;
}

function hasSufficientQuoteLength(normQuote: string): boolean {
  const words = normQuote.split(" ").filter(Boolean);
  if (words.length >= MIN_QUOTE_WORDS) return true;
  // Non-whitespace scripts (Chinese, Japanese, Korean, Thai) often have few spaces.
  const compact = normQuote.replace(/\s+/g, "");
  return CJK_SCRIPT_PATTERN.test(compact) && compact.length >= 8;
}

/**
 * Strips leading timestamps and optional known speaker labels an LLM might echo inside a quote,
 * e.g. `[0:41] Kara: "Let's lock..."` -> `Let's lock...`.
 * Preserves content colons such as `"Not happening: ship beta today"`.
 */
export function cleanCandidateQuote(raw: string, knownSpeakers: string[] = []): string {
  let out = raw.trim();
  const hadTimestamp = /^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*/.test(out);
  out = out.replace(/^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*/, "");

  const prefixMatch = out.match(/^([^:]{1,32}):\s+(.+)$/);
  if (prefixMatch) {
    const label = prefixMatch[1].trim();
    const labelLower = label.toLowerCase();
    const isKnown =
      hadTimestamp ||
      /^speaker\s+[a-z0-9]{1,8}$/i.test(label) ||
      knownSpeakers.some((s) => s.toLowerCase() === labelLower);
    if (isKnown) {
      out = prefixMatch[2];
    }
  }

  return out
    .replace(/^["'\u201C\u201D\u2018\u2019]+|["'\u201C\u201D\u2018\u2019]+$/g, "")
    .trim();
}

function extractEnclosingSnippet(fullText: string, rawQuote: string): string {
  const trimmed = fullText.trim();
  if (trimmed.length <= 280) return trimmed;
  const idx = trimmed.toLowerCase().indexOf(rawQuote.toLowerCase());
  if (idx === -1) return trimmed.slice(0, 280);
  const start = Math.max(0, idx - 110);
  const end = Math.min(trimmed.length, idx + rawQuote.length + 110);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < trimmed.length ? "…" : "";
  return `${prefix}${trimmed.slice(start, end).trim()}${suffix}`;
}

function extractEnclosingSentence(fullText: string, rawQuote: string): string {
  const sentences = fullText.split(/(?<=[.!?।])\s+/);
  const normQuote = normalizeForQuoteMatch(rawQuote);
  if (!normQuote) return fullText;
  const needle = ` ${normQuote} `;
  const found = sentences.find((s) => ` ${normalizeForQuoteMatch(s)} `.includes(needle));
  return found ?? fullText;
}

/**
 * Flags potential negation inversion using the FULL untruncated enclosing sentence:
 * checks both a leading window and a short trailing clause around the matched quote.
 * Avoids cross-sentence false positives (e.g. "No worries. Let's ship Tuesday.").
 */
export function detectNegationRisk(
  fullSourceText: string,
  matchedQuote: string,
  claimText?: string,
): boolean {
  const sentence = extractEnclosingSentence(fullSourceText, matchedQuote);
  const normContext = normalizeForQuoteMatch(sentence);
  const normQuote = normalizeForQuoteMatch(matchedQuote);
  if (!normContext || !normQuote) return false;

  const idx = normContext.indexOf(normQuote);
  if (idx === -1) return false;

  const leading = idx > 0 ? normContext.slice(Math.max(0, idx - 70), idx) : "";
  const trailingStart = idx + normQuote.length;
  const trailing = normContext.slice(trailingStart, trailingStart + 40);

  if (!NEGATION_PATTERN.test(leading) && !NEGATION_PATTERN.test(trailing)) {
    return false;
  }

  // Safe if the quote itself or the claim text already explicitly reflects negation.
  if (CLAIM_NEGATION_PATTERN.test(normQuote)) return false;
  if (claimText && CLAIM_NEGATION_PATTERN.test(normalizeForQuoteMatch(claimText))) {
    return false;
  }
  return true;
}

/**
 * Verifies that a quote appears word-for-word (after Unicode-safe punctuation/case normalization)
 * in either a transcript segment or the user's personal notes.
 * Returns both the match and a diagnostic reason when rejected.
 */
export function inspectQuoteMatch(
  rawQuote: string | undefined,
  segments: SourceSegment[],
  speakers: SpeakerEntry[],
  personalNotes = "",
  claimText?: string,
): { match: QuoteMatch } | { match: null; reason: DropReason; attemptedQuote?: string } {
  if (!rawQuote || typeof rawQuote !== "string" || !rawQuote.trim()) {
    return { match: null, reason: "missing_quote" };
  }

  const knownLabels = speakers.flatMap((s) => [s.label, `Speaker ${s.id}`]);
  const cleaned = cleanCandidateQuote(rawQuote, knownLabels);
  const normQuote = normalizeForQuoteMatch(cleaned);
  if (!normQuote) {
    return { match: null, reason: "missing_quote" };
  }

  if (!hasSufficientQuoteLength(normQuote)) {
    return {
      match: null,
      reason: "too_short",
      attemptedQuote: cleaned.slice(0, 180),
    };
  }

  const speakerMap = new Map(speakers.map((s) => [s.id, s.label]));
  const isCjkQuote = CJK_SCRIPT_PATTERN.test(normQuote);
  const needle = isCjkQuote ? normQuote : ` ${normQuote} `;

  // 1. Check single transcript segments first for exact speaker + timestamp attribution.
  for (const seg of segments) {
    const normSeg = ` ${normalizeForQuoteMatch(seg.text)} `;
    if (normSeg.includes(needle)) {
      const fullText = seg.text.trim();
      const contextSnippet = extractEnclosingSnippet(fullText, cleaned);
      return {
        match: {
          quote: cleaned,
          contextSnippet,
          negationRisk: detectNegationRisk(fullText, cleaned, claimText),
          speakerId: seg.speakerId,
          speakerLabel: speakerMap.get(seg.speakerId) ?? `Speaker ${seg.speakerId}`,
          startMs: seg.startMs,
          source: "transcript",
        },
      };
    }
  }

  // 2. Check across adjacent segments (handles quotes spanning a turn boundary).
  for (let i = 0; i < segments.length - 1; i += 1) {
    const merged = `${segments[i].text.trim()} ${segments[i + 1].text.trim()}`;
    const normCombined = ` ${normalizeForQuoteMatch(merged)} `;
    if (normCombined.includes(needle)) {
      const contextSnippet = extractEnclosingSnippet(merged, cleaned);
      return {
        match: {
          quote: cleaned,
          contextSnippet,
          negationRisk: detectNegationRisk(merged, cleaned, claimText),
          speakerId: segments[i].speakerId,
          speakerLabel:
            speakerMap.get(segments[i].speakerId) ?? `Speaker ${segments[i].speakerId}`,
          startMs: segments[i].startMs,
          source: "transcript",
        },
      };
    }
  }

  // 3. Fall back to personal notes written by the user.
  if (personalNotes.trim()) {
    const normNotes = ` ${normalizeForQuoteMatch(personalNotes)} `;
    if (normNotes.includes(needle)) {
      const lines = personalNotes.split("\n");
      const matchingLine =
        lines.find((line) =>
          ` ${normalizeForQuoteMatch(line)} `.includes(needle),
        ) ?? cleaned;
      const fullLine = matchingLine.trim();
      const contextSnippet = extractEnclosingSnippet(fullLine, cleaned);
      return {
        match: {
          quote: cleaned,
          contextSnippet,
          negationRisk: detectNegationRisk(fullLine, cleaned, claimText),
          source: "notes",
        },
      };
    }
  }

  return {
    match: null,
    reason: "not_verbatim",
    attemptedQuote: cleaned.slice(0, 180),
  };
}

/** Convenience wrapper returning the match or null. */
export function findVerifiedQuote(
  rawQuote: string | undefined,
  segments: SourceSegment[],
  speakers: SpeakerEntry[],
  personalNotes = "",
  claimText?: string,
): QuoteMatch | null {
  return inspectQuoteMatch(rawQuote, segments, speakers, personalNotes, claimText)
    .match;
}

/**
 * Verifies AI-proposed action items and decisions deterministically.
 * Every kept item is guaranteed to carry a verbatim quote verified in the source text.
 * Every rejected claim is logged in `droppedClaims` with the exact reason.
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
  droppedClaims: DroppedClaim[];
  verification: VerificationReport;
} {
  const now = input.now ?? Date.now();
  const notes = input.personalNotes ?? "";

  const actionItems: VerifiedActionItem[] = [];
  const decisions: VerifiedDecision[] = [];
  const droppedClaims: DroppedClaim[] = [];
  const seenActionTexts = new Set<string>();
  const seenDecisionTexts = new Set<string>();

  let totalProposed = 0;
  let droppedCount = 0;
  let negationWarningCount = 0;

  for (const item of input.proposedActionItems.slice(0, MAX_ACTION_ITEMS + 6)) {
    if (actionItems.length >= MAX_ACTION_ITEMS) break;
    if (!item || typeof item !== "object") continue;
    const text = typeof item.text === "string" ? item.text.trim() : "";
    if (!text) continue;
    const dedupeKey = normalizeForQuoteMatch(text);
    if (!dedupeKey || seenActionTexts.has(dedupeKey)) continue;

    totalProposed += 1;
    const result = inspectQuoteMatch(
      item.quote,
      input.segments,
      input.speakers,
      notes,
      text,
    );
    if (!result.match) {
      droppedCount += 1;
      if (droppedClaims.length < 8) {
        droppedClaims.push({
          kind: "action",
          text: text.slice(0, 200),
          reason: result.reason,
          attemptedQuote: result.attemptedQuote,
        });
      }
      continue;
    }

    seenActionTexts.add(dedupeKey);
    if (result.match.negationRisk) negationWarningCount += 1;

    actionItems.push({
      id: `ai-${now}-${actionItems.length}`,
      text: text.slice(0, 240),
      owner:
        typeof item.owner === "string" && item.owner.trim()
          ? item.owner.trim().slice(0, 48)
          : undefined,
      done: false,
      quote: result.match.quote.slice(0, 260),
      quoteVerified: true,
      contextSnippet: result.match.contextSnippet,
      negationRisk: result.match.negationRisk || undefined,
      startMs: result.match.startMs,
      speakerLabel: result.match.speakerLabel,
      source: result.match.source,
    });
  }

  for (const dec of input.proposedDecisions.slice(0, MAX_DECISIONS + 4)) {
    if (decisions.length >= MAX_DECISIONS) break;
    if (!dec || typeof dec !== "object") continue;
    const text = typeof dec.text === "string" ? dec.text.trim() : "";
    if (!text) continue;
    const dedupeKey = normalizeForQuoteMatch(text);
    if (!dedupeKey || seenDecisionTexts.has(dedupeKey)) continue;

    totalProposed += 1;
    const result = inspectQuoteMatch(
      dec.quote,
      input.segments,
      input.speakers,
      notes,
      text,
    );
    if (!result.match) {
      droppedCount += 1;
      if (droppedClaims.length < 8) {
        droppedClaims.push({
          kind: "decision",
          text: text.slice(0, 200),
          reason: result.reason,
          attemptedQuote: result.attemptedQuote,
        });
      }
      continue;
    }

    seenDecisionTexts.add(dedupeKey);
    if (result.match.negationRisk) negationWarningCount += 1;

    decisions.push({
      id: `dec-${now}-${decisions.length}`,
      text: text.slice(0, 240),
      quote: result.match.quote.slice(0, 260),
      quoteVerified: true,
      contextSnippet: result.match.contextSnippet,
      negationRisk: result.match.negationRisk || undefined,
      startMs: result.match.startMs,
      speakerLabel: result.match.speakerLabel,
      source: result.match.source,
    });
  }

  return {
    actionItems,
    decisions,
    droppedClaims,
    verification: {
      mode: "quote-checked",
      totalProposed,
      verifiedCount: actionItems.length + decisions.length,
      droppedCount,
      negationWarningCount,
      checkedAt: now,
    },
  };
}
