# Hackathon log

- **Project:** Kefi
- **Event:** Build Break
- **What it does:** Bot-free AI meeting notes with live streaming transcription, speaker diarization, structured summaries, and source-cited Q&A.
- **Live app:** not deployed
- **Repo:** https://github.com/toufiqfarhan0/build-break
- **Frontend:** not deployed
- **Convex deployment:** https://perceptive-jackal-110.convex.cloud
- **Components:** none
- **Partner stack:** convex, assemblyai
- **Convex features:** schema, tables, indexes, full-text search, queries, mutations, internal queries, internal mutations, actions, internal actions, scheduled functions, file storage, realtime queries
- **Auth:** none
- **AI models:** assemblyai-stt-3-7, assemblyai-stt-3-7-realtime, qwen3.5-4b-32k-fast
- **Started:** 2026-12-20T12:04:00Z
- **Last updated:** 2026-12-20T14:55:00Z

## Partner evidence

- **Convex:** schema, indexes, full-text search, file storage, realtime queries, mutations, actions, and scheduled summarization (`convex/schema.ts`, `convex/folders.ts`, `convex/meetings.ts`, `convex/transcript.ts`, `convex/notes.ts`, `convex/ask.ts`, `convex/seed.ts`, `src/components/ConvexClientProvider.tsx`)
- **AssemblyAI:** server-minted streaming tokens (`POST https://token.assemblyai.com/v1/token`), live multilingual streaming STT v3 (`assemblyai-stt-3-7-realtime` with `speaker_labels: true`, `language_detection: true`, and optional single-code `language_codes` steering across 32 languages), pre-recorded diarized transcription via `assemblyai` SDK (`assemblyai-stt-3-7` with `language_code` or `language_detection: true`), and LLM Gateway (`qwen3.5-4b-32k-fast`) for summaries and source-cited Q&A (`convex/assemblyai.ts`, `src/lib/audioStream.ts`, `src/lib/languages.ts`, `package.json`)

## Log

### 2026-12-20 - working tree
Built Kefi as a new Next.js + Convex + AssemblyAI meeting-notes app inspired by Yogurt's calm workspace UI/UX, with dual-channel tab + mic streaming capture (`getDisplayMedia` + `getUserMedia`, `muteGain = 0`, `Begin` handshake wait, and close-code diagnostics) ported from our earlier Curie app and wired as the single primary **Record** action (removed the redundant mic-only button after live testing). Added Curie-inspired **Session Setup** and **Upload Audio** language pills covering all 32 AssemblyAI Streaming v3 languages (`Auto` native code-switching + 10 featured + expandable 22 more, single-code `language_codes` steering for streaming verified against the AssemblyAI JS SDK, and mutually exclusive `language_code` / `language_detection: true` for pre-recorded uploads), plus an always-on-top **Document Picture-in-Picture** floating live-captions window (`FloatingPipWindow.tsx`) synced with the upgraded `LiveRecorderPill.tsx` (live word count, detected language badge, PiP pop-out, mute, stop). Added a GSAP + ScrollTrigger editorial landing page at `/` (`Bricolage Grotesque`, `Instrument Sans`, `JetBrains Mono`, wordmark-only branding, zero favicon, unified WCAG AA/AAA Kefi Pine + Warm Paper theme, interactive meeting preview with clickable `0:41` citation jump, `scroll-mt` anchors, and `prefers-reduced-motion` support) linked to the workspace at `/app`. Added folders, meetings, speaker-labeled transcripts with inline speaker rename, Markdown notes with debounced autosave and unmount flush, AI summaries with Markdown/checklist extraction fallback and action-item checklists, audio upload to Convex File Storage with server-scheduled non-blocking transcription (`submit` + polling), `⌘K` full-text search across titles/transcripts/summaries, Trash/restore, Markdown copy/export, safe route ID normalization + error boundary, `suppressHydrationWarning` for extension-injected body attributes, and floating/full-page Ask Q&A with clickable timestamped citations. Deployed backend functions to `https://perceptive-jackal-110.convex.cloud` and verified end-to-end with live Chrome (including live 2-speaker tab + mic capture), Playwright Chromium modal checks (13/13 passed across light/dark themes with 0 console/page/network errors and unclipped 32-language pill layout), a real 2.52 MB meeting MP3 upload pipeline (`assemblyai-stt-3-7` + `qwen3.5-4b-32k-fast` summary & action items in 14s, `transcriptId: a74474cc-4ceb-41cf-9b4f-bdfdc32bce3e`), `assemblyai:createStreamingToken`, and live AssemblyAI LLM Gateway Ask + summary regeneration (`convex/schema.ts`, `convex/assemblyai.ts`, `convex/meetings.ts`, `convex/transcript.ts`, `convex/notes.ts`, `convex/ask.ts`, `src/lib/audioStream.ts`, `src/lib/languages.ts`, `src/components/LandingPage.tsx`, `src/components/WorkspaceShell.tsx`, `src/components/SessionSetupModal.tsx`, `src/components/FloatingPipWindow.tsx`, `src/components/LiveRecorderPill.tsx`, `src/components/UploadModal.tsx`, `src/components/MeetingsHome.tsx`, `src/components/MeetingView.tsx`, `src/components/NotesPane.tsx`, `src/components/TranscriptPane.tsx`, `src/components/AskPanel.tsx`, `src/components/MarkdownBlock.tsx`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/app/page.tsx`, `src/app/meetings/[id]/page.tsx`, `src/app/error.tsx`, `src/lib/format.test.ts`).
