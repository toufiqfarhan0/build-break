export interface StreamTurnEvent {
  turnOrder: number;
  speakerId: string;
  text: string;
  startMs: number;
  endMs: number;
  isFinal: boolean;
  languageCode?: string;
}

export interface AudioStreamOptions {
  token: string;
  speechModel?: string;
  /** Single ISO code (e.g. "en", "hi") or "auto" to omit language_codes for native 32-language code-switching. */
  languageCode?: string;
  /** When true, captures browser tab audio (YouTube, Google Meet, Zoom) mixed with mic. */
  captureTab?: boolean;
  onTurn: (turn: StreamTurnEvent) => void;
  onLevel?: (level: number) => void;
  onOpen?: (sessionId: string, hasTabAudio: boolean) => void;
  onWarning?: (message: string) => void;
  onError?: (message: string) => void;
  onClose?: (code: number, reason: string) => void;
  onShareEnded?: () => void;
}

const TARGET_SAMPLE_RATE = 16000;
const TERMINATION_WAIT_MS = 2500;

function closeCodeMessage(code: number, reason: string, lastError: string): string {
  if (lastError && lastError !== "See Error message for details") return lastError;
  if (reason && reason !== "See Error message for details") return reason;
  if (code === 3007) return "Audio chunk format or rate error (Code 3007).";
  if (code === 3008) return "Session duration limit reached (30 min).";
  if (code === 3009) {
    return "Concurrent session limit reached on AssemblyAI. Wait a moment and retry.";
  }
  if (code === 1008) {
    return reason.toLowerCase().includes("concurrent")
      ? "Concurrent session limit reached on AssemblyAI. Wait a moment and retry."
      : "Authentication failed. Check ASSEMBLYAI_API_KEY in Convex env.";
  }
  return `Live stream closed (Code ${code}).`;
}

function resampleToPcm16(
  input: Float32Array,
  inputRate: number,
  targetRate: number,
): Int16Array {
  if (inputRate === targetRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  const ratio = inputRate / targetRate;
  const newLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(newLength);

  if (inputRate > targetRate) {
    for (let i = 0; i < newLength; i += 1) {
      const start = Math.floor(i * ratio);
      const end = Math.min(
        input.length,
        Math.max(start + 1, Math.floor((i + 1) * ratio)),
      );
      let sum = 0;
      for (let j = start; j < end; j += 1) sum += input[j];
      const sample = Math.max(-1, Math.min(1, sum / (end - start)));
      out[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
  } else {
    for (let i = 0; i < newLength; i += 1) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = input[idx] ?? 0;
      const b = input[idx + 1] ?? a;
      const sample = Math.max(-1, Math.min(1, a + (b - a) * frac));
      out[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
  }

  return out;
}

export class AssemblyStreamClient {
  private ws: WebSocket | null = null;
  private micStream: MediaStream | null = null;
  private tabStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private muteGain: GainNode | null = null;
  private sources: MediaStreamAudioSourceNode[] = [];
  private muted = false;
  private startedAt = 0;
  private stopped = false;
  private stopping = false;
  private sessionStarted = false;
  private lastError = "";
  private hasTabAudio = false;
  private terminationResolve: (() => void) | null = null;

  setMuted(muted: boolean) {
    this.muted = muted;
    this.micStream?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }

  private async cleanupAudio(): Promise<void> {
    try {
      this.processor?.disconnect();
      this.muteGain?.disconnect();
      this.sources.forEach((src) => src.disconnect());
      if (this.audioContext && this.audioContext.state !== "closed") {
        await this.audioContext.close();
      }
    } catch {
      // Ignore cleanup errors on already-closed contexts.
    }
    this.tabStream?.getTracks().forEach((t) => t.stop());
    this.micStream?.getTracks().forEach((t) => t.stop());
    this.processor = null;
    this.muteGain = null;
    this.sources = [];
    this.audioContext = null;
    this.tabStream = null;
    this.micStream = null;
    this.sessionStarted = false;
  }

  async start(options: AudioStreamOptions): Promise<void> {
    this.stopped = false;
    this.stopping = false;
    this.sessionStarted = false;
    this.lastError = "";
    this.hasTabAudio = false;
    this.startedAt = Date.now();

    // 1. Capture optional browser tab audio (YouTube, Google Meet, Zoom) — ported from Curie.
    if (options.captureTab) {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error(
          "Tab audio capture is not supported in this browser. Use Chrome, Edge, or Brave.",
        );
      }
      const tabStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
        systemAudio: "include",
        selfBrowserSurface: "exclude",
      } as DisplayMediaStreamOptions);

      if (this.stopped) {
        tabStream.getTracks().forEach((t) => t.stop());
        return;
      }

      this.tabStream = tabStream;
      const handleShareEnded = () => {
        if (!this.stopped && !this.stopping) {
          options.onShareEnded?.();
        }
      };
      tabStream.getTracks().forEach((track) => {
        track.addEventListener("ended", handleShareEnded, { once: true });
      });

      if (tabStream.getAudioTracks().length > 0) {
        this.hasTabAudio = true;
      } else {
        options.onWarning?.(
          'Tab shared without audio. Re-share and check "Also share tab audio" in Chrome.',
        );
      }
    }

    // 2. Capture microphone (fallback allowed if tab audio is already active).
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: !this.hasTabAudio,
          noiseSuppression: !this.hasTabAudio,
          autoGainControl: true,
        },
      });
      if (this.stopped) {
        micStream.getTracks().forEach((t) => t.stop());
        await this.cleanupAudio();
        return;
      }
      this.micStream = micStream;
    } catch (err) {
      if (!this.hasTabAudio) {
        await this.cleanupAudio();
        throw err instanceof Error
          ? err
          : new Error("Microphone permission denied.");
      }
      options.onWarning?.("Mic unavailable — recording tab audio only.");
    }

    // 3. Connect AssemblyAI Streaming v3 WebSocket.
    const params = new URLSearchParams({
      sample_rate: String(TARGET_SAMPLE_RATE),
      encoding: "pcm_s16le",
      speech_model: options.speechModel || "assemblyai-stt-3-7-realtime",
      speaker_labels: "true",
      language_detection: "true",
      token: options.token,
    });
    // Per AssemblyAI docs: pass a single code to steer accuracy, or omit for native 32-language code-switching.
    if (options.languageCode && options.languageCode !== "auto") {
      params.set("language_codes", JSON.stringify([options.languageCode]));
    }

    const ws = new WebSocket(`wss://streaming.assemblyai.com/v3/ws?${params}`);
    this.ws = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type?: string;
          id?: string;
          turn_order?: number;
          end_of_turn?: boolean;
          speaker_label?: string | null;
          language_code?: string | null;
          transcript?: string;
          words?: Array<{ start?: number; end?: number; speaker?: string }>;
          error?: string;
          message?: string;
        };

        if (msg.type === "Begin" && msg.id) {
          this.sessionStarted = true;
          options.onOpen?.(msg.id, this.hasTabAudio);
        } else if (msg.type === "Turn" && typeof msg.transcript === "string") {
          const elapsed = Math.max(0, Date.now() - this.startedAt);
          const firstStart = msg.words?.[0]?.start;
          const lastEnd = msg.words?.[msg.words.length - 1]?.end;
          const speakerId =
            msg.speaker_label?.trim() ||
            msg.words?.[0]?.speaker?.trim() ||
            "A";
          options.onTurn({
            turnOrder: msg.turn_order ?? 0,
            speakerId,
            text: msg.transcript,
            startMs: typeof firstStart === "number" ? firstStart : elapsed,
            endMs: typeof lastEnd === "number" ? lastEnd : elapsed,
            isFinal: Boolean(msg.end_of_turn),
            languageCode: msg.language_code ?? undefined,
          });
        } else if (msg.type === "Termination") {
          this.terminationResolve?.();
          this.terminationResolve = null;
        } else if (msg.type === "Error") {
          const detail = msg.error || msg.message || "AssemblyAI streaming error";
          this.lastError = detail;
          options.onError?.(detail);
        }
      } catch {
        // Ignore malformed non-JSON frames.
      }
    };

    ws.onerror = () => {
      if (!this.stopped) {
        options.onError?.("Live transcription connection error.");
      }
    };

    ws.onclose = (event) => {
      this.sessionStarted = false;
      this.terminationResolve?.();
      this.terminationResolve = null;
      if (!this.stopped && !this.stopping && event.code !== 1000 && event.code !== 1005) {
        const msg = closeCodeMessage(event.code, event.reason, this.lastError);
        options.onClose?.(event.code, msg);
      } else if (!this.stopped && !this.stopping) {
        options.onClose?.(event.code, event.reason);
      }
    };

    await new Promise<void>((resolve, reject) => {
      const onOpen = () => {
        ws.removeEventListener("error", onErr);
        resolve();
      };
      const onErr = () => {
        ws.removeEventListener("open", onOpen);
        reject(new Error("Could not connect to AssemblyAI streaming server."));
      };
      ws.addEventListener("open", onOpen, { once: true });
      ws.addEventListener("error", onErr, { once: true });
    });

    if (this.stopped) {
      await this.stop();
      return;
    }

    // 4. Mix active sources into a single zero-feedback 16kHz PCM stream.
    const audioContext = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
    this.audioContext = audioContext;
    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }
    if (this.stopped) {
      await this.cleanupAudio();
      return;
    }

    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    this.processor = processor;

    if (this.tabStream && this.tabStream.getAudioTracks().length > 0) {
      const tabSrc = audioContext.createMediaStreamSource(this.tabStream);
      tabSrc.connect(processor);
      this.sources.push(tabSrc);
    }
    if (this.micStream && this.micStream.getAudioTracks().length > 0) {
      const micSrc = audioContext.createMediaStreamSource(this.micStream);
      micSrc.connect(processor);
      this.sources.push(micSrc);
    }

    processor.onaudioprocess = (event) => {
      if (
        this.stopped ||
        this.stopping ||
        !this.sessionStarted ||
        ws.readyState !== WebSocket.OPEN
      ) {
        return;
      }

      const channelData = event.inputBuffer.getChannelData(0);
      let sumSquares = 0;
      for (let i = 0; i < channelData.length; i += 1) {
        sumSquares += channelData[i] * channelData[i];
      }
      const rms = Math.sqrt(sumSquares / channelData.length);
      options.onLevel?.(
        this.muted && !this.hasTabAudio ? 0 : Math.min(1, rms * 4.5),
      );

      const pcm = resampleToPcm16(
        channelData,
        audioContext.sampleRate,
        TARGET_SAMPLE_RATE,
      );
      if (this.muted && !this.hasTabAudio) {
        ws.send(new Int16Array(pcm.length).buffer);
      } else {
        ws.send(pcm.buffer);
      }
    };

    // Route through gain=0 so captured audio never echoes back out of speakers.
    const muteGain = audioContext.createGain();
    muteGain.gain.value = 0;
    this.muteGain = muteGain;
    processor.connect(muteGain);
    muteGain.connect(audioContext.destination);
  }

  async stop(): Promise<void> {
    if (this.stopping) return;
    this.stopping = true;
    await this.cleanupAudio();

    const ws = this.ws;
    if (ws) {
      if (ws.readyState === WebSocket.OPEN) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(() => {
            this.terminationResolve = null;
            resolve();
          }, TERMINATION_WAIT_MS);
          this.terminationResolve = () => {
            clearTimeout(timer);
            resolve();
          };
          try {
            ws.send(JSON.stringify({ type: "Terminate" }));
          } catch {
            clearTimeout(timer);
            this.terminationResolve = null;
            resolve();
          }
        });
      }
      this.stopped = true;
      if (
        ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING
      ) {
        ws.close();
      }
    } else {
      this.stopped = true;
    }

    this.ws = null;
  }
}
