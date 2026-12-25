"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Check, Moon, Sun } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import {
  AssemblyAiLogo,
  ConvexLogo,
  FirecrawlLogo,
  SentryLogo,
} from "./PartnerLogos";

gsap.registerPlugin(ScrollTrigger);

type PreviewTab = "transcript" | "notes" | "summary" | "ask";

const PREVIEW_SEGMENTS = [
  {
    speaker: "Kara",
    time: "0:12",
    text: "Let's lock the launch timeline today. The docs and live demo page are ready for final QA.",
    color: "text-teal-700 dark:text-teal-300",
  },
  {
    speaker: "Ray",
    time: "0:24",
    text: "I tested live tab + mic streaming on Chrome and Edge. Token minting via Convex takes under 250 milliseconds.",
    color: "text-amber-700 dark:text-amber-300",
  },
  {
    speaker: "Lincoln",
    time: "0:41",
    text: "Perfect. Let's publish the landing page on Tuesday and I'll post the announcement thread on Wednesday morning.",
    color: "text-sky-700 dark:text-sky-300",
  },
  {
    speaker: "Kara",
    time: "0:56",
    text: "Agreed. Ray, can you double-check speaker rename sync before we deploy?",
    color: "text-teal-700 dark:text-teal-300",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Capture without a bot",
    body: "Capture browser tab audio mixed with your mic over a short-lived AssemblyAI v3 token with live speaker labels and floating captions — or drop an MP3, M4A, WAV, OGG, or WebM into Convex File Storage.",
  },
  {
    step: "2",
    title: "Diarize and summarize",
    body: "Uploads submit non-blocking and poll every five seconds via Convex scheduler. When transcription finishes, AssemblyAI LLM Gateway weaves your notes and transcript into one recap with action items.",
  },
  {
    step: "3",
    title: "Ask across every call",
    body: "Full-text search across meeting titles, spoken lines, and summaries feeds grounded Q&A. Every citation links straight to the exact timestamp that backs it up.",
  },
];

const ARCHITECTURE_LANES = [
  {
    label: "Audio & context",
    detail: "Tab + mic mix (16 kHz PCM), 250 MB uploads, or Firecrawl URL pre-reads",
    tech: "Web Audio / Firecrawl v2",
  },
  {
    label: "Speech engine",
    detail: "Scoped 60s token or server-scheduled submit across 32 languages",
    tech: "AssemblyAI STT 3.7",
  },
  {
    label: "Realtime host",
    detail: "DB, full-text search, live watch links, rate limiter & static hosting",
    tech: "Convex Cloud (.convex.site)",
  },
  {
    label: "Verified AI",
    detail: "Code-checked verbatim quotes + scrubbed browser error reporting",
    tech: "LLM Gateway / Sentry",
  },
];

const CAPABILITIES = [
  {
    title: "Dual-channel tab + mic capture",
    body: "Record YouTube, Google Meet, or Zoom tab audio mixed with your microphone into a single 16 kHz PCM stream. Local monitoring is muted at zero gain so there is no feedback, and echo cancellation is disabled when tab audio is active.",
  },
  {
    title: "Always-on-top live captions",
    body: "Pop out a Document Picture-in-Picture window on Chrome or Edge desktop that floats live speaker-labeled lines, detected language, timer, word count, and Stop & Summarize right over your call tab.",
  },
  {
    title: "Streaming speaker diarization",
    body: "Powered by assemblyai-stt-3-7-realtime with speaker_labels enabled on the WebSocket. Partial turns never overwrite finalized lines, and stopping sends a Terminate frame so the final sentence is preserved.",
  },
  {
    title: "Server-scheduled file uploads",
    body: "Closing the browser tab right after an upload never orphans the job. attachAudio validates size and MIME type, cleans up replaced blobs, and kicks off non-blocking 5-second polling server-side in Convex.",
  },
  {
    title: "Inline speaker renaming & ⌘K search",
    body: "Click any Speaker A label once to rename it across every utterance — synced live to open tabs through Convex. Press ⌘K / Ctrl+K to search meeting titles, transcript lines, and summaries together.",
  },
  {
    title: "Markdown notes that do not drop edits",
    body: "Write rough notes while the call runs. Pending debounced saves flush automatically on tab switch, unmount, and right before enhancing with AI. Export clean Markdown with timestamps anytime.",
  },
];

const QUICK_FACTS = [
  { label: "Live streaming model", value: "assemblyai-stt-3-7-realtime" },
  { label: "Upload STT model", value: "assemblyai-stt-3-7" },
  { label: "Summary & Ask model", value: "qwen3.5-4b-32k-fast" },
  { label: "Streaming token TTL", value: "60s mint · 30 min session cap" },
  { label: "Upload audio limit", value: "250 MB · MP3, M4A, WAV, OGG, WebM" },
  { label: "Streaming languages", value: "32 + automatic code-switching" },
];

const FAQS = [
  {
    question: "Do I need to invite a bot to my call?",
    answer:
      "No. kefi captures audio directly inside your browser using tab audio + your microphone, so no third-party bot ever joins your Google Meet, Zoom, or Teams meeting.",
  },
  {
    question: "Why do Chrome and Edge work best for live recording?",
    answer:
      "Both support digital tab audio capture via getDisplayMedia and Document Picture-in-Picture floating captions. Firefox and Safari can still upload recordings, write notes, summarize, and run Ask Q&A.",
  },
  {
    question: "Is my AssemblyAI API key exposed in the browser?",
    answer:
      "Never. ASSEMBLYAI_API_KEY lives exclusively inside Convex server actions. The browser only receives a scoped 60-second streaming token with non-STT products disabled and a 30-minute session cap.",
  },
  {
    question: "How does multilingual transcription work?",
    answer:
      "Leave language on Auto to omit language_codes so AssemblyAI code-switches natively across all 32 supported languages (even mid-sentence). Pick a single language pill when you know the session language to steer accuracy.",
  },
  {
    question: "What happens if I close the tab right after uploading?",
    answer:
      "Nothing breaks. Convex stores the audio file, schedules client.transcripts.submit() server-side, polls every 5 seconds until completion, writes diarized utterances, and automatically queues summary generation.",
  },
  {
    question: "Does kefi require signing in to try?",
    answer:
      "No login wall is configured in this Build Break demo so judges can explore live immediately, load sample meetings, upload audio, and inspect source-cited Ask answers right away.",
  },
];

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<PreviewTab>("summary");
  const [highlightedTime, setHighlightedTime] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("kefi-theme", next ? "dark" : "light");
      return next;
    });
  };

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const heroTl = gsap.timeline({
          defaults: { ease: "power3.out", duration: 0.52 },
        });
        heroTl
          .fromTo(
            "[data-hero-nav]",
            { y: -8, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.35 },
          )
          .fromTo(
            "[data-hero-item]",
            { y: 16, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, stagger: 0.05 },
            0.05,
          )
          .fromTo(
            "[data-hero-frame]",
            { y: 20, scale: 0.985, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.6, ease: "expo.out" },
            0.14,
          );

        gsap.to("[data-wave-bar]", {
          scaleY: (i) => [0.42, 1, 0.65, 0.9, 0.48][i % 5],
          transformOrigin: "center center",
          duration: (i) => 0.95 + i * 0.14,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        gsap.to("[data-pill-float]", {
          y: -12,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-hero-frame]",
            start: "top center",
            end: "bottom top",
            scrub: 0.6,
          },
        });

        gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
          const items = group.querySelectorAll("[data-reveal-item]");
          gsap.from(items, {
            y: 20,
            opacity: 0,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.07,
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 94%",
              once: true,
            },
          });
        });

        void document.fonts.ready.then(() => {
          ScrollTrigger.refresh();
        });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(
          "[data-hero-nav], [data-hero-item], [data-hero-frame], [data-reveal-item]",
          { autoAlpha: 1, y: 0, scale: 1 },
        );
      });
    }, rootRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    if (!panelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      panelRef.current,
      { y: 8, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.28, ease: "power3.out" },
    );
  }, [activeTab]);

  const handleCitationJump = () => {
    setActiveTab("transcript");
    setHighlightedTime("0:41");
  };

  const openWorkspace = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.history.pushState(null, "", "/app/");
    window.dispatchEvent(new Event("kefi:navigate"));
  };

  return (
    <div
      ref={rootRef}
      className="min-h-screen w-full overflow-x-hidden bg-bg text-ink"
    >
      {/* Minimal sticky header — pure wordmark, zero logo icon */}
      <header
        data-hero-nav
        className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link
            href="/"
            className="font-display text-[20px] font-semibold tracking-[-0.045em] text-ink transition-opacity hover:opacity-75"
          >
            kefi
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-float text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <a
              href="/app/"
              onClick={openWorkspace}
              className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-[13.5px] font-medium text-primary-ink transition-all duration-150 hover:bg-accent-hover active:scale-[0.98]"
            >
              Open workspace
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-24 md:pt-24 md:pb-32">
          <div className="max-w-3xl">
            <h1
              data-hero-item
              className="font-display text-[clamp(2.55rem,5.4vw,4.6rem)] leading-[1.03] font-semibold tracking-[-0.038em] text-ink"
            >
              Meeting notes that stay out of your call.
            </h1>

      <p
        data-hero-item
        className="mt-6 max-w-xl text-[17px] leading-[1.6] text-written md:text-[18.5px]"
      >
        Every AI meeting app hallucinates tasks nobody agreed to. kefi records
        tab + mic audio in 32 languages, imports pre-read links, and won&apos;t
        list a single decision or action item unless plain code finds the exact
        quote in your transcript.
      </p>

            <div
              data-hero-item
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <a
                href="/app/"
                onClick={openWorkspace}
                className="inline-flex h-11 items-center rounded-lg bg-primary px-6 text-[14.5px] font-medium text-primary-ink transition-all duration-150 hover:-translate-y-[1px] hover:bg-accent-hover active:translate-y-0"
              >
                Open workspace
              </a>
              <a
                href="#workflow"
                className="inline-flex h-11 items-center rounded-lg border border-line-strong bg-float px-6 text-[14.5px] font-medium text-ink shadow-[var(--shadow-soft)] transition-all duration-150 hover:-translate-y-[1px] hover:bg-card active:translate-y-0"
              >
                See how it works
              </a>
            </div>

            <div
              data-hero-item
              className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[12.5px] text-muted"
            >
              <span>Powered by</span>
              <a
                href="https://www.convex.dev"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-ink opacity-85 transition-opacity hover:opacity-100"
              >
                <ConvexLogo size="sm" />
              </a>
              <span className="h-3.5 w-px bg-line-strong" aria-hidden="true" />
              <a
                href="https://www.assemblyai.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-ink opacity-85 transition-opacity hover:opacity-100"
              >
                <AssemblyAiLogo size="sm" />
              </a>
              <span className="h-3.5 w-px bg-line-strong" aria-hidden="true" />
              <a
                href="https://www.firecrawl.dev"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-ink opacity-85 transition-opacity hover:opacity-100"
              >
                <FirecrawlLogo size="sm" />
              </a>
              <span className="h-3.5 w-px bg-line-strong" aria-hidden="true" />
              <a
                href="https://sentry.io"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-ink opacity-85 transition-opacity hover:opacity-100"
              >
                <SentryLogo size="sm" />
              </a>
            </div>
          </div>

          {/* Interactive Product Preview Frame */}
          <div
            id="preview"
            data-hero-frame
            className="relative mt-14 scroll-mt-20 md:mt-16"
          >
            <div className="overflow-hidden rounded-2xl border border-line bg-float shadow-[var(--shadow-float)]">
              <div className="grid min-h-[430px] grid-cols-1 md:grid-cols-[220px_1fr]">
                {/* Sidebar preview */}
                <aside className="hidden flex-col border-r border-line bg-chrome p-4 md:flex">
                  <span className="font-display text-[15px] font-semibold tracking-[-0.04em] text-ink">
                    kefi
                  </span>

                  <div className="mt-5 space-y-1 text-[13px]">
                    <div className="rounded-lg bg-[var(--selected)] px-2.5 py-1.5 font-medium text-ink">
                      Meetings
                    </div>
                    <button
                      onClick={() => setActiveTab("ask")}
                      className="w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-left text-written transition-colors hover:bg-[var(--row-hover)] hover:text-ink"
                    >
                      Ask
                    </button>
                  </div>

                  <p className="mt-6 px-2.5 text-[11.5px] font-medium text-muted">
                    Workspace
                  </p>
                  <div className="mt-1.5 space-y-1 text-[13px] text-written">
                    <div className="flex items-center justify-between rounded-lg px-2.5 py-1.5">
                      <span>Launch</span>
                      <span className="font-mono text-[11px] text-muted">1</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg px-2.5 py-1.5">
                      <span>Customer calls</span>
                      <span className="font-mono text-[11px] text-muted">1</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg px-2.5 py-1.5">
                      <span>Hiring</span>
                      <span className="font-mono text-[11px] text-muted">1</span>
                    </div>
                  </div>
                </aside>

                {/* Main meeting preview */}
                <div className="flex flex-col p-6 md:p-9">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">
                        Launch planning
                      </h2>
                      <div className="mt-2.5 flex flex-wrap gap-2 text-[12px] text-written">
                        <span className="rounded-md border border-line bg-bg px-2.5 py-1">
                          Today
                        </span>
                        <span className="rounded-md border border-line bg-bg px-2.5 py-1">
                          Kara, Ray + 1
                        </span>
                        <span className="rounded-md border border-line bg-bg px-2.5 py-1">
                          Launch
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Interactive tabs */}
                  <div
                    role="tablist"
                    aria-label="Preview meeting views"
                    className="mt-7 flex items-center gap-6 border-b border-line"
                  >
                    {(
                      [
                        { id: "transcript", label: "Transcript" },
                        { id: "notes", label: "My notes" },
                        { id: "summary", label: "Summary" },
                        { id: "ask", label: "Ask" },
                      ] as Array<{ id: PreviewTab; label: string }>
                    ).map((t) => {
                      const active = activeTab === t.id;
                      return (
                        <button
                          key={t.id}
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setActiveTab(t.id);
                            if (t.id !== "transcript") setHighlightedTime(null);
                          }}
                          className={`relative cursor-pointer pb-3 text-[13.5px] font-medium transition-colors ${
                            active ? "text-ink" : "text-muted hover:text-ink"
                          }`}
                        >
                          {t.label}
                          {active && (
                            <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-accent" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic tab content */}
                  <div ref={panelRef} className="mt-6 flex-1 text-[14.5px]">
                    {activeTab === "summary" && (
                      <div className="max-w-2xl space-y-5">
                        <div>
                          <h3 className="font-display text-[15px] font-semibold text-ink">
                            Launch schedule
                          </h3>
                          <p className="mt-1.5 leading-relaxed text-written">
                            Publish the landing page on{" "}
                            <strong className="font-semibold text-ink">
                              Tuesday
                            </strong>
                            . Lincoln posts the announcement thread on{" "}
                            <strong className="font-semibold text-ink">
                              Wednesday morning
                            </strong>
                            .
                          </p>
                        </div>

                        <div className="border-t border-line pt-4">
                          <h3 className="text-[13px] font-semibold text-ink">
                            Next steps
                          </h3>
                          <ul className="mt-2.5 space-y-2 text-[14px] text-written">
                            <li className="flex items-start gap-2.5">
                              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-primary text-primary-ink">
                                <Check className="h-3 w-3" />
                              </span>
                              <span className="text-muted line-through">
                                Verify speaker rename sync across open tabs
                              </span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span className="mt-0.5 h-4 w-4 shrink-0 rounded border border-line-strong" />
                              <span>Publish the landing page on Tuesday</span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span className="mt-0.5 h-4 w-4 shrink-0 rounded border border-line-strong" />
                              <span>
                                Post the announcement thread Wednesday morning
                              </span>
                            </li>
                          </ul>
                        </div>

                        <button
                          onClick={handleCitationJump}
                          className="citation-link inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-accent transition-opacity hover:opacity-80"
                        >
                          <span>Jump to source: Launch planning</span>
                          <span className="font-mono text-[12px]">0:41</span>
                        </button>
                      </div>
                    )}

                    {activeTab === "transcript" && (
                      <div className="space-y-3">
                        {PREVIEW_SEGMENTS.map((seg) => {
                          const isHit = highlightedTime === seg.time;
                          return (
                            <div
                              key={seg.time}
                              className={`rounded-xl border px-4 py-3 transition-colors ${
                                isHit
                                  ? "border-accent/50 bg-accent-soft"
                                  : "border-transparent"
                              }`}
                            >
                              <div className="mb-1 flex items-center gap-2.5">
                                <span
                                  className={`text-[13px] font-semibold ${seg.color}`}
                                >
                                  {seg.speaker}
                                </span>
                                <span className="font-mono text-[11.5px] text-muted">
                                  {seg.time}
                                </span>
                              </div>
                              <p className="leading-relaxed text-ink">
                                {seg.text}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {activeTab === "notes" && (
                      <div className="max-w-xl rounded-xl border border-line bg-card p-5 text-[14px] leading-relaxed text-written">
                        <p>- Double-check live URL before Sunday night</p>
                        <p>- Keep the walkthrough concise and real</p>
                        <p>- Confirm public repo includes hackathon.md</p>
                        <p className="mt-4 text-[12px] font-medium text-status-live">
                          Saved automatically to Convex
                        </p>
                      </div>
                    )}

                    {activeTab === "ask" && (
                      <div className="max-w-lg space-y-4">
                        <div className="ml-auto w-fit rounded-2xl bg-card px-4 py-2 text-[13.5px] text-ink">
                          When are we launching?
                        </div>
                        <div className="space-y-2.5">
                          <p className="leading-relaxed text-written">
                            The landing page goes live on{" "}
                            <strong className="font-semibold text-ink">
                              Tuesday
                            </strong>
                            . Lincoln posts the public announcement on{" "}
                            <strong className="font-semibold text-ink">
                              Wednesday morning
                            </strong>
                            .
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={handleCitationJump}
                              className="citation-link inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-accent-soft px-2.5 py-1 text-[12px] font-medium text-accent"
                            >
                              <span>Launch planning</span>
                              <span className="font-mono text-[11px]">0:41</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle dark floating recording pill anchored cleanly on desktop */}
            <div
              data-pill-float
              className="kefi-pill hidden items-center gap-3 rounded-full px-4 py-2.5 md:absolute md:-bottom-5 md:right-8 md:flex"
            >
              <span className="flex h-4 items-center gap-[3px]" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    data-wave-bar
                    className="h-3.5 w-[2.5px] rounded-full bg-[var(--pill-accent)]"
                  />
                ))}
              </span>
              <span className="font-mono text-[12px] font-medium text-white/95">
                04:18
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white/85">
                Auto
              </span>
              <span className="text-[12px] text-white/75">Tab + Mic</span>
            </div>
          </div>
        </section>

        {/* How it works — genuine 3-step sequence */}
        <section
          id="workflow"
          className="scroll-mt-16 border-t border-line py-24 md:py-32"
        >
          <div data-reveal-group className="mx-auto max-w-6xl px-6">
            <h2
              data-reveal-item
              className="font-display max-w-xl text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink"
            >
              From raw audio to cited answers in three steps.
            </h2>

            <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  data-reveal-item
                  className="border-t border-line-strong pt-6"
                >
                  <span className="font-mono text-[12.5px] font-medium text-accent">
                    {item.step}
                  </span>
                  <h3 className="font-display mt-3 text-[20px] font-semibold tracking-[-0.02em] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.6] text-written">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contrasting dark architecture band */}
        <section
          id="stack"
          className="scroll-mt-16 bg-band-bg py-24 text-band-ink md:py-32"
        >
          <div data-reveal-group className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <h2
                data-reveal-item
                className="font-display max-w-xl text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em]"
              >
                Hosted on Convex. Verified by code.
              </h2>
              <p
                data-reveal-item
                className="max-w-sm text-[15px] leading-[1.6] text-band-muted"
              >
                All keys stay inside Convex server actions. Every decision and
                action item must match a verbatim 4+ word quote or it is dropped.
              </p>
            </div>

            <div
              data-reveal-item
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <a
                href="https://www.convex.dev"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-xl border border-band-line bg-band-surface px-4 py-2.5 text-band-ink transition-opacity hover:opacity-90"
              >
                <ConvexLogo size="md" />
              </a>
              <a
                href="https://www.assemblyai.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-xl border border-band-line bg-band-surface px-4 py-2.5 text-band-ink transition-opacity hover:opacity-90"
              >
                <AssemblyAiLogo size="md" />
              </a>
              <a
                href="https://www.firecrawl.dev"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-xl border border-band-line bg-band-surface px-4 py-2.5 text-band-ink transition-opacity hover:opacity-90"
              >
                <FirecrawlLogo size="md" />
              </a>
              <a
                href="https://sentry.io"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-xl border border-band-line bg-band-surface px-4 py-2.5 text-band-ink transition-opacity hover:opacity-90"
              >
                <SentryLogo size="md" />
              </a>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-band-line bg-band-line md:grid-cols-4">
              {ARCHITECTURE_LANES.map((lane) => (
                <div
                  key={lane.label}
                  data-reveal-item
                  className="flex flex-col justify-between bg-band-surface p-6 md:p-7"
                >
                  <div>
                    <p className="text-[12.5px] font-medium text-[#6FD1BD]">
                      {lane.label}
                    </p>
                    <p className="mt-3 text-[15.5px] leading-[1.5] text-band-ink">
                      {lane.detail}
                    </p>
                  </div>
                  <p className="mt-8 text-[12.5px] font-medium text-band-muted">
                    {lane.tech}
                  </p>
                </div>
              ))}
            </div>

            <div
              data-reveal-item
              className="mt-8 grid grid-cols-1 gap-4 border-t border-band-line pt-8 sm:grid-cols-2 lg:grid-cols-3"
            >
              {QUICK_FACTS.map((fact) => (
                <div key={fact.label}>
                  <p className="text-[11.5px] font-medium text-band-muted">
                    {fact.label}
                  </p>
                  <p className="mt-1 font-mono text-[13px] text-band-ink">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Supported languages band */}
        <section className="border-b border-line py-24 md:py-28">
          <div data-reveal-group className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div data-reveal-item>
                <h2 className="font-display max-w-xl text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">
                  32 languages, with native code-switching.
                </h2>
              </div>
              <p
                data-reveal-item
                className="max-w-md text-[15px] leading-[1.6] text-written"
              >
                Leave language on <strong className="font-medium text-ink">Auto</strong>{" "}
                to let AssemblyAI Streaming v3 follow speakers across languages
                mid-sentence, or pick a single language pill to steer accuracy.
              </p>
            </div>

            <div data-reveal-item className="mt-10 flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <span
                  key={lang.code}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${
                    lang.code === "auto"
                      ? "border-primary bg-primary text-primary-ink"
                      : "border-line bg-float text-written"
                  }`}
                >
                  <span>{lang.label}</span>
                  {lang.code !== "auto" && (
                    <span className="font-mono text-[10.5px] text-muted uppercase">
                      {lang.code}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet 2-column capabilities list */}
        <section className="py-24 md:py-32">
          <div data-reveal-group className="mx-auto max-w-6xl px-6">
            <h2
              data-reveal-item
              className="font-display max-w-lg text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink"
            >
              Details that hold up after the demo.
            </h2>

            <div className="mt-14 grid grid-cols-1 gap-x-16 gap-y-12 md:grid-cols-2">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.title}
                  data-reveal-item
                  className="border-t border-line pt-6"
                >
                  <h3 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 max-w-lg text-[15px] leading-[1.6] text-written">
                    {cap.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Practical FAQ */}
        <section className="border-t border-line py-24 md:py-32">
          <div data-reveal-group className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h2
                data-reveal-item
                className="font-display max-w-lg text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-ink"
              >
                Questions, answered.
              </h2>
              <p
                data-reveal-item
                className="max-w-sm text-[14.5px] leading-[1.6] text-muted"
              >
                How audio capture, security, multilingual streaming, and Convex
                persistence work under the hood.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-x-16 gap-y-10 md:grid-cols-2">
              {FAQS.map((faq) => (
                <div
                  key={faq.question}
                  data-reveal-item
                  className="border-t border-line pt-5"
                >
                  <h3 className="font-display text-[17.5px] font-semibold tracking-[-0.02em] text-ink">
                    {faq.question}
                  </h3>
                  <p className="mt-2 max-w-lg text-[14.5px] leading-[1.65] text-written">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-line py-24 md:py-32">
          <div
            data-reveal-group
            className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 md:flex-row md:items-end"
          >
            <h2
              data-reveal-item
              className="font-display max-w-xl text-[clamp(2.1rem,4vw,3.4rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-ink"
            >
              Start taking calmer meeting notes.
            </h2>

            <div data-reveal-item className="flex flex-wrap items-center gap-3">
              <a
                href="/app/"
                onClick={openWorkspace}
                className="inline-flex h-11 items-center rounded-lg bg-primary px-6 text-[14.5px] font-medium text-primary-ink transition-all duration-150 hover:-translate-y-[1px] hover:bg-accent-hover active:translate-y-0"
              >
                Open workspace
              </a>
              <a
                href="https://github.com/toufiqfarhan0/build-break"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center rounded-lg border border-line-strong bg-float px-6 text-[14.5px] font-medium text-ink shadow-[var(--shadow-soft)] transition-all duration-150 hover:-translate-y-[1px] hover:bg-card active:translate-y-0"
              >
                View source
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal footer — pure wordmark */}
      <footer className="border-t border-line py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 text-[13px] text-muted sm:flex-row sm:items-center">
          <span className="font-display text-[16px] font-semibold tracking-[-0.04em] text-ink">
            kefi
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="/app/"
              onClick={openWorkspace}
              className="transition-colors hover:text-ink"
            >
              Workspace
            </a>
            <a
              href="https://github.com/toufiqfarhan0/build-break"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-ink"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
