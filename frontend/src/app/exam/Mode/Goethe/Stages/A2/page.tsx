"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./A2.css";

type A2Stage = "INTRO" | "TEIL1" | "TEIL2" | "TEIL3" | "RESULT";
type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };
type Card = { title: string; intro?: string; items: string[]; prompts: string[] };

const TOTAL_SECONDS = 900; // 15 minutes for the pair

const STAGES: { key: A2Stage; label: string; sub: string; seconds: number }[] = [
  { key: "INTRO", label: "Intro", sub: "Einleitung", seconds: 0 }, // not timed
  { key: "TEIL1", label: "Teil 1", sub: "Fragen stellen", seconds: 180 },
  { key: "TEIL2", label: "Teil 2", sub: "Über sich sprechen", seconds: 180 },
  { key: "TEIL3", label: "Teil 3", sub: "Gemeinsam planen", seconds: 300 },
  { key: "RESULT", label: "Ergebnis", sub: "Bewertung", seconds: 0 },
];

/* ---------- practice cards (add more any time) ---------- */

const TEIL1_CARDS: Card[] = [
  {
    title: "Freizeit",
    items: ["Hobby?", "Sport?", "Wochenende?", "Freunde?"],
    prompts: [
      "Was machst du in deiner Freizeit?",
      "Machst du gern Sport?",
      "Was machst du am Wochenende?",
      "Triffst du oft deine Freunde?",
    ],
  },
  {
    title: "Wohnen",
    items: ["Wohnort?", "Wohnung oder Haus?", "Zimmer?", "Nachbarn?"],
    prompts: [
      "Wo wohnst du?",
      "Wohnst du in einer Wohnung oder in einem Haus?",
      "Wie viele Zimmer hast du?",
      "Wie sind deine Nachbarn?",
    ],
  },
  {
    title: "Essen und Trinken",
    items: ["Lieblingsessen?", "Frühstück?", "Kochen?", "Restaurant?"],
    prompts: [
      "Was ist dein Lieblingsessen?",
      "Was isst du zum Frühstück?",
      "Kochst du gern?",
      "Gehst du oft ins Restaurant?",
    ],
  },
  {
    title: "Arbeit und Schule",
    items: ["Beruf?", "Arbeitszeit?", "Kollegen?", "Sprachkurs?"],
    prompts: [
      "Was machst du beruflich?",
      "Wann beginnt deine Arbeit?",
      "Wie sind deine Kollegen?",
      "Wo lernst du Deutsch?",
    ],
  },
];

const TEIL2_CARDS: Card[] = [
  {
    title: "Meine Familie",
    items: ["Familie", "Geschwister", "Kinder", "Eltern"],
    prompts: ["Wohnen Ihre Eltern auch hier?", "Was machen Sie gern mit Ihrer Familie?"],
  },
  {
    title: "Mein Alltag",
    items: ["Aufstehen", "Arbeit / Schule", "Mittagessen", "Abend"],
    prompts: ["Um wie viel Uhr stehen Sie auf?", "Was machen Sie abends?"],
  },
  {
    title: "Meine Stadt",
    items: ["Wohnort", "Verkehr", "Lieblingsort", "Wetter"],
    prompts: ["Wie kommen Sie zur Arbeit oder zur Schule?", "Welcher Ort gefällt Ihnen am besten?"],
  },
  {
    title: "Mein Urlaub",
    items: ["Wohin?", "Mit wem?", "Wie lange?", "Was machen?"],
    prompts: ["Wo waren Sie zuletzt im Urlaub?", "Was machen Sie am liebsten im Urlaub?"],
  },
];

const TEIL3_CARDS: Card[] = [
  {
    title: "Eine Geburtstagsfeier",
    intro: "Ein Freund hat bald Geburtstag. Sie planen zusammen eine kleine Feier.",
    items: ["Wann?", "Wo?", "Wen einladen?", "Essen und Trinken?", "Musik?"],
    prompts: [
      "Wie wäre es mit Samstag?",
      "Wir können im Park feiern. Was meinst du?",
      "Soll ich einen Kuchen mitbringen?",
      "Wen sollen wir einladen?",
    ],
  },
  {
    title: "Ein Ausflug",
    intro: "Sie möchten am Wochenende zusammen einen Ausflug machen.",
    items: ["Wohin?", "Wann?", "Wie fahren?", "Was mitnehmen?"],
    prompts: [
      "Wollen wir an den See fahren?",
      "Wir könnten mit dem Zug fahren. Einverstanden?",
      "Ich bringe etwas zu essen mit.",
      "Wann treffen wir uns?",
    ],
  },
  {
    title: "Ein Kinoabend",
    intro: "Sie möchten zusammen ins Kino gehen.",
    items: ["Welcher Film?", "Wann?", "Treffpunkt?", "Essen?"],
    prompts: [
      "Welchen Film möchtest du sehen?",
      "Ist Freitagabend gut für dich?",
      "Wir können uns vor dem Kino treffen.",
      "Wollen wir danach noch etwas essen?",
    ],
  },
];

type ExamContent = { t1: Card; t2: Card; t3: Card };

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function makeContent(): ExamContent {
  return { t1: pickOne(TEIL1_CARDS), t2: pickOne(TEIL2_CARDS), t3: pickOne(TEIL3_CARDS) };
}

const DEFAULT_CONTENT: ExamContent = { t1: TEIL1_CARDS[0]!, t2: TEIL2_CARDS[0]!, t3: TEIL3_CARDS[0]! };

function scriptFor(stage: A2Stage, content: ExamContent): { sender: Speaker; text: string }[] {
  switch (stage) {
    case "INTRO":
      return [
        {
          sender: "examiner",
          text: "Guten Tag! Mein Name ist Frau Becker. Das ist mein Kollege. Wie heißen Sie und woher kommen Sie? (Die Einleitung wird nicht bewertet.)",
        },
      ];
    case "TEIL1":
      return [
        {
          sender: "examiner",
          text: `Teil eins: Sie bekommen eine Karte zum Thema „${content.t1.title}“. Stellen Sie Ihrem Partner vier Fragen mit den Stichwörtern und antworten Sie auf seine Fragen.`,
        },
      ];
    case "TEIL2":
      return [
        {
          sender: "examiner",
          text: `Teil zwei: Erzählen Sie etwas über sich. Ihr Thema ist „${content.t2.title}“. Die Stichwörter helfen Ihnen. Danach stelle ich Ihnen noch ein oder zwei Fragen.`,
        },
      ];
    case "TEIL3":
      return [
        {
          sender: "examiner",
          text: `Teil drei: Planen Sie zusammen etwas. Ihre Aufgabe: „${content.t3.title}“. Machen Sie Vorschläge, stellen Sie Fragen und reagieren Sie auf die Ideen Ihres Partners.`,
        },
      ];
    case "RESULT":
      return [{ sender: "examiner", text: "Die Prüfung ist beendet. Vielen Dank für Ihre Teilnahme!" }];
  }
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/* ---------- REAL MICROPHONE (the wave moves only when you speak) ---------- */

const BAR_COUNT = 28;

function useMic() {
  const [active, setActive] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<"denied" | "unavailable" | null>(null);

  const barsRef = useRef<number[]>(new Array<number>(BAR_COUNT).fill(0));
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const startingRef = useRef(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (ctxRef.current) {
      void ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    barsRef.current.fill(0);
    setActive(false);
    setSpeaking(false);
  }, []);

  const start = useCallback(async () => {
    if (streamRef.current || startingRef.current) return;
    startingRef.current = true;
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") await ctx.resume();

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.5;
      ctx.createMediaStreamSource(stream).connect(analyser);
      streamRef.current = stream;
      ctxRef.current = ctx;

      const freq = new Uint8Array(analyser.frequencyBinCount);
      const wave = new Uint8Array(analyser.fftSize);
      const binHz = ctx.sampleRate / analyser.fftSize;
      const firstBin = Math.max(1, Math.round(100 / binHz));
      const lastBin = Math.min(freq.length - 1, Math.round(3800 / binHz));
      const span = lastBin - firstBin + 1;

      let floor = 0; // room noise, learned in the first half second
      let frames = 0;
      let loud = 0;
      let isSpeaking = false;

      const tick = () => {
        analyser.getByteTimeDomainData(wave);
        let sum = 0;
        for (let i = 0; i < wave.length; i++) {
          const v = (wave[i]! - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / wave.length);
        if (frames < 30) {
          floor = Math.min(0.08, Math.max(floor, rms));
          frames += 1;
        }
        const voiced = rms > Math.max(0.02, floor * 1.8 + 0.01);
        if (!voiced && frames >= 30) floor = floor * 0.98 + Math.min(rms, 0.08) * 0.02;

        analyser.getByteFrequencyData(freq);
        const bars = barsRef.current;
        for (let b = 0; b < BAR_COUNT; b++) {
          const from = firstBin + Math.floor((b * span) / BAR_COUNT);
          const to = Math.max(from + 1, firstBin + Math.floor(((b + 1) * span) / BAR_COUNT));
          let peak = 0;
          for (let k = from; k < to && k <= lastBin; k++) peak = Math.max(peak, freq[k]!);
          const target = voiced ? Math.min(1, (peak / 255) * 1.3) : 0;
          const old = bars[b]!;
          const next = target > old ? target : old * 0.82;
          bars[b] = next < 0.02 ? 0 : next;
        }

        loud = voiced ? Math.min(loud + 1, 6) : Math.max(loud - 1, 0);
        const nowSpeaking = loud >= 3;
        if (nowSpeaking !== isSpeaking) {
          isSpeaking = nowSpeaking;
          setSpeaking(nowSpeaking);
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
      setActive(true);
    } catch (e) {
      stop();
      setError(e instanceof DOMException && e.name === "NotAllowedError" ? "denied" : "unavailable");
    } finally {
      startingRef.current = false;
    }
  }, [stop]);

  useEffect(() => stop, [stop]); // microphone off when the page closes

  return { active, speaking, error, barsRef, start, stop };
}

export default function A2ExamPage() {
  const [stage, setStage] = useState<A2Stage>("INTRO");
  const [examStarted, setExamStarted] = useState(false);
  const [timer, setTimer] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<ExamContent>(DEFAULT_CONTENT);
  const [showResult, setShowResult] = useState(false);
  const [promptNo, setPromptNo] = useState(0);

  const mic = useMic();
  const { stop: stopMic } = mic;

  const stageRef = useRef<A2Stage>("INTRO");
  const contentRef = useRef<ExamContent>(DEFAULT_CONTENT);
  const messageIdRef = useRef(0);
  const speakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const goNextRef = useRef<() => void>(() => {});
  const waveRef = useRef<HTMLDivElement | null>(null);

  const stageIndex = STAGES.findIndex((s) => s.key === stage);
  const stageInfo = STAGES[stageIndex]!;

  const addMessage = useCallback((sender: ChatMessage["sender"], text: string) => {
    messageIdRef.current += 1;
    const id = messageIdRef.current;
    setMessages((prev) => [...prev, { id, sender, text, time: nowLabel() }]);
  }, []);

  const flashSpeaker = useCallback((who: Speaker) => {
    setActiveSpeaker(who);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => setActiveSpeaker(null), 3500);
  }, []);

  const enterStage = useCallback(
    (next: A2Stage) => {
      stageRef.current = next;
      setStage(next);
      setPromptNo(0);
      stopMic();
      addMessage("system", `--- ${next} ---`);
      const lines = scriptFor(next, contentRef.current);
      for (const line of lines) addMessage(line.sender, line.text);
      const last = lines[lines.length - 1];
      if (last) flashSpeaker(last.sender);
      if (next === "RESULT") setShowResult(true);
    },
    [addMessage, flashSpeaker, stopMic]
  );

  const goNext = useCallback(() => {
    const idx = STAGES.findIndex((s) => s.key === stageRef.current);
    const nxt = STAGES[idx + 1];
    if (nxt) enterStage(nxt.key);
  }, [enterStage]);

  goNextRef.current = goNext;

  // countdown for the current part; moves on by itself when time is up
  useEffect(() => {
    if (!examStarted) return;
    const total = STAGES.find((s) => s.key === stage)!.seconds;
    setTimer(total);
    if (total <= 0) return;

    let left = total;
    const id = setInterval(() => {
      left -= 1;
      setTimer(left);
      if (left <= 0) {
        clearInterval(id);
        goNextRef.current();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [examStarted, stage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    };
  }, []);

  // the wave: every bar follows the real microphone volume
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = waveRef.current;
      if (el) {
        for (let i = 0; i < el.children.length; i++) {
          const v = mic.barsRef.current[i] ?? 0;
          const bar = el.children[i] as HTMLElement;
          bar.style.height = `${5 + v * 27}px`;
          bar.style.opacity = `${0.45 + v * 0.55}`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mic.barsRef]);

  function startExam() {
    const fresh = makeContent();
    contentRef.current = fresh;
    setContent(fresh);
    setMessages([]);
    setShowResult(false);
    setExamStarted(true);
    enterStage("INTRO");
  }

  function endExam() {
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    stopMic();
    stageRef.current = "INTRO";
    setStage("INTRO");
    setExamStarted(false);
    setActiveSpeaker(null);
    setShowResult(false);
    setMessages([]);
    setPromptNo(0);
    setTimer(0);
  }

  // Teil 1 and Teil 3: the partner speaks. Teil 2: the examiner asks.
  function nextPrompt() {
    if (!examStarted) return;
    let who: Speaker = "partner";
    let list: string[] = [];
    if (stage === "TEIL1") list = content.t1.prompts;
    if (stage === "TEIL2") {
      who = "examiner";
      list = content.t2.prompts;
    }
    if (stage === "TEIL3") list = content.t3.prompts;
    if (list.length === 0) return;
    addMessage(who, list[promptNo % list.length]!);
    flashSpeaker(who);
    setPromptNo((n) => n + 1);
  }

  const micAllowed = examStarted && (stage === "TEIL1" || stage === "TEIL2" || stage === "TEIL3");
  const isLive = examStarted && stage !== "RESULT";

  let statusText = "Press Start Exam";
  if (examStarted) {
    if (stage === "INTRO") statusText = "Nur Zuhören";
    else if (stage === "RESULT") statusText = "Prüfung beendet";
    else if (mic.error === "denied") statusText = "Mikrofon blockiert: Schloss-Symbol anklicken und erlauben";
    else if (mic.error === "unavailable") statusText = "Kein Mikrofon gefunden";
    else if (mic.speaking) statusText = "Sie sprechen... 🎤";
    else if (mic.active) statusText = "Mikrofon an. Bitte sprechen Sie.";
    else statusText = "Bereit. Drücken Sie „Sprechen“.";
  }

  // the greeting is not timed: show the full exam length until Teil 1 starts
  let timerText = formatClock(timer);
  if (!examStarted || stage === "INTRO") timerText = formatClock(TOTAL_SECONDS);
  if (stage === "RESULT") timerText = formatClock(0);
  const timerLow = examStarted && stageInfo.seconds > 0 && timer > 0 && timer < 60;

  const personClass = (who: Speaker) => {
    const speaking = who === "user" ? mic.speaking : activeSpeaker === who;
    return `a2-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return mic.speaking ? "Spricht..." : mic.active ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Beobachtet & bewertet";
  };

  return (
    <div className="a2-shell">
      {/* HEADER */}
      <header className="a2-header">
        <div className="a2-brand">
          <div className="a2-brand-mark">A2</div>
          <div>
            <h1 className="a2-brand-title">German Practice Exam</h1>
            <p className="a2-brand-sub">Goethe-Zertifikat A2 · Sprechen</p>
          </div>
        </div>

        <div className="a2-header-right">
          <span className="a2-level-chip">CEFR A2</span>
          <span className="a2-live-chip">
            <span className={`a2-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`a2-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="a2-stepper" aria-label="Exam progress">
        <div className="a2-stepper-inner">
          {STAGES.map((s, i) => {
            const state = i === stageIndex ? "active" : examStarted && i < stageIndex ? "done" : "";
            return (
              <div key={s.key} className={`a2-step ${state}`}>
                <div className="a2-step-num">{state === "done" ? "✓" : i + 1}</div>
                <div className="a2-step-label">
                  <span>{s.label}</span>
                  <span className="a2-step-sub">{s.sub}</span>
                </div>
                {i < STAGES.length - 1 && <span className="a2-step-sep">/</span>}
              </div>
            );
          })}
        </div>
      </nav>

      <main className="a2-main">
        {/* LEFT: ROOM */}
        <section className="a2-panel a2-panel-pad">
          <div className="a2-panel-head">
            <h2 className="a2-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            <span className="a2-status-text">{statusText}</span>
          </div>

          <div className="a2-people">
            <div className={personClass("user")}>
              <div className="a2-avatar">ME</div>
              <p className="a2-person-name">Sie (Kandidat A)</p>
              <p className="a2-person-state">{personState("user")}</p>
            </div>

            <div className={personClass("partner")}>
              <div className="a2-avatar">B</div>
              <p className="a2-person-name">Josh (Kandidat B)</p>
              <p className="a2-person-state">{personState("partner")}</p>
            </div>

            <div className={personClass("examiner")}>
              <div className="a2-avatar">Prüfer</div>
              <p className="a2-person-name">Rachel (Prüferin)</p>
              <p className="a2-person-state">{personState("examiner")}</p>
            </div>
          </div>

          <div ref={waveRef} className={`a2-wave ${mic.active ? "live" : ""}`} aria-hidden="true">
            {Array.from({ length: BAR_COUNT }).map((_, i) => (
              <div key={i} className="a2-wave-bar" />
            ))}
          </div>

          <div className="a2-controls">
            {!examStarted ? (
              <button type="button" className="a2-btn start full" onClick={startExam}>
                Start Exam
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`a2-btn mic ${mic.active ? "on" : ""}`}
                  disabled={!micAllowed}
                  onClick={() => (mic.active ? mic.stop() : void mic.start())}
                >
                  {mic.active ? "■ Stop" : "🎙 Sprechen"}
                </button>
                <button type="button" className="a2-btn next" disabled={stage === "RESULT"} onClick={goNext}>
                  {stage === "INTRO" ? "Teil 1 starten →" : "Next part →"}
                </button>
                <button type="button" className="a2-btn end full" onClick={endExam}>
                  End exam &#10005;
                </button>
              </>
            )}
          </div>
        </section>

        {/* MIDDLE: TASK CARDS */}
        <section className="a2-panel a2-panel-pad a2-cards">
          <div className="a2-panel-head" style={{ marginBottom: 0, borderBottom: "none", paddingBottom: 0 }}>
            <h2 className="a2-panel-title accent">Exam Topics</h2>
            <span className="a2-task-tag">A2</span>
          </div>

          {/* TEIL 1 */}
          <div className={`a2-task ${stage === "TEIL1" ? "active" : ""}`}>
            <div className="a2-task-head">
              <span className="a2-task-tag">Teil 1</span>
              {stage === "TEIL1" ? <span className="a2-task-live">AKTIV</span> : <span className="a2-task-points">≈ 3 Min.</span>}
            </div>
            <h3 className="a2-task-title">Fragen stellen: {content.t1.title}</h3>
            <p className="a2-task-text">
              Stellen Sie Ihrem Partner mit den Stichwörtern vier Fragen. Danach antworten Sie auf seine Fragen.
            </p>
            <div className="a2-keywords">
              {content.t1.items.map((w) => (
                <div key={w} className="a2-keyword">
                  {w}
                </div>
              ))}
            </div>
            {examStarted && stage === "TEIL1" && (
              <button type="button" className="a2-next-btn" onClick={nextPrompt}>
                Partner fragt &rarr;
              </button>
            )}
          </div>

          {/* TEIL 2 */}
          <div className={`a2-task ${stage === "TEIL2" ? "active" : ""}`}>
            <div className="a2-task-head">
              <span className="a2-task-tag">Teil 2</span>
              {stage === "TEIL2" ? <span className="a2-task-live">AKTIV</span> : <span className="a2-task-points">≈ 3 Min. pro Person</span>}
            </div>
            <h3 className="a2-task-title">Über sich sprechen: {content.t2.title}</h3>
            <p className="a2-task-text">
              Erzählen Sie mit den Stichwörtern etwas über sich. Danach stellt die Prüferin ein oder zwei Fragen.
            </p>
            <div className="a2-keywords">
              {content.t2.items.map((w) => (
                <div key={w} className="a2-keyword">
                  {w}
                </div>
              ))}
            </div>
            {examStarted && stage === "TEIL2" && (
              <button type="button" className="a2-next-btn" onClick={nextPrompt}>
                Prüferfrage &rarr;
              </button>
            )}
          </div>

          {/* TEIL 3 */}
          <div className={`a2-task ${stage === "TEIL3" ? "active" : ""}`}>
            <div className="a2-task-head">
              <span className="a2-task-tag">Teil 3</span>
              {stage === "TEIL3" ? <span className="a2-task-live">AKTIV</span> : <span className="a2-task-points">≈ 5 Min.</span>}
            </div>
            <h3 className="a2-task-title">Gemeinsam planen: {content.t3.title}</h3>
            <p className="a2-task-text">{content.t3.intro}</p>
            <div className="a2-keywords">
              {content.t3.items.map((w) => (
                <div key={w} className="a2-keyword">
                  {w}
                </div>
              ))}
            </div>
            {examStarted && stage === "TEIL3" && (
              <button type="button" className="a2-next-btn" onClick={nextPrompt}>
                Partner schlägt vor &rarr;
              </button>
            )}
          </div>
        </section>

        {/* RIGHT: CONVERSATION */}
        <section className="a2-panel a2-convo">
          <div className="a2-convo-head">
            <h2 className="a2-panel-title">Live Conversation</h2>
            <span className="a2-rec">REC</span>
          </div>

          <div className="a2-convo-body">
            {messages.length === 0 ? (
              <div className="a2-empty">Start exam to begin...</div>
            ) : (
              messages.map((m) => {
                if (m.sender === "system") {
                  return (
                    <div key={m.id} className="a2-system-msg">
                      {m.text}
                    </div>
                  );
                }
                const who = m.sender === "user" ? "YOU" : m.sender === "examiner" ? "EXAMINER (Rachel)" : "PARTNER (Josh)";
                return (
                  <div key={m.id} className={`a2-msg ${m.sender === "user" ? "user" : ""}`}>
                    <span className="a2-msg-meta">
                      {who} &bull; {m.time}
                    </span>
                    <div className={`a2-bubble ${m.sender}`}>{m.text}</div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>
        </section>
      </main>

      {/* RESULT MODAL */}
      {showResult && (
        <div className="a2-backdrop">
          <div className="a2-modal">
            <h2 className="a2-modal-title">A2 Practice Exam Result</h2>
            <p className="a2-modal-sub">Sprechen &bull; Practice mode</p>

            <div className="a2-score-list">
              <div className="a2-score-row">
                <span>Teil 1 · Fragen stellen</span>
                <strong>≈ 3 Min.</strong>
              </div>
              <div className="a2-score-row">
                <span>Teil 2 · Über sich sprechen</span>
                <strong>≈ 3 Min.</strong>
              </div>
              <div className="a2-score-row">
                <span>Teil 3 · Gemeinsam planen</span>
                <strong>≈ 5 Min.</strong>
              </div>
              <div className="a2-score-row">
                <span>Sprechen gesamt</span>
                <strong>max. 25 / 100</strong>
              </div>
            </div>

            <p className="a2-modal-note">
              Practice mode: no official score is given here. In the real exam two examiners score the speaking part
              separately and the scores are averaged. The speaking part counts as 25 of 100 points, and 60 points are
              needed to pass (at least 45 in the written part and 15 in speaking). The cards here are practice cards,
              not real exam cards.
            </p>

            <div className="a2-modal-actions">
              <button type="button" className="a2-btn next" onClick={() => setShowResult(false)}>
                Schließen
              </button>
              <Link href="/exam/Mode/Goethe/Stages" className="a2-btn start" style={{ textDecoration: "none", display: "inline-block" }}>
                Back to levels
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}