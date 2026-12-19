"use client";

/**
 * Voice engine for the A1, A2 and B1 exam pages (the B2 page has its own copy of this logic and is not touched).
 *
 * What it does, the same way B2 does it:
 *  - listens to the microphone and sends each spoken sentence to the backend (ws://.../voice)
 *  - the backend transcribes it (Whisper), the LLM answers, Cartesia speaks the answer
 *  - plays the AI voice, shows the transcripts and the "AI thinking" state
 *
 * What is different from B2: the page tells the backend which level it is ("A1" | "A2" | "B1") and sends its own
 * exam content (cards, topics). The exam structure of each level lives in backend/levels/*.ts.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";

export type VoiceLevel = "A1" | "A2" | "B1";
export type VoiceSpeaker = "examiner" | "partner" | "user";
export type VoiceMessage = { id: number; sender: VoiceSpeaker | "system"; text: string; time: string };
// Points of the real Goethe speaking part of the level (the old four boxes are still sent for older pages)
export type OfficialScores = {
  max: number; // speaking points in the real exam of this level
  passMark: number; // speaking points that count as a pass for the speaking part
  total: number;
  parts: { key: string; label: string; points: number; max: number; comment?: string; cappedBy?: string }[];
  scaled?: { label: string; value: number; max: number }; // A1: 15 points count as 25 of 100
};
// The teacher's report: real quotes of the student, checked by the backend against the transcript
export type ReportProblem = {
  area: string;
  severity: "major" | "minor";
  stage: string;
  quote: string;
  issue: string;
  better: string;
  tip: string;
};
export type TeacherReportData = {
  summary: string;
  verdict: string;
  notAssessable: boolean;
  strengths: { text: string; quote: string }[];
  problems: ReportProblem[];
  nextSteps: string[];
  facts: {
    totalWords: number;
    secondsOfAudio: number;
    wordsPerMinute: number | null;
    clarityPercent: number | null;
    englishPercent: number;
    stages: { label: string; words: number; minWords: number; done: boolean }[];
    unclearTurns: { stage: string; text: string }[];
  };
};
export type VoiceScores = {
  vocabulary: number;
  grammar: number;
  fluency: number;
  interaction: number;
  overall: number;
  passed: boolean;
  feedback: string;
  official?: OfficialScores;
  report?: TeacherReportData;
};

type Options = {
  level: VoiceLevel;
  stageRef: MutableRefObject<string>; // the page keeps its current part here
  nextStage: (stage: string) => string | null;
  autoAdvanceStages: string[]; // the AI speaks alone, the page moves on when the AI is finished
  micOffStages: string[]; // the student must not speak in these parts
  onAdvance: (to: string) => void; // the backend says this part is over: the page goes to the next part
  onRoundDone?: (stage: string, round: number) => void; // one round inside a part is over (A1 cards)
  onResultReady?: () => void; // the final scores arrived and Rachel finished speaking
};

const MIN_VOICED_MS = 400;
const SPEECH_MARGIN = 8;
const MIN_THRESHOLD = 22;
const IDLE_RESTART_MS = 3000;
const AFTER_AI_IGNORE_MS = 700;
const SILENCE_MS = 800; // silence before a spoken sentence is sent
export const BAR_COUNT = 28;

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8787/voice";

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function useVoiceExam(options: Options) {
  const optsRef = useRef(options);
  optsRef.current = options;

  const [status, setStatus] = useState("Press Start Exam");
  const [connected, setConnected] = useState(false);
  const [isAiBusy, setIsAiBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false); // the AI voice is playing
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<VoiceSpeaker | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micActive, setMicActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [micError, setMicError] = useState<"denied" | "unavailable" | null>(null);
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [scores, setScores] = useState<VoiceScores | null>(null);

  const barsRef = useRef<number[]>(new Array<number>(BAR_COUNT).fill(0));
  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef(0);

  const isSpeakingRef = useRef(false);
  const isPlayingRef = useRef(false);
  const isAiBusyRef = useRef(false);
  const mutedRef = useRef(false);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechDetectedRef = useRef(false);
  const noiseFloorRef = useRef(10);
  const voicedMsRef = useRef(0);
  const lastFrameRef = useRef(0);
  const ignoreUntilRef = useRef(0);
  const recorderBusyRef = useRef(false);
  const lastRestartRef = useRef(0);
  const resultPendingRef = useRef(false);
  const autoNextAfterAudioRef = useRef<string | null>(null); // advance to this part when the audio ends
  const roundDoneAfterAudioRef = useRef<{ stage: string; round: number } | null>(null);
  const ctxRef = useRef<Record<string, unknown>>({}); // latest exam content, sent again if the page reconnects
  const idRef = useRef(0);
  const startingMicRef = useRef(false);

  const setBusy = useCallback((v: boolean) => {
    isAiBusyRef.current = v;
    setIsAiBusy(v);
  }, []);

  const addMessage = useCallback((sender: VoiceMessage["sender"], text: string) => {
    idRef.current += 1;
    const id = idRef.current;
    setMessages((prev) => [...prev, { id, sender, text, time: nowLabel() }]);
  }, []);

  const sendSpeaking = useCallback((value: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "speaking", value }));
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    isPlayingRef.current = false;
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, []);

  /* ---------- recorder ---------- */

  const newRecorder = useCallback(() => {
    if (!micStreamRef.current) return;
    const mr = new MediaRecorder(micStreamRef.current, { mimeType: "audio/webm" });
    mediaRecorderRef.current = mr;
    mr.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunksRef.current.push(e.data);
    };
    mr.start(100);
    lastRestartRef.current = performance.now();
  }, []);

  const restartRecorder = useCallback(async () => {
    if (recorderBusyRef.current || !micStreamRef.current) return;
    recorderBusyRef.current = true;
    try {
      const old = mediaRecorderRef.current;
      if (old && old.state !== "inactive") {
        old.stop();
        await new Promise((r) => setTimeout(r, 150));
      }
      audioChunksRef.current = [];
      newRecorder();
    } finally {
      recorderBusyRef.current = false;
    }
  }, [newRecorder]);

  const finishResultIfReady = useCallback(() => {
    if (optsRef.current.stageRef.current === "RESULT" && resultPendingRef.current) {
      resultPendingRef.current = false;
      optsRef.current.onResultReady?.();
    }
  }, []);

  /* ---------- AI voice ---------- */

  const playAudioMp3 = useCallback(
    async (base64: string) => {
      try {
        if (currentAudioRef.current) {
          currentAudioRef.current.pause();
          currentAudioRef.current = null;
        }

        isPlayingRef.current = true;
        isSpeakingRef.current = true;
        setIsSpeaking(true);

        speechDetectedRef.current = false;
        voicedMsRef.current = 0;
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }

        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([bytes], { type: "audio/mp3" }));
        const audio = new Audio(url);
        currentAudioRef.current = audio;

        audio.onended = () => {
          URL.revokeObjectURL(url);
          isPlayingRef.current = false;
          isSpeakingRef.current = false;
          currentAudioRef.current = null;
          setIsSpeaking(false);
          setActiveSpeaker(null);
          setBusy(false); // the AI finished speaking, the student may speak

          const stage = optsRef.current.stageRef.current;
          finishResultIfReady();

          if (autoNextAfterAudioRef.current) {
            // the backend decided this part is over: move on after the AI finished speaking
            const to = autoNextAfterAudioRef.current;
            autoNextAfterAudioRef.current = null;
            setStatus("Weiter zum nächsten Teil...");
            setTimeout(() => {
              if (optsRef.current.stageRef.current === stage) optsRef.current.onAdvance(to);
            }, 1200);
          } else if (roundDoneAfterAudioRef.current) {
            const r = roundDoneAfterAudioRef.current;
            roundDoneAfterAudioRef.current = null;
            setTimeout(() => {
              if (optsRef.current.stageRef.current === r.stage) optsRef.current.onRoundDone?.(r.stage, r.round);
            }, 900);
          } else if (optsRef.current.autoAdvanceStages.includes(stage)) {
            setStatus("Weiter zum nächsten Teil...");
            setTimeout(() => {
              const nxt = optsRef.current.nextStage(stage);
              if (nxt && optsRef.current.stageRef.current === stage) optsRef.current.onAdvance(nxt);
            }, 1200);
          } else if (optsRef.current.micOffStages.includes(stage)) {
            setStatus("Nur Zuhören");
          } else if (stage !== "RESULT") {
            setStatus("Listening... speak now 🎤");
            ignoreUntilRef.current = performance.now() + AFTER_AI_IGNORE_MS;
            setTimeout(() => {
              if (!speechDetectedRef.current) void restartRecorder();
            }, AFTER_AI_IGNORE_MS);
          }
        };

        audio.onerror = () => {
          isPlayingRef.current = false;
          isSpeakingRef.current = false;
          currentAudioRef.current = null;
          setIsSpeaking(false);
          setBusy(false);
          setActiveSpeaker(null);
        };

        await audio.play();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.warn("Audio play error:", err);
        isPlayingRef.current = false;
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setBusy(false);
        setActiveSpeaker(null);
      }
    },
    [finishResultIfReady, restartRecorder, setBusy]
  );

  /* ---------- student speech ---------- */

  const processSpeech = useCallback(async () => {
    if (isSpeakingRef.current || !mediaRecorderRef.current || isAiBusyRef.current) {
      sendSpeaking(false);
      return;
    }

    const voicedMs = voicedMsRef.current;
    voicedMsRef.current = 0;

    recorderBusyRef.current = true;
    mediaRecorderRef.current.stop();
    await new Promise((r) => setTimeout(r, 200));

    const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
    audioChunksRef.current = [];
    newRecorder();
    recorderBusyRef.current = false;

    if (voicedMs < MIN_VOICED_MS || audioBlob.size < 3000) {
      sendSpeaking(false);
      return;
    }

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      setStatus("Processing speech...");
      setBusy(true); // lock the mic while the backend works
      wsRef.current.send(await audioBlob.arrayBuffer());
    }
  }, [newRecorder, sendSpeaking, setBusy]);

  /* ---------- websocket ---------- */

  const connectWS = useCallback(
    async (stage: string) => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      isPlayingRef.current = false;
      setConnected(false);

      let token = "";
      try {
        const r = await fetch("/api/ws-token");
        if (r.ok) token = ((await r.json()) as { token?: string }).token || "";
      } catch {
        token = "";
      }

      const ws = new WebSocket(token ? `${WS_URL}?token=${encodeURIComponent(token)}` : WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "start", level: optsRef.current.level, stage, ctx: ctxRef.current }));
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data as string);
          const stageNow = optsRef.current.stageRef.current;

          if (msg.type === "connected") {
            setConnected(true);
            setStatus("Connected! Starting...");
          }

          if (msg.type === "turn_complete") {
            // nothing more is coming: unlock the mic unless the AI is still speaking
            if (!isPlayingRef.current) {
              setBusy(false);
              if (
                !optsRef.current.autoAdvanceStages.includes(stageNow) &&
                !optsRef.current.micOffStages.includes(stageNow) &&
                stageNow !== "RESULT"
              ) {
                setStatus("Listening... speak now 🎤");
              }
              finishResultIfReady();
            }
          }

          if (msg.type === "auto_next") {
            // the backend decided this part is over
            if (msg.from !== stageNow || !msg.to) return;
            if (msg.afterAudio && isPlayingRef.current) {
              autoNextAfterAudioRef.current = msg.to as string; // advance when the audio ends
            } else {
              setTimeout(
                () => {
                  if (optsRef.current.stageRef.current === msg.from) optsRef.current.onAdvance(msg.to as string);
                },
                msg.afterAudio ? 1200 : 600
              );
            }
          }

          if (msg.type === "round_done") {
            if (msg.stage !== stageNow) return;
            if (msg.afterAudio && isPlayingRef.current) {
              roundDoneAfterAudioRef.current = { stage: msg.stage as string, round: Number(msg.round) || 0 };
            } else {
              setTimeout(() => {
                if (optsRef.current.stageRef.current === msg.stage) {
                  optsRef.current.onRoundDone?.(msg.stage as string, Number(msg.round) || 0);
                }
              }, 600);
            }
          }

          if (msg.type === "processing") {
            setStatus("AI thinking...");
            setBusy(true);
          }

          if (msg.type === "audio_mp3") {
            setActiveSpeaker(msg.speaker === "partner" ? "partner" : "examiner");
            await playAudioMp3(msg.data as string);
          }

          if (msg.type === "result_scores") {
            setScores(msg.data as VoiceScores);
            resultPendingRef.current = true;
          }

          if (msg.type === "transcript_ai") {
            addMessage(msg.speaker === "partner" ? "partner" : "examiner", msg.text as string);
          }

          if (msg.type === "transcript_user") {
            addMessage("user", msg.text as string);
          }

          if (msg.type === "interrupted") {
            stopAudio();
            setBusy(false);
            setActiveSpeaker(null);
            setStatus("Listening... 🎤");
          }

          if (msg.type === "error") {
            console.warn("Backend error handled");
            setStatus("Network problem — please speak again 🎤");
            setBusy(false);
            isPlayingRef.current = false;
            finishResultIfReady();
            if (stageNow === "RESULT") optsRef.current.onResultReady?.();
          }
        } catch (err) {
          console.error("WS message error:", err);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        setStatus("Disconnected");
      };
      ws.onerror = () => setStatus("Connection error");
    },
    [addMessage, finishResultIfReady, playAudioMp3, setBusy, stopAudio]
  );

  /* ---------- microphone and silence detection ---------- */

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") mediaRecorderRef.current.stop();
    mediaRecorderRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    barsRef.current.fill(0);
    setMicActive(false);
    setUserSpeaking(false);
    setAudioLevel(0);
  }, []);

  const startMic = useCallback(async () => {
    if (micStreamRef.current || startingMicRef.current) return;
    startingMicRef.current = true;
    setMicError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      micStreamRef.current = stream;

      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      audioContext.createMediaStreamSource(stream).connect(analyser);

      audioChunksRef.current = [];
      newRecorder();
      setMicActive(true);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const LOW_BIN = 10;
      const HIGH_BIN = 109;
      const span = HIGH_BIN - LOW_BIN + 1;
      lastFrameRef.current = performance.now();
      let shownSpeaking = false;

      const checkVAD = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = LOW_BIN; i <= HIGH_BIN; i++) sum += dataArray[i]!;
        const volume = sum / span;
        setAudioLevel(Math.min(100, Math.round(volume * 2.5)));

        const now = performance.now();
        const dt = now - lastFrameRef.current;
        lastFrameRef.current = now;

        const stage = optsRef.current.stageRef.current;
        const micDisabled = optsRef.current.micOffStages.includes(stage) || isAiBusyRef.current || mutedRef.current;

        // keep the buffer empty while the student is not supposed to speak
        if (micDisabled) audioChunksRef.current = [];

        const busy = isSpeakingRef.current || now < ignoreUntilRef.current || micDisabled;

        if (!busy && !speechDetectedRef.current) {
          noiseFloorRef.current = noiseFloorRef.current * 0.97 + volume * 0.03;
        }
        const threshold = Math.max(MIN_THRESHOLD, noiseFloorRef.current * 1.8 + SPEECH_MARGIN);
        const loud = volume > threshold;

        // the wave bars follow the real microphone volume
        const bars = barsRef.current;
        for (let b = 0; b < BAR_COUNT; b++) {
          const from = LOW_BIN + Math.floor((b * span) / BAR_COUNT);
          const to = Math.max(from + 1, LOW_BIN + Math.floor(((b + 1) * span) / BAR_COUNT));
          let peak = 0;
          for (let k = from; k < to && k <= HIGH_BIN; k++) peak = Math.max(peak, dataArray[k]!);
          const target = loud && !busy ? Math.min(1, (peak / 255) * 1.3) : 0;
          const old = bars[b]!;
          const next = target > old ? target : old * 0.82;
          bars[b] = next < 0.02 ? 0 : next;
        }

        if (loud && !busy) {
          voicedMsRef.current += dt;
          if (!speechDetectedRef.current) {
            speechDetectedRef.current = true;
            setActiveSpeaker("user");
            setStatus("Speaking... 🎤");
            sendSpeaking(true);
          }
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
        } else if (speechDetectedRef.current && !busy) {
          if (!silenceTimerRef.current) {
            silenceTimerRef.current = setTimeout(async () => {
              speechDetectedRef.current = false;
              setActiveSpeaker(null);
              silenceTimerRef.current = null;
              await processSpeech();
            }, SILENCE_MS);
          }
        }

        const nowSpeaking = speechDetectedRef.current && !busy;
        if (nowSpeaking !== shownSpeaking) {
          shownSpeaking = nowSpeaking;
          setUserSpeaking(nowSpeaking);
        }

        if (!busy && !speechDetectedRef.current && !loud && !recorderBusyRef.current && now - lastRestartRef.current > IDLE_RESTART_MS) {
          void restartRecorder();
        }

        rafRef.current = requestAnimationFrame(checkVAD);
      };

      rafRef.current = requestAnimationFrame(checkVAD);
    } catch (err) {
      console.error("Mic error:", err);
      stopMic();
      setMicError(err instanceof DOMException && err.name === "NotAllowedError" ? "denied" : "unavailable");
      setStatus("Microphone access denied or error");
    } finally {
      startingMicRef.current = false;
    }
  }, [newRecorder, processSpeech, restartRecorder, sendSpeaking, stopMic]);

  /* ---------- what the page calls ---------- */

  // start a new exam: microphone first (needs the click), then the backend connection
  const start = useCallback(
    async (stage: string, ctx: Record<string, unknown>) => {
      ctxRef.current = { ...ctx };
      setMessages([]);
      setScores(null);
      resultPendingRef.current = false;
      autoNextAfterAudioRef.current = null;
      roundDoneAfterAudioRef.current = null;
      setMuted(false);
      mutedRef.current = false;
      setStatus("Starting...");
      setBusy(false);
      await startMic();
      void connectWS(stage);
    },
    [connectWS, setBusy, startMic]
  );

  // the page moved to another part
  const changeStage = useCallback(
    (stage: string, ctx?: Record<string, unknown>) => {
      if (ctx) ctxRef.current = { ...ctxRef.current, ...ctx };
      autoNextAfterAudioRef.current = null;
      roundDoneAfterAudioRef.current = null;
      if (stage !== "RESULT") resultPendingRef.current = false;
      stopAudio();
      setActiveSpeaker(null);
      setBusy(stage === "RESULT");
      speechDetectedRef.current = false;
      voicedMsRef.current = 0;

      const o = optsRef.current;
      if (stage === "RESULT") setStatus("Analyzing final score...");
      else if (o.autoAdvanceStages.includes(stage) || o.micOffStages.includes(stage)) setStatus("Nur Zuhören (AI speaking)");
      else setStatus("Bereit. Bitte sprechen Sie...");

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "stage_change", stage, ctx: ctx ?? undefined }));
      } else {
        void connectWS(stage);
      }
    },
    [connectWS, setBusy, stopAudio]
  );

  // something changed inside the current part (a card was drawn, the next round starts, a topic was chosen)
  const sendContext = useCallback((ctx: Record<string, unknown>, opts?: { newRound?: boolean; speak?: boolean }) => {
    ctxRef.current = { ...ctxRef.current, ...ctx };
    if (opts?.newRound) {
      roundDoneAfterAudioRef.current = null;
      speechDetectedRef.current = false;
      voicedMsRef.current = 0;
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "context", ctx, newRound: opts?.newRound === true, speak: opts?.speak === true }));
    }
  }, []);

  const stop = useCallback(() => {
    stopAudio();
    wsRef.current?.close();
    wsRef.current = null;
    stopMic();
    setConnected(false);
    setActiveSpeaker(null);
    setBusy(false);
    autoNextAfterAudioRef.current = null;
    roundDoneAfterAudioRef.current = null;
    resultPendingRef.current = false;
    setStatus("Press Start Exam");
  }, [setBusy, stopAudio, stopMic]);

  const setMicMuted = useCallback((v: boolean) => {
    mutedRef.current = v;
    setMuted(v);
  }, []);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      cancelAnimationFrame(rafRef.current);
      void audioContextRef.current?.close().catch(() => {});
      currentAudioRef.current?.pause();
    };
  }, []);

  // same shape as the old useMic() of the A2 and B1 pages, so the wave and the buttons keep working
  const mic = {
    active: micActive && !muted,
    speaking: userSpeaking,
    error: micError,
    barsRef,
    start: () => setMicMuted(false),
    stop: () => setMicMuted(true),
  };

  return {
    mic,
    status,
    connected,
    isAiBusy,
    isSpeaking,
    userSpeaking,
    activeSpeaker,
    audioLevel,
    muted,
    messages,
    scores,
    addMessage,
    start,
    changeStage,
    sendContext,
    stop,
    setMicMuted,
  };
}