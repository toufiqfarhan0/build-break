# Kefi

Good calls happen fast — then you still have to remember who decided what, write the recap, and dig through recordings a week later. Nobody wants a third-party bot awkwardly joining their client call just to take notes.

That’s why we built **Kefi**: calm, bot-free AI meeting notes powered by **Convex** and **AssemblyAI**. Record live tab + mic audio (with streaming speaker diarization, 32-language support, and optional always-on-top Picture-in-Picture live captions), upload an existing MP3/M4A/WAV/WebM recording, jot your own rough notes, get a structured summary with action items, and ask questions across one meeting, a folder, or your whole workspace — with clickable dotted-underline citations that jump straight to the exact transcript line.

Live app: [kefi-nu.vercel.app](https://kefi-nu.vercel.app) · Repo: [github.com/toufiqfarhan0/build-break](https://github.com/toufiqfarhan0/build-break) · Convex prod: `kindhearted-gnu-990.convex.cloud` · Build log: [`hackathon.md`](hackathon.md).

## Table of contents

- [What it is](#what-it-is)
- [Who it is for](#who-it-is-for)
- [How this meets Build Break](#how-this-meets-build-break)
- [Important links](#important-links)
- [Built with](#built-with)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [How it works](#how-it-works)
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

Build Break Week 1 asks for a **new app** built with **Convex** and **at least one partner**, with a public GitHub repo, live URL, and evidence-based build log (`hackathon.md`).

- **Brand-new app:** Started December 20, 2026 in `build-break` (Next.js App Router + Convex + AssemblyAI).
- **Single partner, deep integration:** Uses **AssemblyAI** across three distinct product surfaces — **Streaming STT v3**, **Pre-recorded STT**, and **LLM Gateway** — with zero other third-party AI API keys.
- **Evidence-based build log:** [`hackathon.md`](hackathon.md) tracks every Convex feature and AssemblyAI surface with exact file paths.

## Important links

| | |
| --- | --- |
| **Live app** | https://kefi-nu.vercel.app |
| **GitHub repository** | https://github.com/toufiqfarhan0/build-break |
| **Convex deployment** | `https://kindhearted-gnu-990.convex.cloud` (prod) |
| **Build Break log** | [`hackathon.md`](hackathon.md) |
| **UI/UX inspiration** | [frigadehq/yogurt](https://github.com/frigadehq/yogurt) (MIT) |
| **AssemblyAI docs** | https://www.assemblyai.com/docs |
| **Convex docs** | https://docs.convex.dev |

## Built with

| Service / tool | Purpose in Kefi |
| --- | --- |
| **Convex** | Realtime database, schema, indexes, full-text search, File Storage, `"use node"` actions, scheduled polling, reactive `useQuery` hooks. |
| **AssemblyAI Streaming STT v3** | Live tab + mic transcription over `wss://streaming.assemblyai.com/v3/ws` using `assemblyai-stt-3-7-realtime`, `speaker_labels: true`, `language_detection: true`, and single-code `language_codes` steering across 32 languages. |
| **AssemblyAI Temporary Tokens** | Server-minted 60s tokens (`POST https://token.assemblyai.com/v1/token`, 30-min session cap) keeping `ASSEMBLYAI_API_KEY` strictly off the client. |
| **AssemblyAI Pre-recorded STT** | Official `assemblyai` JS SDK (`submit()` + scheduled 5s polling) using `assemblyai-stt-3-7`, `speaker_labels: true`, `disfluencies: false`, and `language_code` / `language_detection: true`. |
| **AssemblyAI LLM Gateway** | `POST https://llm-gateway.assemblyai.com/v1/chat/completions` (`qwen3.5-4b-32k-fast`) for structured summaries, action items, and source-cited Q&A. |
| **Next.js 16 + React 19** | App Router UI with GSAP editorial landing page (`/`), live workspace (`/app`), dynamic `/meetings/[id]` routes, Document PiP captions, safe `normalizeId` resolution, and `error.tsx` boundary. |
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

```mermaid
flowchart LR
    M["Browser mic (16kHz PCM)"] -->|"Temp token (60s)"| WS["AssemblyAI Streaming v3\n(assemblyai-stt-3-7-realtime)"]
    WS -->|"Turn + speaker_label"| C["Convex DB\n(transcriptSegments)"]
    U["Audio file upload"] --> ST["Convex File Storage"]
    ST --> A["Convex Node Action\n(assemblyai.submit + 5s poll)"]
    A -->|"utterances"| C
    C -->|"notes + transcript"| LG["AssemblyAI LLM Gateway\n(qwen3.5-4b-32k-fast)"]
    LG -->|"Summary + action items"| N["Convex DB (notes)"]
    C -->|"Full-text search"| Q["Ask Panel\n(clickable timestamps)"]
    Q --> LG
```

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
| `meetings` | Meeting metadata, audio storage ref, transcript ID, speaker map, status, language | `by_updatedAt`, `by_folder`, `search_title` (full-text) |
| `transcriptSegments` | Ordered utterances with `speakerId`, `startMs`, `endMs`, `isFinal` | `by_meeting`, `search_text` (full-text filtered by `meetingId`) |
| `notes` | Personal Markdown notes, AI summary, `actionItems[]` checklist | `by_meeting`, `search_summary` (full-text) |
| `askMessages` | Scoped Q&A history (`meeting` / `folder` / `all`) with `citations[]` | `by_scope` |

### Exported Convex functions

| Module | Queries | Mutations | Actions (Node runtime) |
| --- | --- | --- | --- |
| `convex/folders.ts` | `list` | `create`, `rename`, `remove` | — |
| `convex/meetings.ts` | `list`, `get`, `normalizeId`, `search`, `getInternal` | `create`, `rename`, `setFolder`, `renameSpeaker`, `finishRecording`, `markFailed`, `trash`, `restore`, `removePermanently`, `generateUploadUrl`, `attachAudio`, `setStatusInternal` | — |
| `convex/transcript.ts` | `listByMeeting`, `listByMeetingInternal` | `upsertTurn`, `replaceAllInternal` | — |
| `convex/notes.ts` | `getByMeeting`, `getByMeetingInternal` | `saveMine`, `toggleActionItem`, `saveSummaryInternal` | — |
| `convex/ask.ts` | `listMessages`, `gatherContextInternal` | `clearThread`, `addMessageInternal` | — |
| `convex/assemblyai.ts` | — | — | `createStreamingToken`, `transcribeUploadedAudio`, `transcribeUploadedAudioInternal`, `pollTranscriptionInternal`, `generateSummary`, `generateSummaryInternal`, `askMeetings` |
| `convex/seed.ts` | — | `loadSampleWorkspace` | — |

## End-to-end verification

Verified locally against live Convex (`perceptive-jackal-110.convex.cloud`) and live AssemblyAI APIs:

- **Unit tests (`npm test`):** 12/12 passed (`src/lib/format.test.ts` — timestamps, durations, date chips, speaker chips, deterministic speaker colors, Markdown export, friendly error formatting).
- **Typecheck (`npx tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Turbopack clean build (`/`, `/_not-found`, `/app`, `/meetings/[id]`).
- **Security scan:** 0 secret matches in non-ignored files, 0 `console.log`, 0 `dangerouslySetInnerHTML`, `.env.local` gitignored.
- **Independent code review:** Audited all `convex/` and `src/` files via `code-reviewer` subagent (17 findings triaged and fixed — streaming `Termination` flush, `AudioContext.resume()`, monotonic `upsertTurn`, server-scheduled non-blocking transcription, `NotesPane` unmount flush, `titleDraft` edit guard, scoped full-text Ask search, invalid route `normalizeId` + `error.tsx`, `<meeting_data>`/`<sources>` prompt-injection delimiters).
- **Browser E2E (Chromium + Playwright):** Verified landing page (`/` — minimal header with 0 nav links, 32-language pill band, technical quick-facts, 6 capabilities, 6-item FAQ, `hiddenRevealItems: 0`, `overflow: false`), `/app` workspace, sample seeding, Convex persistence, notes autosave, transcript filter, live Ask with clickable citations, summary regeneration, `⌘K` search, live 2-speaker tab + mic capture, Document PiP modal toggle, **32-language pill expansion** in both `SessionSetupModal` and `UploadModal` (13/13 Playwright checks passed across light/dark themes, zero clipping, Escape closes), invalid route `Meeting not found`, and 0 console/page/network errors.
- **Real audio upload pipelines E2E:**
  - 444 KB spoken WAV (`kefi-e2e-test.wav`, 7s total) → `assemblyai-stt-3-7` (`transcriptId: 7f22766b-cd2b-4019-b336-27a12f6154ee`, `11s`) → `Speaker A` diarized segment → LLM Gateway summary (`qwen3.5-4b-32k-fast`) + 3 extracted action items (`Cara`, `Ray`).
  - 2.52 MB real multi-speaker MP3 (`Q4 Product Planning Meeting`, 14s total) → `assemblyai-stt-3-7` (`transcriptId: a74474cc-4ceb-41cf-9b4f-bdfdc32bce3e`, `2m 45s`) → audio playback, summary, 2 action items, and Ask citation jump (`0:00`).

## Deploying to production

1. **Deploy Convex backend:**
   ```bash
   npx convex deploy
   ```
2. **Set production secrets on Convex (never in client env vars):**
   ```bash
   npx convex env set --prod ASSEMBLYAI_API_KEY <your-assemblyai-key>
   npx convex env set --prod ASSEMBLYAI_LLM_MODEL qwen3.5-4b-32k-fast
   ```
3. **Deploy Next.js to Vercel:**
   - Connect `https://github.com/toufiqfarhan0/build-break`.
   - Set `NEXT_PUBLIC_CONVEX_URL` (and `NEXT_PUBLIC_CONVEX_SITE_URL`) to your production Convex deployment URL.
   - Do **not** set `ASSEMBLYAI_API_KEY` in Vercel client variables — it belongs in Convex only.
4. **Build Break checklist:**
   - Confirm the GitHub repository is **Public**.
   - Update `Live app:` in [`hackathon.md`](hackathon.md) with your live URL.
   - Submit at [buildbreak.sh/submit](https://buildbreak.sh/submit) before the weekly deadline.

## Troubleshooting

- **Tab audio is silent or missing during live recording:** In Chrome's share picker, select the **Chrome Tab** (not *Entire Screen* or *Window*) and make sure **"Also share tab audio"** is checked. Echo cancellation is automatically disabled when tab audio is present so browser playback is not stripped out.
- **`Concurrent session limit reached (Code 3009 / 1008)`:** AssemblyAI enforces a limit on simultaneous live streaming sessions per key. Close any lingering tabs/recordings and wait a few seconds before retrying.
- **`Your account does not have access to this LLM Gateway model` (HTTP 400):** Some AssemblyAI accounts restrict higher-tier Gateway models (`gemini-2.5-flash`, `claude-sonnet-4-6`, etc.). Leave `ASSEMBLYAI_LLM_MODEL` unset or set it to `qwen3.5-4b-32k-fast`.
- **Document PiP checkbox is disabled:** Document Picture-in-Picture requires **Chrome or Edge desktop**. Live recording still works in the main tab or floating dark recorder pill without PiP.
- **No favicon or logo icon:** Intentional design choice — Kefi uses a pure `kefi` wordmark and `icons: { icon: "data:," }` in `src/app/layout.tsx` to prevent browser `/favicon.ico` 404s.
- **Hydration mismatch from browser extensions:** Extensions like ColorZilla inject attributes (`cz-shortcut-listen`) onto `<body>` before hydration. Both `<html>` and `<body>` use `suppressHydrationWarning` to prevent false Next.js warnings.

## Honesty: limitations and security

- **Open workspace (no login wall):** Chosen intentionally so Week 1 judges can explore the live app instantly. Streaming tokens are capped to `expires_in_seconds: 60` and `max_session_duration_seconds: 1800` (30 min) with non-STT products disabled. Add Convex Auth / WorkOS + per-user workspace scoping + rate limiting before opening a deployment to untrusted public traffic.
- **LLM Gateway model access:** Accounts without higher-tier LLM Gateway models enabled use `qwen3.5-4b-32k-fast` (verified live). Override via `ASSEMBLYAI_LLM_MODEL` if your account enables `gemini-2.5-flash` or `claude-sonnet-4-6`.
- **Browser extension hydration:** `suppressHydrationWarning` is set on both `<html>` and `<body>` so extensions like ColorZilla (`cz-shortcut-listen`) don’t trigger Next.js hydration overlays.

## Configuration

See [`.env.example`](.env.example):

- `CONVEX_DEPLOYMENT` — set automatically by `npx convex dev`
- `NEXT_PUBLIC_CONVEX_URL` — public Convex cloud URL
- `NEXT_PUBLIC_CONVEX_SITE_URL` — public Convex HTTP actions URL (set automatically by `npx convex dev`)
- `ASSEMBLYAI_API_KEY` — **Convex backend secret only** (`npx convex env set ASSEMBLYAI_API_KEY ...`)
- `ASSEMBLYAI_LLM_MODEL` *(optional)* — defaults to `qwen3.5-4b-32k-fast`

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
│   │   ├── app/page.tsx   # Main Kefi workspace
│   │   └── meetings/[id]/page.tsx  # Safe normalized meeting route
│   ├── components/        # LandingPage, WorkspaceShell, SessionSetupModal,
│   │                      # FloatingPipWindow, LiveRecorderPill, Sidebar,
│   │                      # MeetingsHome, MeetingView, TranscriptPane, NotesPane,
│   │                      # SummaryPane, UploadModal, AskPanel, SearchModal, MarkdownBlock
│   └── lib/               # audioStream.ts, languages.ts, format.ts, format.test.ts, types.ts
├── hackathon.md           # Build Break evidence-based build log
├── .env.example
└── README.md
```
