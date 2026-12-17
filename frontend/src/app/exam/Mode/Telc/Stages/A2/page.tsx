"use client";

/**
 * TELC EXAM: telc Deutsch A2, speaking exam (Mündliche Prüfung)
 *
 * Official structure (telc Deutsch A2 model test):
 *  - about 15 minutes, usually 2 candidates, 2 examiners
 *    (Interlokutor leads the exam, Assessor listens and scores)
 *  - no preparation time listed for the candidates
 *  - Teil 1 (about 3 min, 3 points): Sich vorstellen with keywords, then 2 follow-up questions
 *  - Teil 2 (about 4 min, 6 points): Ein Alltagsgespräch führen. Question cards on a topic,
 *    3 questions asked and 3 questions answered
 *  - Teil 3 (about 4 min, 6 points): Etwas aushandeln. Mind map, agree on 2 activities
 *  - after the candidates leave, the examiners decide (about 4 min)
 *  - Speaking = 15 of 60 points
 *
 * LAYOUT: before the exam the preparation area and the part overview are separate.
 * When the exam starts all parts use ONE card that flips to the next part.
 *
 * STATUS: UI only. Examiner and partner lines are scripted placeholders.
 * The wave moves only when the microphone hears your voice. Nothing is recorded.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./TelcA2.css";

type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };

type T2Card = { word: string; question: string; answer: string };
type Theme = { title: string; cards: T2Card[] };
type Node = { icon: string; word: string; idea: string; reaction: string };
type MindMap = { title: string; nodes: Node[] };
type Content = { theme: Theme; map: MindMap };

const TOTAL_SECONDS = 900; // about 15 minutes

const PARTS = [
  { label: "Teil 1", sub: "Sich vorstellen", seconds: 180, minutes: "ca. 3 Min.", points: 3 },
  { label: "Teil 2", sub: "Alltagsgespräch", seconds: 240, minutes: "ca. 4 Min.", points: 6 },
  { label: "Teil 3", sub: "Etwas aushandeln", seconds: 240, minutes: "ca. 4 Min.", points: 6 },
  { label: "Ergebnis", sub: "Beschlussfassung", seconds: 0, minutes: "ca. 4 Min.", points: 0 },
];

/* ---------- practice content (add more any time) ---------- */

const KEYWORDS = [
  { word: "Name", hint: "Ich heiße …" },
  { word: "Alter", hint: "Ich bin … Jahre alt." },
  { word: "Land", hint: "Ich komme aus …" },
  { word: "Wohnort", hint: "Ich wohne in …" },
  { word: "Sprachen", hint: "Ich spreche …" },
  { word: "Beruf", hint: "Ich arbeite als …" },
  { word: "Hobby", hint: "In meiner Freizeit …" },
];

const FOLLOW_UPS = [
  "Guten Tag! Bitte stellen Sie sich vor.",
  "Danke. Was machen Sie in Ihrer Freizeit?",
  "Und warum lernen Sie Deutsch?",
];

const THEMES: Theme[] = [
  {
    title: "Tagesablauf",
    cards: [
      { word: "Aufstehen?", question: "Wann stehen Sie morgens auf?", answer: "Ich stehe um sechs Uhr auf." },
      { word: "Frühstück?", question: "Was essen Sie zum Frühstück?", answer: "Ich esse Brot und trinke Tee." },
      { word: "Arbeit?", question: "Wann beginnt Ihre Arbeit?", answer: "Sie beginnt um acht Uhr." },
      { word: "Mittagessen?", question: "Wo essen Sie zu Mittag?", answer: "Ich esse in der Kantine." },
      { word: "Abend?", question: "Was machen Sie am Abend?", answer: "Ich koche und sehe fern." },
      { word: "Schlafen?", question: "Wann gehen Sie ins Bett?", answer: "Ich gehe um zehn Uhr ins Bett." },
    ],
  },
  {
    title: "Einkaufen",
    cards: [
      { word: "Wo?", question: "Wo kaufen Sie gern ein?", answer: "Ich kaufe im Supermarkt ein." },
      { word: "Wann?", question: "Wann gehen Sie einkaufen?", answer: "Ich gehe am Samstag einkaufen." },
      { word: "Lebensmittel?", question: "Was kaufen Sie immer?", answer: "Ich kaufe Reis, Obst und Gemüse." },
      { word: "Kleidung?", question: "Kaufen Sie gern Kleidung?", answer: "Ja, aber nicht so oft." },
      { word: "Online?", question: "Kaufen Sie im Internet ein?", answer: "Ja, manchmal Bücher." },
      { word: "Geld?", question: "Zahlen Sie bar oder mit Karte?", answer: "Ich zahle meistens mit Karte." },
    ],
  },
  {
    title: "Reisen",
    cards: [
      { word: "Ziel?", question: "Wohin reisen Sie gern?", answer: "Ich reise gern nach Goa." },
      { word: "Mit wem?", question: "Mit wem reisen Sie?", answer: "Ich reise mit meiner Familie." },
      { word: "Verkehr?", question: "Fahren Sie mit dem Zug oder dem Bus?", answer: "Ich fahre lieber mit dem Zug." },
      { word: "Dauer?", question: "Wie lange bleiben Sie im Urlaub?", answer: "Ich bleibe eine Woche." },
      { word: "Hotel?", question: "Wo schlafen Sie im Urlaub?", answer: "Ich schlafe im Hotel." },
      { word: "Wetter?", question: "Welches Wetter mögen Sie im Urlaub?", answer: "Ich mag Sonne und Meer." },
    ],
  },
];

const MAPS: MindMap[] = [
  {
    title: "Gemeinsam ein Wochenende planen",
    nodes: [
      { icon: "🎬", word: "Kino", idea: "Wir können ins Kino gehen. Was meinen Sie?", reaction: "Gute Idee! Welcher Film?" },
      { icon: "🧺", word: "Picknick", idea: "Wie wäre es mit einem Picknick im Park?", reaction: "Ja, gern. Ich bringe Obst mit." },
      { icon: "🏊", word: "Schwimmen", idea: "Sollen wir schwimmen gehen?", reaction: "Hm, ich schwimme nicht so gern. Vielleicht lieber etwas anderes?" },
      { icon: "🏛️", word: "Museum", idea: "Wir könnten ein Museum besuchen.", reaction: "Ja, das finde ich interessant." },
      { icon: "🍳", word: "Kochen", idea: "Wollen wir zusammen kochen?", reaction: "Super, das machen wir bei mir." },
      { icon: "❓", word: "Eigene Idee", idea: "Ich habe eine andere Idee: Wir machen einen Ausflug.", reaction: "Das klingt gut. Wann treffen wir uns?" },
    ],
  },
  {
    title: "Gemeinsam eine Geburtstagsfeier planen",
    nodes: [
      { icon: "🎂", word: "Kuchen", idea: "Ich backe einen Kuchen. Was meinen Sie?", reaction: "Sehr gut! Ich kaufe die Getränke." },
      { icon: "🎵", word: "Musik", idea: "Wir brauchen Musik. Sollen wir eine Playlist machen?", reaction: "Ja, ich mache sie heute Abend." },
      { icon: "🏠", word: "Wo?", idea: "Wir können bei mir zu Hause feiern.", reaction: "Hm, bei mir ist mehr Platz. Geht das?" },
      { icon: "💌", word: "Einladung", idea: "Wir schreiben die Einladungen zusammen.", reaction: "Gute Idee. Ich schreibe sie per WhatsApp." },
      { icon: "🎁", word: "Geschenk", idea: "Wir kaufen ein Geschenk zusammen.", reaction: "Ja, gern. Was kostet es ungefähr?" },
      { icon: "❓", word: "Eigene Idee", idea: "Ich habe eine andere Idee: Wir spielen Spiele.", reaction: "Prima, das macht Spaß." },
    ],
  },
  {
    title: "Gemeinsam einen Ausflug planen",
    nodes: [
      { icon: "🏖️", word: "Strand", idea: "Wir können zum Strand fahren.", reaction: "Ja, gern. Wann fahren wir?" },
      { icon: "🚆", word: "Zug", idea: "Sollen wir mit dem Zug fahren?", reaction: "Hm, der Bus ist billiger. Was meinen Sie?" },
      { icon: "🥪", word: "Essen", idea: "Wir nehmen Essen von zu Hause mit.", reaction: "Gute Idee, das spart Geld." },
      { icon: "📸", word: "Fotos", idea: "Wir machen viele Fotos.", reaction: "Ja, ich nehme meine Kamera mit." },
      { icon: "🕗", word: "Uhrzeit", idea: "Treffen wir uns um acht Uhr?", reaction: "Das ist mir zu früh. Geht es um neun?" },
      { icon: "❓", word: "Eigene Idee", idea: "Ich habe eine andere Idee: Wir wandern.", reaction: "Super, ich liebe Wandern." },
    ],
  },
];

const PHRASES = [
  "Wie bitte?",
  "Können Sie das wiederholen?",
  "Was meinen Sie?",
  "Das ist eine gute Idee.",
  "Ich finde … besser.",
  "Einverstanden!",
];

const CHECKLIST = [
  "Ausweis und Prüfungsunterlagen bereit",
  "Mikrofon getestet",
  "Mich vorstellen geübt",
  "Fragen stellen geübt (Wann? Wo? Was? Wie?)",
];

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function makeContent(): Content {
  return { theme: pickOne(THEMES), map: pickOne(MAPS) };
}

const DEFAULT_CONTENT: Content = { theme: THEMES[0]!, map: MAPS[0]! };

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

export default function TelcA2ExamPage() {
  const [examStarted, setExamStarted] = useState(false);
  const [partIdx, setPartIdx] = useState(0); // 0 = Teil 1, 1 = Teil 2, 2 = Teil 3, 3 = Ergebnis
  const [faces, setFaces] = useState<[number, number]>([0, -1]); // which part each side of the flip card shows
  const [rotation, setRotation] = useState(0);
  const [timer, setTimer] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [round, setRound] = useState(0); // Teil 2: question 1 to 3, Teil 3: activity 1 to 2
  const [drawn, setDrawn] = useState<number | null>(null);
  const [used, setUsed] = useState<number[]>([]); // cards already used in Teil 2 / Teil 3
  const [step, setStep] = useState(0);
  const [checks, setChecks] = useState<boolean[]>(CHECKLIST.map(() => false));
  const [notes, setNotes] = useState("");

  const mic = useMic();
  const { stop: stopMic } = mic;

  const partRef = useRef(0);
  const rotRef = useRef(0);
  const contentRef = useRef<Content>(DEFAULT_CONTENT);
  const messageIdRef = useRef(0);
  const speakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const goNextRef = useRef<() => void>(() => {});
  const waveRef = useRef<HTMLDivElement | null>(null);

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

  const examinerLine = useCallback((n: number, c: Content): string => {
    if (n === 0) return "Teil eins: Bitte stellen Sie sich vor. Ich stelle Ihnen danach zwei Fragen.";
    if (n === 1)
      return `Teil zwei: Thema „${c.theme.title}“. Sie bekommen Fragekarten. Stellen Sie Ihrem Partner drei Fragen und antworten Sie auf drei Fragen.`;
    if (n === 2)
      return `Teil drei: „${c.map.title}“. Sprechen Sie mit Ihrem Partner und einigen Sie sich auf zwei Aktivitäten.`;
    return "Vielen Dank, die Prüfung ist beendet. Die Prüfenden besprechen jetzt das Ergebnis.";
  }, []);

  // go to a part; flip = true turns the card over to show it
  const beginPart = useCallback(
    (next: number, flip: boolean) => {
      partRef.current = next;
      setPartIdx(next);
      setRound(0);
      setDrawn(null);
      setUsed([]);
      setStep(0);
      stopMic();
      if (flip) {
        const hidden = (rotRef.current / 180) % 2 === 0 ? 1 : 0;
        setFaces((f) => {
          const n: [number, number] = [f[0], f[1]];
          n[hidden] = next;
          return n;
        });
        rotRef.current += 180;
        setRotation(rotRef.current);
      }
      addMessage("system", `--- ${PARTS[next]!.label.toUpperCase()} ---`);
      addMessage("examiner", examinerLine(next, contentRef.current));
      flashSpeaker("examiner");
    },
    [addMessage, examinerLine, flashSpeaker, stopMic]
  );

  const goNext = useCallback(() => {
    if (partRef.current < PARTS.length - 1) beginPart(partRef.current + 1, true);
  }, [beginPart]);

  goNextRef.current = goNext;

  // countdown for the current part; when time is up the card flips by itself
  useEffect(() => {
    if (!examStarted) return;
    const total = PARTS[partIdx]!.seconds;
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
  }, [examStarted, partIdx]);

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
    stopMic();
    rotRef.current = 0;
    setRotation(0);
    setFaces([0, -1]);
    setExamStarted(true);
    beginPart(0, false);
  }

  function endExam() {
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    stopMic();
    partRef.current = 0;
    rotRef.current = 0;
    setRotation(0);
    setFaces([0, -1]);
    setPartIdx(0);
    setExamStarted(false);
    setActiveSpeaker(null);
    setMessages([]);
    setRound(0);
    setDrawn(null);
    setUsed([]);
    setStep(0);
    setTimer(0);
  }

  // Teil 1: the Interlokutorin asks the follow-up questions
  function askExaminer() {
    addMessage("examiner", FOLLOW_UPS[step % FOLLOW_UPS.length]!);
    flashSpeaker("examiner");
    setStep((n) => n + 1);
  }

  // Teil 2 and Teil 3: pick a card
  function drawCard(i: number) {
    if (!examStarted || drawn !== null || used.includes(i)) return;
    if (partIdx === 1) {
      const card = content.theme.cards[i]!;
      addMessage("system", `Ihre Karte: ${card.word} Beispiel: „${card.question}“`);
    } else if (partIdx === 2) {
      const node = content.map.nodes[i]!;
      addMessage("system", `Ihre Idee: ${node.icon} ${node.word} Beispiel: „${node.idea}“`);
    } else {
      return;
    }
    setDrawn(i);
    setUsed((u) => [...u, i]);
    setStep(1);
  }

  // Teil 2 and Teil 3: partner answers / reacts, then the next question or idea
  function nextStep() {
    if (drawn === null) return;
    if (partIdx === 1) {
      const cards = content.theme.cards;
      if (step === 1) {
        addMessage("partner", cards[drawn]!.answer);
        flashSpeaker("partner");
        setStep(2);
        return;
      }
      if (step === 2) {
        // the partner now asks you a question from a card that is still free
        const free = cards.map((_, k) => k).filter((k) => !used.includes(k));
        const k = free[0] ?? 0;
        addMessage("partner", cards[k]!.question);
        flashSpeaker("partner");
        setUsed((u) => [...u, k]);
        setStep(3);
        return;
      }
      if (round < 2) {
        setRound(round + 1);
        setDrawn(null);
        setStep(0);
        addMessage("system", `--- Frage ${round + 2} von 3 ---`);
      } else {
        goNext();
      }
    } else if (partIdx === 2) {
      const nodes = content.map.nodes;
      if (step === 1) {
        addMessage("partner", nodes[drawn]!.reaction);
        flashSpeaker("partner");
        setStep(2);
        return;
      }
      if (step === 2) {
        addMessage("system", `Einigung ${round + 1} von 2: ${nodes[drawn]!.icon} ${nodes[drawn]!.word}`);
        setStep(3);
        return;
      }
      if (round < 1) {
        setRound(1);
        setDrawn(null);
        setStep(0);
        addMessage("system", "--- Zweite Aktivität ---");
      } else {
        goNext();
      }
    }
  }

  const micAllowed = examStarted && partIdx < 3;
  const isLive = examStarted && partIdx < 3;
  const stepperIdx = !examStarted ? 0 : partIdx + 1;

  let statusText = "Bereit zum Start";
  if (examStarted) {
    if (partIdx === 3) statusText = "Prüfung beendet";
    else if (mic.error === "denied") statusText = "Mikrofon blockiert: Schloss-Symbol anklicken und erlauben";
    else if (mic.error === "unavailable") statusText = "Kein Mikrofon gefunden";
    else if (mic.speaking) statusText = "Sie sprechen... 🎤";
    else if (mic.active) statusText = "Mikrofon an. Bitte sprechen Sie.";
    else statusText = "Bereit. Drücken Sie „Sprechen“.";
  }

  const timerText =
    examStarted && partIdx < 3 ? formatClock(timer) : examStarted ? formatClock(0) : formatClock(TOTAL_SECONDS);
  const timerLow = examStarted && partIdx < 3 && timer > 0 && timer < 30;

  const personClass = (who: Speaker) => {
    const speaking = who === "user" ? mic.speaking : activeSpeaker === who;
    return `t2-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return mic.speaking ? "Spricht..." : mic.active ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Leitet die Prüfung";
  };

  const wave = (
    <div ref={waveRef} className={`t2-wave ${mic.active ? "live" : ""}`} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div key={i} className="t2-wave-bar" />
      ))}
    </div>
  );

  // ----- one side of the flip card -----
  function renderFace(n: number) {
    if (n === 0) {
      return (
        <div className="t2-face-body">
          <div className="t2-face-head">
            <span className="t2-task-tag">Teil 1</span>
            <span className="t2-task-points">{PARTS[0]!.minutes} · max. 3 Punkte</span>
          </div>
          <h3 className="t2-face-title">Sich vorstellen</h3>
          <p className="t2-face-text">
            Stellen Sie sich mit den Stichwörtern vor. Danach stellt die Interlokutorin zwei kurze Zusatzfragen.
          </p>

          <div className="t2-keywords">
            {KEYWORDS.map((k) => (
              <div key={k.word} className="t2-keyword">
                {k.word}
                <small>{k.hint}</small>
              </div>
            ))}
          </div>

          {examStarted && partIdx === 0 && (
            <button type="button" className="t2-next-btn" onClick={askExaminer}>
              Interlokutorin fragt &rarr;
            </button>
          )}
        </div>
      );
    }

    if (n === 1) {
      const active = examStarted && partIdx === 1;
      const r = active ? round : 0;
      const stepLabels = [
        "Wählen Sie eine Karte",
        "Partner antwortet →",
        "Partner fragt →",
        r < 2 ? "Nächste Frage →" : "Teil abschließen →",
      ];
      return (
        <div className="t2-face-body">
          <div className="t2-face-head">
            <span className="t2-task-tag">Teil 2</span>
            <span className="t2-task-points">{PARTS[1]!.minutes} · max. 6 Punkte</span>
          </div>
          <h3 className="t2-face-title">Ein Alltagsgespräch führen</h3>
          <p className="t2-face-text">
            Ziehen Sie eine Fragekarte und stellen Sie Ihrem Partner eine Frage. Danach fragt er Sie. Insgesamt drei
            Fragen und drei Antworten.
          </p>

          <div className="t2-round">
            Thema: {content.theme.title} · Frage {r + 1} von 3
          </div>

          <div className="t2-wordcards six">
            {content.theme.cards.map((card, i) => {
              const chosen = active && drawn === i;
              const gone = active && used.includes(i) && !chosen;
              return (
                <button
                  key={card.word}
                  type="button"
                  className={`t2-wordcard ${chosen ? "up" : gone ? "used" : ""}`}
                  disabled={!active || drawn !== null || gone}
                  onClick={() => drawCard(i)}
                >
                  {card.word}
                  <span className="t2-draw-tag">{chosen ? "Ihre Karte" : gone ? "Benutzt" : "Karte"}</span>
                </button>
              );
            })}
          </div>

          {active && (
            <button type="button" className="t2-next-btn" disabled={drawn === null} onClick={nextStep}>
              {stepLabels[Math.min(step, 3)]}
            </button>
          )}
        </div>
      );
    }

    if (n === 2) {
      const active = examStarted && partIdx === 2;
      const r = active ? round : 0;
      const stepLabels = [
        "Wählen Sie eine Idee",
        "Partner reagiert →",
        "Einigen →",
        r < 1 ? "Zweite Aktivität →" : "Teil abschließen →",
      ];
      return (
        <div className="t2-face-body">
          <div className="t2-face-head">
            <span className="t2-task-tag">Teil 3</span>
            <span className="t2-task-points">{PARTS[2]!.minutes} · max. 6 Punkte</span>
          </div>
          <h3 className="t2-face-title">Etwas aushandeln</h3>
          <p className="t2-face-text">
            Schlagen Sie Aktivitäten aus der Mindmap vor, reagieren Sie auf Ihren Partner und einigen Sie sich auf zwei
            Aktivitäten. Die Karte mit „?“ ist für Ihre eigene Idee.
          </p>

          <div className="t2-round">Aktivität {r + 1} von 2</div>

          <div className="t2-mindmap">
            <div className="t2-mindmap-center">{content.map.title}</div>
            <div className="t2-wordcards six">
              {content.map.nodes.map((node, i) => {
                const chosen = active && drawn === i;
                const gone = active && used.includes(i) && !chosen;
                return (
                  <button
                    key={node.word}
                    type="button"
                    className={`t2-wordcard ${chosen ? "up" : gone ? "used" : ""}`}
                    disabled={!active || drawn !== null || gone}
                    onClick={() => drawCard(i)}
                  >
                    <span className="t2-node-icon">{node.icon}</span>
                    {node.word}
                    <span className="t2-draw-tag">{chosen ? "Ihre Idee" : gone ? "Benutzt" : "Idee"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {active && (
            <button type="button" className="t2-next-btn" disabled={drawn === null} onClick={nextStep}>
              {stepLabels[Math.min(step, 3)]}
            </button>
          )}
        </div>
      );
    }

    // n === 3: result
    return (
      <div className="t2-face-body">
        <div className="t2-face-head">
          <span className="t2-task-tag">Ergebnis</span>
          <span className="t2-task-points">Beschlussfassung ca. 4 Min.</span>
        </div>
        <h3 className="t2-face-title">Mündliche Prüfung beendet</h3>
        <p className="t2-face-text">
          Jetzt verlassen die Kandidaten den Raum. Die Interlokutorin und der Assessor vergleichen ihre Bewertungen.
        </p>

        <div className="t2-score-list">
          <div className="t2-score-row">
            <span>Teil 1 · Sich vorstellen</span>
            <strong>max. 3 Punkte</strong>
          </div>
          <div className="t2-score-row">
            <span>Teil 2 · Alltagsgespräch</span>
            <strong>max. 6 Punkte</strong>
          </div>
          <div className="t2-score-row">
            <span>Teil 3 · Etwas aushandeln</span>
            <strong>max. 6 Punkte</strong>
          </div>
          <div className="t2-score-row total">
            <span>Mündliche Prüfung gesamt</span>
            <strong>15 von 60 Punkten</strong>
          </div>
        </div>

        <p className="t2-modal-note">
          Practice mode: no official score is given here. In the real exam each task is scored with full points, half
          points or 0, depending on whether the task is fulfilled and understandable. The written part (Hören, Lesen,
          Schreiben) gives the other 45 points. The cards here are practice cards, not real exam cards.
        </p>

        <div className="t2-modal-actions">
          <button type="button" className="t2-btn next" onClick={endExam}>
            Try again
          </button>
          <Link href="/exam/Mode/Telc/Stages" className="t2-btn start t2-link">
            Back to levels
          </Link>
        </div>
      </div>
    );
  }

  const visibleFace = (rotation / 180) % 2 === 0 ? 0 : 1;

  return (
    <div className="t2-shell">
      {/* HEADER */}
      <header className="t2-header">
        <div className="t2-brand">
          <div className="t2-brand-mark">A2</div>
          <div>
            <h1 className="t2-brand-title">German Practice Exam</h1>
            <p className="t2-brand-sub">telc Deutsch A2 · Mündliche Prüfung</p>
          </div>
        </div>

        <div className="t2-header-right">
          <span className="t2-level-chip">telc · CEFR A2</span>
          <span className="t2-live-chip">
            <span className={`t2-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`t2-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="t2-stepper" aria-label="Exam progress">
        <div className="t2-stepper-inner">
          {[{ label: "Prep", sub: "Vorbereitung" }, ...PARTS.map((p) => ({ label: p.label, sub: p.sub }))].map(
            (s, i, all) => {
              const state = i === stepperIdx ? "active" : examStarted && i < stepperIdx ? "done" : "";
              return (
                <div key={s.label} className={`t2-step ${state}`}>
                  <div className="t2-step-num">{state === "done" ? "✓" : i + 1}</div>
                  <div className="t2-step-label">
                    <span>{s.label}</span>
                    <span className="t2-step-sub">{s.sub}</span>
                  </div>
                  {i < all.length - 1 && <span className="t2-step-sep">/</span>}
                </div>
              );
            }
          )}
        </div>
      </nav>

      {/* ============ BEFORE THE EXAM: preparation area and part options are separate ============ */}
      {!examStarted && (
        <main className="t2-prep-grid">
          {/* LEFT: preparation area */}
          <section className="t2-panel t2-panel-pad">
            <div className="t2-panel-head">
              <h2 className="t2-panel-title">Vorbereitungsbereich</h2>
              <span className="t2-task-tag">Prep</span>
            </div>

            <div className="t2-notice">
              <strong>Wichtig:</strong> Bei telc Deutsch A2 ist vor dem Sprechen keine Vorbereitungszeit genannt. Sie
              gehen direkt in die Prüfung. Dieser Bereich ist zum freien Üben, ohne Zeitlimit.
            </div>

            <h3 className="t2-sub-title">Checkliste</h3>
            <div className="t2-checklist">
              {CHECKLIST.map((item, i) => (
                <label key={item} className={`t2-check ${checks[i] ? "done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checks[i]}
                    onChange={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <h3 className="t2-sub-title">Mikrofon testen</h3>
            <div className="t2-mictest">
              {wave}
              <button
                type="button"
                className={`t2-btn mic ${mic.active ? "on" : ""}`}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Mikrofon testen"}
              </button>
              <p className="t2-mic-hint">
                {mic.error === "denied"
                  ? "Mikrofon blockiert: Schloss-Symbol anklicken und erlauben."
                  : mic.error === "unavailable"
                    ? "Kein Mikrofon gefunden."
                    : mic.speaking
                      ? "Ich höre Sie."
                      : mic.active
                        ? "Sprechen Sie: die Wellen bewegen sich nur bei Ihrer Stimme."
                        : "Drücken Sie die Taste und sprechen Sie."}
              </p>
            </div>

            <h3 className="t2-sub-title">Nützliche Sätze</h3>
            <div className="t2-phrases">
              {PHRASES.map((p) => (
                <span key={p} className="t2-phrase">
                  {p}
                </span>
              ))}
            </div>

            <h3 className="t2-sub-title">Notizen (nur zum Üben)</h3>
            <textarea
              className="t2-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Schreiben Sie hier Ihre Ideen und Sätze..."
              rows={4}
            />
          </section>

          {/* RIGHT: part options */}
          <section className="t2-panel t2-panel-pad">
            <div className="t2-panel-head">
              <h2 className="t2-panel-title">Prüfungsteile</h2>
              <span className="t2-task-tag">telc A2</span>
            </div>

            <div className="t2-stats">
              <div className="t2-stat">
                <strong>ca. 15</strong>
                <span>Minuten</span>
              </div>
              <div className="t2-stat">
                <strong>2</strong>
                <span>Prüfende</span>
              </div>
              <div className="t2-stat">
                <strong>2</strong>
                <span>Teilnehmende</span>
              </div>
              <div className="t2-stat">
                <strong>15</strong>
                <span>Punkte</span>
              </div>
            </div>

            <div className="t2-parts">
              {PARTS.slice(0, 3).map((p, i) => (
                <div key={p.label} className="t2-part-card">
                  <div className="t2-part-top">
                    <span className="t2-task-tag">{p.label}</span>
                    <span className="t2-task-points">
                      {p.minutes} · max. {p.points} Punkte
                    </span>
                  </div>
                  <h3 className="t2-part-title">
                    {i === 0 && "Sich vorstellen"}
                    {i === 1 && "Ein Alltagsgespräch führen"}
                    {i === 2 && "Etwas aushandeln"}
                  </h3>
                  <p className="t2-part-text">
                    {i === 0 && "Sie stellen sich mit Stichwörtern vor und beantworten zwei kurze Zusatzfragen."}
                    {i === 1 && "Mit Fragekarten zu einem Thema stellen Sie drei Fragen und beantworten drei Fragen."}
                    {i === 2 && "Mit einer Mindmap einigen Sie sich mit Ihrem Partner auf zwei gemeinsame Aktivitäten."}
                  </p>
                </div>
              ))}
              <div className="t2-part-card muted">
                <div className="t2-part-top">
                  <span className="t2-task-tag">Danach</span>
                  <span className="t2-task-points">ca. 4 Min.</span>
                </div>
                <h3 className="t2-part-title">Beschlussfassung</h3>
                <p className="t2-part-text">Die Prüfenden besprechen die Bewertung ohne die Teilnehmenden.</p>
              </div>
            </div>

            <button type="button" className="t2-btn start full big" onClick={startExam}>
              Prüfung starten
            </button>
          </section>
        </main>
      )}

      {/* ============ AFTER START: every part is on ONE card that flips ============ */}
      {examStarted && (
        <main className="t2-main">
          {/* LEFT: ROOM */}
          <section className="t2-panel t2-panel-pad">
            <div className="t2-panel-head">
              <h2 className="t2-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            </div>
            <span className="t2-status-text">{statusText}</span>

            <div className="t2-people">
              <div className={personClass("user")}>
                <div className="t2-avatar">A</div>
                <p className="t2-person-name">Sie (Kandidat A)</p>
                <p className="t2-person-state">{personState("user")}</p>
              </div>
              <div className={personClass("partner")}>
                <div className="t2-avatar">B</div>
                <p className="t2-person-name">Josh (Kandidat B)</p>
                <p className="t2-person-state">{personState("partner")}</p>
              </div>
              <div className={personClass("examiner")}>
                <div className="t2-avatar">I</div>
                <p className="t2-person-name">Frau Becker</p>
                <p className="t2-person-state">{personState("examiner")}</p>
                <p className="t2-person-role">Interlokutorin</p>
              </div>
              <div className="t2-person examiner">
                <div className="t2-avatar">As</div>
                <p className="t2-person-name">Herr Weber</p>
                <p className="t2-person-state">Hört zu und bewertet</p>
                <p className="t2-person-role">Assessor</p>
              </div>
            </div>

            {wave}

            <div className="t2-controls">
              <button
                type="button"
                className={`t2-btn mic ${mic.active ? "on" : ""}`}
                disabled={!micAllowed}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Sprechen"}
              </button>
              <button type="button" className="t2-btn next" disabled={partIdx === 3} onClick={goNext}>
                {partIdx === 2 ? "Ergebnis →" : "Nächster Teil →"}
              </button>
              <button type="button" className="t2-btn end full" onClick={endExam}>
                End exam &#10005;
              </button>
            </div>
          </section>

          {/* MIDDLE: the flip card */}
          <section className="t2-panel t2-panel-pad t2-stage">
            <div className="t2-panel-head">
              <h2 className="t2-panel-title accent">Exam Topics</h2>
              <span className="t2-task-tag">{PARTS[partIdx]!.label}</span>
            </div>

            <div className="t2-flip">
              <div className="t2-flip-inner" style={{ transform: `rotateY(${rotation}deg)` }}>
                <div className={`t2-face front ${visibleFace === 0 ? "" : "hidden"}`}>
                  {faces[0] >= 0 && renderFace(faces[0])}
                </div>
                <div className={`t2-face back ${visibleFace === 1 ? "" : "hidden"}`}>
                  {faces[1] >= 0 && renderFace(faces[1])}
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: CONVERSATION */}
          <section className="t2-panel t2-convo">
            <div className="t2-convo-head">
              <h2 className="t2-panel-title">Live Conversation</h2>
              <span className="t2-rec">REC</span>
            </div>

            <div className="t2-convo-body">
              {messages.length === 0 ? (
                <div className="t2-empty">Start exam to begin...</div>
              ) : (
                messages.map((m) => {
                  if (m.sender === "system") {
                    return (
                      <div key={m.id} className="t2-system-msg">
                        {m.text}
                      </div>
                    );
                  }
                  const who =
                    m.sender === "user" ? "YOU" : m.sender === "examiner" ? "INTERLOKUTORIN" : "PARTNER (Josh)";
                  return (
                    <div key={m.id} className={`t2-msg ${m.sender === "user" ? "user" : ""}`}>
                      <span className="t2-msg-meta">
                        {who} &bull; {m.time}
                      </span>
                      <div className={`t2-bubble ${m.sender}`}>{m.text}</div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
          </section>
        </main>
      )}
    </div>
  );
}