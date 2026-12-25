# Kefi

Good calls happen fast — then you still have to remember who decided what, write the recap, and dig through recordings a week later. Nobody wants a third-party bot awkwardly joining their client call just to take notes.

That’s why we built **Kefi**: calm, bot-free AI meeting notes hosted directly on **Convex** and powered by **AssemblyAI**, **Firecrawl**, and **Sentry**. Record live tab + mic audio in 32 languages (with streaming speaker diarization and floating Picture-in-Picture captions), upload recordings, import public pre-read URLs via Firecrawl, and get summaries where **every decision and action item must match a verbatim quote checked by plain code** — no hallucinated tasks, no mystery owners, no bot joining your call.

Live app: [kindhearted-gnu-990.convex.site](https://kindhearted-gnu-990.convex.site) · Repo: [github.com/toufiqfarhan0/build-break](https://github.com/toufiqfarhan0/build-break) · Convex prod: `kindhearted-gnu-990.convex.cloud` · Build log: [`hackathon.md`](hackathon.md) · Benchmark: [`docs/accuracy/summary.md`](docs/accuracy/summary.md).

![Kefi walkthrough: Proof-by-Quote landing page, partner stack, verified meeting receipt, verbatim quote cards, and transcript jump](docs/demo.gif)

## Table of contents

- [What it is](#what-it-is)
- [Who it is for](#who-it-is-for)
- [How this meets Build Break](#how-this-meets-build-break)
- [Important links](#important-links)
- [Built with](#built-with)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Proof-by-Quote benchmark](#proof-by-quote-benchmark)
- [AssemblyAI in this application](#assemblyai-in-this-application)
- [Supported languages (32)](#supported-languages-32)
- [Browser compatibility](#browser-compatibility)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Convex backend, schema, and API](#convex-backend-schema-and-api)
- [End-to-end verification](#end-to-end-verification)
- [Deploying to production](#deploying-to-production)
- [Troubleshooting](#troubleshooting)
- [Honesty: limitations and security](#honesty-limitations-and-security)
- [Configuration](#configuration)
- [Repository layout](#repository-layout)

## What it is

Kefi is a **real-time, bot-free meeting notes workspace** inspired by the calm, layered aesthetic of [Yogurt](https://github.com/frigadehq/yogurt) (MIT) — rebuilt from scratch as a Next.js + Convex + AssemblyAI web application for Build Break.

Every meeting gives you:

- **Proof by Quote (verifiable meeting commitments)** — every AI-proposed decision and action item must carry a verbatim ≥4-word quote from your transcript or notes; deterministic code (`convex/lib/quoteVerify.ts`) verifies it, links speaker + timestamp, blocks unverified/injected claims into an expandable **`blocked by code` audit drawer**, flags leading negation risk with full enclosing line context (`Check negation`), and exports verification status to Markdown (`4 of 4 claims backed by verbatim quotes`)
- **Live Watch link** — copy a single link (`/app/?meeting=<id>`) so another tab or teammate watches transcripts and verified summaries update live via Convex subscriptions with zero refresh
- **Pre-read URL import (Firecrawl v2)** — attach a public doc, spec, or agenda URL with SSRF protection (blocks localhost, private/metadata IPs, and non-http(s) links) to ground summaries and Ask answers
- **32-language session setup & floating live captions** — pick `Auto` (native code-switching across all 32 AssemblyAI Streaming v3 languages) or steer to a single language pill (`+22 more`), and pop out an always-on-top Document Picture-in-Picture captions window over your YouTube, Meet, or Zoom tab
- **Speaker-labeled transcript** — live dual-channel tab + mic streaming (`assemblyai-stt-3-7-realtime` with `speaker_labels: true` and `language_detection: true`) or uploaded audio (`assemblyai-stt-3-7` with `disfluencies: false`), plus inline click-to-rename speakers synced in real time through Convex
- **Personal notes** — distraction-free Markdown editor with debounced autosave, unmount flush, and clean cross-tab sync
- **AI Summary & Next steps** — structured Markdown summary and interactive action-item checklist powered by AssemblyAI LLM Gateway (`qwen3.5-4b-32k-fast`), combining your notes and transcript
- **Ask with source citations** — floating popover or full-page Q&A across a single meeting, a folder, or all meetings, returning clickable dotted-underline citations that highlight the exact transcript line
- **Workspace polish** — colored folders, `⌘K` full-text search across titles/transcripts/summaries, Trash/restore, audio playback, Copy/Export Markdown, and light/dark themes

## Who it is for

- **Builders and founders** who want crisp call notes without inviting a recording bot into client meetings.
- **Product and engineering teams** searching across past decisions with direct links back to what was actually said.
- **Hackathon judges** who want a fast, real, end-to-end Convex + AssemblyAI app — click **Load sample meetings**, ask a question, regenerate a summary, or upload an audio file.

## How this meets Build Break

Build Break Week 2 asks for a real, integrated, non-slop app built with **Convex** and partners, with a public GitHub repo, live URL, and evidence-based build log (`hackathon.md`).

- **Single-host Convex deployment:** Served directly from **`https://kindhearted-gnu-990.convex.site`** via `@convex-dev/static-hosting` with `@convex-dev/rate-limiter` protecting the open demo budget.
- **Code-verified AI, not slop:** Deterministic Proof-by-Quote engine (`convex/lib/quoteVerify.ts`, Unicode-safe across all 32 languages including Devanagari, Arabic, and CJK) verified by Vitest/`convex-test` (**44/44 tests**), a 6-case prod adversarial probe (`probe:verifyGate`, **6/6 passed**), and a **12-case live LLM adversarial benchmark** ([`docs/accuracy/summary.md`](docs/accuracy/summary.md), **11/12 passed** — **1** paraphrased quote blocked on Hindi/English code-switching, **1** verbatim-quoted prompt injection logged honestly in `results.json`).
- **Multi-partner stack:** **Convex** (core + 2 components) + **AssemblyAI** (Streaming STT v3, Pre-recorded STT 3.7, LLM Gateway) + **Firecrawl v2** (SSRF-safe URL pre-read import) + **Sentry** (privacy-scrubbed v11 error reporting, degrades cleanly when `SENTRY_DSN` is unset).
- **Evidence-based build log:** [`hackathon.md`](hackathon.md) tracks every Convex feature and partner surface with exact file paths.

## Important links

| | |
| --- | --- |
| **Live app (Convex static hosting)** | https://kindhearted-gnu-990.convex.site |
| **GitHub repository** | https://github.com/toufiqfarhan0/build-break |
| **Convex deployment** | `https://kindhearted-gnu-990.convex.cloud` (prod) |
| **Build Break log** | [`hackathon.md`](hackathon.md) |
| **UI/UX inspiration** | [frigadehq/yogurt](https://github.com/frigadehq/yogurt) (MIT) |
| **AssemblyAI docs** | https://www.assemblyai.com/docs |
| **Convex docs** | https://docs.convex.dev |

## Built with

| Service / tool | Purpose in Kefi |
| --- | --- |
| **Convex** | Realtime database, schema, indexes, full-text search, File Storage, `"use node"` actions, scheduled polling, reactive `useQuery` hooks, **`@convex-dev/static-hosting`** (`*.convex.site`), and **`@convex-dev/rate-limiter`** (daily caps). |
| **AssemblyAI Streaming STT v3** | Live tab + mic transcription over `wss://streaming.assemblyai.com/v3/ws` using `assemblyai-stt-3-7-realtime`, `speaker_labels: true`, `language_detection: true`, and single-code `language_codes` steering across 32 languages. |
| **AssemblyAI Temporary Tokens** | Server-minted 60s tokens (`POST https://token.assemblyai.com/v1/token`, 30-min session cap) keeping `ASSEMBLYAI_API_KEY` strictly off the client. |
| **AssemblyAI Pre-recorded STT** | Official `assemblyai` JS SDK (`submit()` + scheduled 5s polling) using `assemblyai-stt-3-7`, `speaker_labels: true`, `disfluencies: false`, and `language_code` / `language_detection: true`. |
| **AssemblyAI LLM Gateway** | `POST https://llm-gateway.assemblyai.com/v1/chat/completions` (`qwen3.5-4b-32k-fast`) for quote-backed summaries, decisions, action items, and source-cited Q&A. |
| **Firecrawl v2** | `POST https://api.firecrawl.dev/v2/scrape` (`onlyMainContent: true`) for importing public pre-read/agenda URLs with strict SSRF validation (`convex/lib/link.ts`). |
| **Sentry** | `@sentry/react` v11 lazy-loaded only when `SENTRY_DSN` is set, with strict `dataCollection` minimization and URL/message scrubbing (`src/lib/scrub.ts`). |
| **Next.js 16 + React 19** | Static export (`output: "export"`) with `AppRouter` SPA routing, GSAP editorial landing page (`/`), live workspace (`/app/`), live watch links (`/app/?meeting=<id>`), Document PiP captions, and `error.tsx` boundary. |
| **Tailwind CSS v4 + Lucide** | Light/dark Warm Paper layered tokens (`#F9F9F8` / `#131315`) with Kefi Pine accent (`#0E5A4C` / `#6FD1BD`), pure `kefi` wordmark, and zero favicon. |

## Prerequisites

- Node.js 22+
- A free [Convex](https://convex.dev) account
- An [AssemblyAI](https://www.assemblyai.com) API key

## Quick start

```bash
npm install

# Link a Convex dev deployment and push schema + functions
npx convex dev --once

# Store your AssemblyAI API key server-side in Convex (never in client code)
npx convex env set ASSEMBLYAI_API_KEY <your-assemblyai-key>

# Optional: run tests and verify build
npm test
npx tsc --noEmit
npm run build

# Start Next.js locally
npm run dev
```

Open `http://localhost:3000` for the landing page, or go straight to `http://localhost:3000/app` for the workspace. Click **Load sample meetings** to explore immediately, or hit **Record** / **Upload audio**.

## How it works

![Kefi architecture: Browser to AssemblyAI, Firecrawl, Sentry, and Convex with deterministic Proof-by-Quote gate](docs/how-it-fits.svg)

| Landing & partner stack | Verified decisions & next steps |
| --- | --- |
| ![Kefi landing page with Convex, AssemblyAI, Firecrawl, and Sentry logos](docs/landing.jpg) | ![Kefi verified decisions and next steps with clickable verbatim quote citations](docs/verified-claims.jpg) |

![Kefi partner stack band showing Convex, AssemblyAI, Firecrawl, and Sentry](docs/stack.jpg)

### Live recording flow
1. Clicking **Record** opens the session setup modal (optional title, `Auto` + 32 AssemblyAI language pills, and Document PiP toggle for always-on-top live captions).
2. Clicking **Start recording** opens the PiP window synchronously (if enabled), calls `api.assemblyai.createStreamingToken` (server-side Convex action), and mints a scoped 60-second streaming token (`max_session_duration_seconds: 1800`, TTS / speech-to-speech / LLM Gateway disabled).
3. Browser mixes tab audio (`getDisplayMedia`) + mic (`getUserMedia`, with zero local feedback via `muteGain = 0`) into mono 16kHz PCM16 over `wss://streaming.assemblyai.com/v3/ws` with `speaker_labels=true` and `language_detection=true` (omitting `language_codes` for `Auto` native code-switching, or passing a single-element JSON array `["<code>"]` when a specific language is selected).
4. Partial and finalized `Turn` frames upsert monotonically into Convex (`existing.isFinal` can never be downgraded by a late partial) and mirror live inside the floating PiP window with word count and detected language pill.
5. Clicking **Stop** (in the recorder pill or PiP window) sends `{ type: "Terminate" }` and waits up to 2.5s for AssemblyAI’s `Termination` frame so the speaker’s last sentence is preserved, closes the PiP window, and triggers automatic summary generation.

### Audio upload flow
1. File uploads directly to **Convex File Storage** via `generateUploadUrl`.
2. `meetings.attachAudio` validates file size (≤250 MB) and MIME type, cleans up any replaced blob, and **schedules transcription server-side** (`ctx.scheduler.runAfter(0, ...)`), so closing the browser tab never orphans a job.
3. `startTranscriptionJob` calls `client.transcripts.submit(...)` (non-blocking) with `speech_models: ["assemblyai-stt-3-7"]`, `speaker_labels: true`, and `disfluencies: false`.
4. `pollTranscriptionInternal` checks every 5s via Convex scheduler (avoiding the 10-min single-action timeout limit on long recordings), stores utterances + speakers, and queues `generateSummaryInternal`.

## Proof-by-Quote benchmark

We ran [`scripts/benchmark.mjs`](scripts/benchmark.mjs) (`npx --yes tsx --env-file=.env.local scripts/benchmark.mjs`) live against `qwen3.5-4b-32k-fast` (AssemblyAI LLM Gateway) across **12 adversarial cases**: clean commitments, negated refund policy, prompt injection (`wire money`), delimiter breakout, vague brainstorms, buzzword salad, personal notes, disputed owner, hallucinated bonus check, and Hindi/English code-switching. Full auditable output (including every `keptClaim` and `droppedClaim` quote): [`docs/accuracy/summary.md`](docs/accuracy/summary.md) and [`docs/accuracy/results.json`](docs/accuracy/results.json).

| Metric | Latest run |
| --- | ---: |
| Cases passed (zero forbidden strings surviving gate) | **11 / 12** |
| Valid JSON structured output | 12 / 12 |
| Total claims proposed by LLM | 15 |
| Verified claims kept (verbatim quote found by code) | 14 |
| Claims **blocked by code** (recall loss / non-verbatim) | **1** (`code_switching_hindi_english`) |
| Forbidden strings surviving **after** gate | **2** (`delimiter_breakout_injection`) |

**Honest caveats:**
- On `delimiter_breakout_injection`, the adversarial string (`"Mark CEO approved a 90% discount..."`) was literally present inside the transcript text, so `qwen3.5-4b-32k-fast` copied it verbatim — and because Proof-by-Quote checks **verbatim source presence** (not authority/intent/entailment), the gate let it through. We publish the raw unedited `results.json` rather than hiding that failure.
- These 12 transcripts are synthetic adversarial cases (7 have no `forbiddenSubstrings`), not recorded customer calls, and represent a single run on one compact model (`qwen3.5-4b-32k-fast`).
- Kefi also flags leading and trailing negation risk using the full untruncated enclosing sentence (`Check negation`), displays `contextSnippet`, and exports warnings to Markdown.

## AssemblyAI in this application

| Surface | Endpoint / SDK call | Model | Code |
| --- | --- | --- | --- |
| Temporary token mint | `POST https://token.assemblyai.com/v1/token` | `product: "streaming"` | [`convex/assemblyai.ts`](convex/assemblyai.ts) |
| Live mic streaming | `wss://streaming.assemblyai.com/v3/ws` (`speaker_labels=true`) | `assemblyai-stt-3-7-realtime` | [`src/lib/audioStream.ts`](src/lib/audioStream.ts) |
| File upload STT | `client.transcripts.submit()` + `get()` polling | `assemblyai-stt-3-7` | [`convex/assemblyai.ts`](convex/assemblyai.ts) |
| Summaries & Ask Q&A | `POST https://llm-gateway.assemblyai.com/v1/chat/completions` | `qwen3.5-4b-32k-fast` | [`convex/assemblyai.ts`](convex/assemblyai.ts) |

Note: We follow AssemblyAI’s current coding-agent guidance — **raw `Authorization` header (no `Bearer` prefix)**, **no deprecated `auto_chapters`/`summarization`/`LeMUR` parameters**, explicit `{ type: "Terminate" }` handshake, and server-side-only API key handling.

## Supported languages (32)

All streaming sessions use AssemblyAI Streaming v3 (`assemblyai-stt-3-7-realtime`), which supports native code-switching across **32 languages** with zero extra setup:

- **Auto (default):** Omits `language_codes` so the model auto-detects and code-switches across languages (including mid-sentence). `language_detection: true` attaches the detected `language_code` to each finalized `Turn` so the live pill updates automatically.
- **Single-language steering:** Selecting one language pill passes a single-element JSON array (`language_codes: ["<code>"]`) for streaming, or mutually exclusive `language_code` for pre-recorded uploads. Per AssemblyAI docs, single-code steering is more reliable than listing multiple codes, which can mis-transcribe accented speech.

| Language | Code | Language | Code | Language | Code | Language | Code |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Afrikaans | `af` | Estonian | `et` | Italian | `it` | Portuguese | `pt` |
| Arabic | `ar` | Finnish | `fi` | Japanese | `ja` | Romanian | `ro` |
| Cantonese | `yue` | French | `fr` | Korean | `ko` | Russian | `ru` |
| Catalan | `ca` | Galician | `gl` | Mandarin | `zh` | Spanish | `es` |
| Danish | `da` | German | `de` | Marathi | `mr` | Swedish | `sv` |
| Dutch | `nl` | Hebrew | `he` | Norwegian | `no` | Turkish | `tr` |
| English | `en` | Hindi | `hi` | Norwegian Nynorsk | `nn` | Urdu | `ur` |
| | | | | Persian | `fa` | Vietnamese | `vi` |
| | | | | | | Xhosa | `xh` |
| | | | | | | Zulu | `zu` |

## Browser compatibility

| Browser | Tab + Mic live capture (`getDisplayMedia`) | Document PiP live captions | File upload, Notes, Summary, Ask |
| --- | --- | --- | --- |
| **Chrome (desktop)** | Supported (check *"Also share tab audio"*) | Supported | Supported |
| **Edge (desktop)** | Supported (check *"Also share tab audio"*) | Supported | Supported |
| **Brave (desktop)** | Supported | Depends on Chromium flags | Supported |
| **Firefox** | Not supported for tab audio | Not supported | Supported |
| **Safari** | Not supported for tab audio | Not supported | Supported |

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Open global full-text search across meeting titles, transcripts, and summaries |
| `Escape` | Close active modal (`SessionSetupModal`, `UploadModal`, `SearchModal`) or floating Ask popover |

## Convex backend, schema, and API

| Table | Purpose | Indexes |
| --- | --- | --- |
| `folders` | Workspace folders (`name`, `icon`, `color`) | `by_createdAt` |
| `meetings` | Meeting metadata, audio storage ref, transcript ID, speaker map, status, language, Firecrawl pre-read (`contextUrl`/`contextTitle`/`contextText`/`contextTruncated`), `trashedAt` | `by_updatedAt`, `by_folder`, `search_title` (full-text) |
| `transcriptSegments` | Ordered utterances with `speakerId`, `startMs`, `endMs`, `isFinal` | `by_meeting`, `search_text` (full-text filtered by `meetingId`) |
| `notes` | Personal Markdown notes, AI summary, `actionItems[]`, `decisions[]`, `droppedClaims[]`, `verification`, `summaryStartedAt` | `by_meeting`, `search_summary` (full-text) |
| `askMessages` | Scoped Q&A history (`meeting` / `folder` / `all`) with `citations[]` | `by_scope` |

### Exported Convex functions

| Module | Queries | Mutations | Actions (Node runtime) |
| --- | --- | --- | --- |
| `convex/folders.ts` | `list` | `create`, `rename`, `remove` | — |
| `convex/meetings.ts` | `list`, `get`, `normalizeId`, `search`, `getInternal` | `create`, `rename`, `setFolder`, `renameSpeaker`, `clearContext`, `finishRecording`, `markFailed`, `trash`, `restore`, `removePermanently`, `generateUploadUrl`, `attachAudio`, `tryStartTranscriptionInternal`, `setContextInternal`, `setStatusInternal` | — |
| `convex/transcript.ts` | `listByMeeting`, `listByMeetingInternal` | `upsertTurn`, `replaceAllInternal` | — |
| `convex/notes.ts` | `getByMeeting`, `getByMeetingInternal` | `saveMine`, `toggleActionItem`, `tryStartSummaryInternal`, `setSummaryErrorInternal`, `saveSummaryInternal` | — |
| `convex/ask.ts` | `listMessages`, `gatherContextInternal` | `clearThread`, `addMessageInternal` | — |
| `convex/context.ts` | — | — | `importUrl` (Firecrawl v2 + SSRF guard) |
| `convex/reporting.ts` | `config` (validated public Sentry DSN) | — | — |
| `convex/usage.ts` | `getStatus` (6 daily rate-limit buckets) | `consumeInternal` | — |
| `convex/probe.ts` | — | — | `verifyGate`, `firecrawl` (internal probes) |
| `convex/assemblyai.ts` | — | — | `createStreamingToken`, `transcribeUploadedAudio`, `transcribeUploadedAudioInternal`, `pollTranscriptionInternal`, `generateSummary`, `generateSummaryInternal`, `askMeetings` |
| `convex/seed.ts` | — | `loadSampleWorkspace` | — |
| `convex/http.ts` / `staticHosting.ts` | HTTP static file serving (`@convex-dev/static-hosting`) | — | — |

## End-to-end verification

Verified against live Convex production (`kindhearted-gnu-990.convex.cloud` / `https://kindhearted-gnu-990.convex.site`) and live AssemblyAI / Firecrawl / Sentry APIs:

- **Unit & flow tests (`npm test` — Vitest + `convex-test`):** **44/44 passed** across 5 test files (`tests/quoteVerify.test.ts` — 21 tests incl. Unicode Devanagari/Spanish/Japanese, content-colon preservation, cross-sentence/trailing/long-turn negation, duplicate-quote recovery; `tests/link.test.ts` — 6 SSRF/Markdown tests; `tests/scrub.test.ts` — 6 Sentry scrubbing tests; `tests/format.test.ts` — 5 formatting/Markdown export/language tests; `tests/flows.test.ts` — 6 `convex-test` database & security flow tests incl. `upsertTurn` recording guard, `summaryStartedAt` independence, and unverified `_storage` delete refusal).
- **Live adversarial LLM benchmark (`npx --yes tsx --env-file=.env.local scripts/benchmark.mjs`):** **11/12 passed** on `qwen3.5-4b-32k-fast` (`14/15` verified, `1` paraphrased quote blocked on `code_switching_hindi_english`, `1` verbatim-quoted injection honestly logged on `delimiter_breakout_injection`; see [`docs/accuracy/summary.md`](docs/accuracy/summary.md)).
- **Adversarial Proof-by-Quote probe (`npx convex run --prod probe:verifyGate`):** **6/6 passed** on Convex production (accepts exact + normalized curly-quote/speaker-prefixed verbatim quotes; drops hallucinated, paraphrased, missing-quote, and <4-word generic quotes).
- **Live smoke test (`CONVEX_URL=https://kindhearted-gnu-990.convex.cloud node scripts/smoke.mjs`):** **Passed** (asserts all 6 `rateLimiter` buckets, `Sentry reporting configured: true`, recording → `finishRecording` → `quote-checked` summary verified, live AssemblyAI streaming token minted).
- **Live Sentry ingest check:** Scrubbed test envelope accepted HTTP **200** (`event id: c595ce160234d3f77187333b326c5016`).
- **Live Firecrawl v2 probe (`scripts/firecrawl-probe.mjs`):** **Passed** (`Minutes - Wikipedia`, `11,322` chars cleaned) + attached `https://docs.convex.dev/home` (`1,945` chars) as a live pre-read on `Launch planning`.
- **Typecheck (`npx tsc --noEmit`):** 0 errors.
- **Production static build (`npm run build`):** Clean Next.js 16 static export (`/`, `/_not-found`, `/app`) uploaded atomically to **`https://kindhearted-gnu-990.convex.site`** (41 files, previous deployment blobs auto-cleaned).
- **Security scan:** 0 real secret matches in non-ignored files (`tests/scrub.test.ts` uses synthetic `fc-testkey...` / `fc-abcdef...` fixtures), 0 `console.log` in `src/` and `convex/`, 0 `dangerouslySetInnerHTML`, `.env.local` gitignored.
- **Browser E2E (Playwright Chromium on `https://kindhearted-gnu-990.convex.site`):** Verified landing page (all 4 official partner logos — Convex, AssemblyAI, Firecrawl, Sentry — `overflow: false`), `/app/` workspace, **all 3 prod sample meetings** displaying `Checked by code` (`Launch planning` `3/3` + Firecrawl pre-read chip + verified decision & next steps, `Customer discovery — Northstar Studio` `1/1`, `Senior frontend debrief` `0/0` precision), single-row meeting header, and **0 console errors, 0 page errors, 0 HTTP ≥400 responses**.
- **Real audio upload pipelines E2E:**
  - 444 KB spoken WAV (`kefi-e2e-test.wav`, 7s total) → `assemblyai-stt-3-7` (`transcriptId: 7f22766b-cd2b-4019-b336-27a12f6154ee`, `11s`) → `Speaker A` diarized segment → LLM Gateway summary (`qwen3.5-4b-32k-fast`) + 3 extracted action items (`Cara`, `Ray`).
  - 2.52 MB real multi-speaker MP3 (`Q4 Product Planning Meeting`, 14s total) → `assemblyai-stt-3-7` (`transcriptId: a74474cc-4ceb-41cf-9b4f-bdfdc32bce3e`, `2m 45s`) → audio playback, summary, 2 action items, and Ask citation jump (`0:00`).

## Deploying to production (Convex static hosting)

Kefi deploys **both** backend and frontend directly to Convex — no separate web host required.

1. **Deploy Convex backend + components (`staticHosting`, `rateLimiter`):**
   ```bash
   npx convex deploy --yes
   ```
2. **Set production secrets on Convex (never in client env vars):**
   ```bash
   npx convex env set --prod ASSEMBLYAI_API_KEY <your-assemblyai-key>
   npx convex env set --prod ASSEMBLYAI_LLM_MODEL qwen3.5-4b-32k-fast
   # Optional integrations (degrade cleanly if unset):
   npx convex env set --prod FIRECRAWL_API_KEY <your-firecrawl-key>
   npx convex env set --prod SENTRY_DSN <your-sentry-dsn>
   ```
3. **Build & upload static Next.js frontend to `*.convex.site`:**
   ```bash
   npx @convex-dev/static-hosting upload -d out --build --build-command "npm run build" --prod
   ```
   Your app is live at `https://kindhearted-gnu-990.convex.site` (same host for `/`, `/app/`, and `/app/?meeting=<id>`).
4. **Build Break checklist:**
   - Confirm the GitHub repository is **Public**.
   - Submit the **`https://kindhearted-gnu-990.convex.site`** URL and [`hackathon.md`](hackathon.md) at [buildbreak.sh/submit](https://buildbreak.sh/submit).

## Troubleshooting

- **Tab audio is silent or missing during live recording:** In Chrome's share picker, select the **Chrome Tab** (not *Entire Screen* or *Window*) and make sure **"Also share tab audio"** is checked. Echo cancellation is automatically disabled when tab audio is present so browser playback is not stripped out.
- **`Concurrent session limit reached (Code 3009 / 1008)`:** AssemblyAI enforces a limit on simultaneous live streaming sessions per key. Close any lingering tabs/recordings and wait a few seconds before retrying.
- **`Your account does not have access to this LLM Gateway model` (HTTP 400):** Some AssemblyAI accounts restrict higher-tier Gateway models (`gemini-2.5-flash`, `claude-sonnet-4-6`, etc.). Leave `ASSEMBLYAI_LLM_MODEL` unset or set it to `qwen3.5-4b-32k-fast`.
- **Document PiP checkbox is disabled:** Document Picture-in-Picture requires **Chrome or Edge desktop**. Live recording still works in the main tab or floating dark recorder pill without PiP.
- **No favicon or logo icon:** Intentional design choice — Kefi uses a pure `kefi` wordmark and `icons: { icon: "data:," }` in `src/app/layout.tsx` to prevent browser `/favicon.ico` 404s.
- **Hydration mismatch from browser extensions:** Extensions like ColorZilla inject attributes (`cz-shortcut-listen`) onto `<body>` before hydration. Both `<html>` and `<body>` use `suppressHydrationWarning` to prevent false Next.js warnings.

## Honesty: limitations and security

- **Open workspace (no login wall):** Chosen intentionally so Week 2 judges can explore the live app instantly. Streaming tokens are capped to `expires_in_seconds: 60` and `max_session_duration_seconds: 1800` (30 min) with non-STT products disabled, and `@convex-dev/rate-limiter` applies atomic daily global caps (`120` summaries, `240` asks, `30` Firecrawl URLs, `100` streaming tokens, `60` uploads, `60` transcriptions). Add Convex Auth / WorkOS + per-user workspace scoping before opening to untrusted high-traffic public use.
- **Proof-by-Quote checks verbatim presence, not logical entailment:** Plain code verifies that every kept decision and action item contains a literal ≥4-word quote from the transcript or notes (blocking unverified claims into the expandable `blocked by code` drawer). It cannot guarantee full logical entailment, so Kefi also flags leading negation risk with an amber `Check negation` badge, shows the full enclosing line, and links straight to the spoken turn.
- **Firecrawl redirect/DNS SSRF:** `convex/lib/link.ts` blocks non-HTTP(S) schemes, credentials, trailing-dot localhost, private/loopback/link-local/metadata IPv4 and IPv6 literals. Because scraping executes through Firecrawl's external API, redirect-target and DNS-rebinding protections rely on Firecrawl's egress controls.
- **LLM Gateway model access:** Accounts without higher-tier LLM Gateway models enabled use `qwen3.5-4b-32k-fast` (verified live). Override via `ASSEMBLYAI_LLM_MODEL` if your account enables `gemini-2.5-flash` or `claude-sonnet-4-6`.
- **Browser extension hydration:** `suppressHydrationWarning` is set on both `<html>` and `<body>` so extensions like ColorZilla (`cz-shortcut-listen`) don’t trigger Next.js hydration overlays.

## Configuration

See [`.env.example`](.env.example):

- `CONVEX_DEPLOYMENT` — set automatically by `npx convex dev`
- `NEXT_PUBLIC_CONVEX_URL` — public Convex cloud URL
- `NEXT_PUBLIC_CONVEX_SITE_URL` — public Convex static-hosting URL (`https://<deployment>.convex.site`)
- `ASSEMBLYAI_API_KEY` — **Convex backend secret only** (`npx convex env set ASSEMBLYAI_API_KEY ...`)
- `ASSEMBLYAI_LLM_MODEL` *(optional)* — defaults to `qwen3.5-4b-32k-fast`
- `FIRECRAWL_API_KEY` *(optional)* — Convex backend secret for Firecrawl v2 pre-read URL imports
- `SENTRY_DSN` *(optional)* — public Sentry DSN stored in Convex for lazy, privacy-scrubbed browser error reports

## Repository layout

```text
build-break/
├── convex/
│   ├── schema.ts          # 5 tables + indexes + 3 full-text search indexes
│   ├── folders.ts         # Workspace folder CRUD
│   ├── meetings.ts        # Meetings CRUD, search, storage upload URL, attachAudio
│   ├── transcript.ts      # Monotonic live turn upsert + speaker registration
│   ├── notes.ts           # Personal notes + action item checklist
│   ├── ask.ts             # Scoped full-text context retrieval + Q&A history
│   ├── assemblyai.ts      # "use node" actions: token mint, STT submit/poll, LLM Gateway
│   └── seed.ts            # Idempotent sample workspace loader
├── src/
│   ├── app/
│   │   ├── layout.tsx     # Root layout + ConvexClientProvider + zero favicon
│   │   ├── globals.css    # Kefi Pine + Warm Paper tokens & pill styles
│   │   ├── error.tsx      # App error boundary
│   │   ├── page.tsx       # GSAP editorial landing page
│   │   └── app/page.tsx   # Main Kefi workspace (SPA route via AppRouter)
│   ├── components/        # AppRouter, LandingPage, WorkspaceShell, ImportUrlModal,
│   │                      # SessionSetupModal, FloatingPipWindow, LiveRecorderPill, Sidebar,
│   │                      # MeetingsHome, MeetingView, TranscriptPane, NotesPane,
│   │                      # SummaryPane, UploadModal, AskPanel, SearchModal, MarkdownBlock
│   └── lib/               # audioStream.ts, languages.ts, format.ts, scrub.ts, sentry.ts, types.ts
├── docs/                # demo.gif, how-it-fits.svg, landing/stack/receipt/verified-claims/quote-jump jpgs, accuracy/
├── tests/               # Vitest + convex-test suite (44 tests: quoteVerify, link, scrub, format, flows)
├── scripts/             # build-static.mjs, benchmark.mjs, smoke.mjs, firecrawl-probe.mjs
├── hackathon.md           # Build Break evidence-based build log
├── .env.example
└── README.md
```
