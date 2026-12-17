"use client";

/**
 * TELC EXAM: telc Deutsch B1, speaking exam (Mündliche Prüfung)
 *
 * Official structure (telc Deutsch B1 model test):
 *  - about 15 minutes, usually 2 candidates (pair exam), 2 examiners
 *    (Interlokutor leads the exam, Assessor listens and scores)
 *  - 20 minutes of PREPARATION TIME with a task sheet for every part
 *  - Teil 1 Kontaktaufnahme (about 3 min, 15 points): get to know each other
 *  - Teil 2 Gespräch über ein Thema (about 6 min, 30 points): exchange information
 *    on a topic and give your opinion
 *  - Teil 3 Gemeinsam etwas planen (about 6 min, 30 points): plan something together
 *    and agree on a solution
 *  - speaking = 75 of 300 points, you need at least 45 of 75 (60 %)
 *
 * LAYOUT: before the exam the preparation area and the part overview are separate.
 * When the exam starts all parts use ONE card that flips to the next part.
 *
 * STATUS: UI only. Examiner and partner lines are scripted placeholders.
 * The wave moves only when the microphone hears your voice. Nothing is recorded.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./TelcB1.css";

type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };

type Topic = { title: string; textA: string; reactA: string; textB: string; question: string };
type PlanPoint = { icon: string; word: string; idea: string; reaction: string };
type Plan = { title: string; intro: string; points: PlanPoint[] };
type Content = { topic: Topic; plan: Plan };

const EXAM_SECONDS = 900; // about 15 minutes
const PREP_SECONDS = 1200; // 20 minutes preparation time

const PARTS = [
  { label: "Teil 1", sub: "Kontaktaufnahme", seconds: 180, minutes: "ca. 3 Min.", points: 15 },
  { label: "Teil 2", sub: "Gespräch über ein Thema", seconds: 360, minutes: "ca. 6 Min.", points: 30 },
  { label: "Teil 3", sub: "Gemeinsam planen", seconds: 360, minutes: "ca. 6 Min.", points: 30 },
  { label: "Ergebnis", sub: "Beschlussfassung", seconds: 0, minutes: "", points: 0 },
];

/* ---------- practice content (add more any time) ---------- */

const KEYWORDS = [
  { word: "Name", hint: "Ich heiße … / Mein Name ist …" },
  { word: "Herkunft", hint: "Ich komme aus … in Indien." },
  { word: "Wohnort", hint: "Ich wohne in … seit …" },
  { word: "Familie", hint: "Ich bin verheiratet / ledig. Ich habe …" },
  { word: "Beruf / Ausbildung", hint: "Ich arbeite als … / Ich studiere …" },
  { word: "Hobbys", hint: "In meiner Freizeit … ich gern …" },
  { word: "Deutsch lernen", hint: "Ich lerne Deutsch, weil …" },
];

const GETTING_TO_KNOW = [
  "Guten Tag! Sollen wir uns duzen oder siezen?",
  "Woher kommen Sie, und wo wohnen Sie jetzt?",
  "Was machen Sie beruflich? Gefällt Ihnen Ihre Arbeit?",
  "Was machen Sie gern in Ihrer Freizeit?",
  "Warum lernen Sie Deutsch, und was möchten Sie damit machen?",
];

const TOPICS: Topic[] = [
  {
    title: "Soziale Medien",
    textA:
      "Soziale Medien sind nützlich. Man bleibt mit Freunden und Familie in Kontakt, auch wenn sie weit weg wohnen, und man lernt viele neue Dinge.",
    reactA: "Da stimme ich Ihnen zu. Ich finde auch, dass man schnell Kontakt halten kann.",
    textB:
      "Ich sehe soziale Medien kritisch. Viele Menschen sitzen stundenlang am Handy und treffen ihre Freunde nicht mehr persönlich.",
    question: "Wie viel Zeit verbringen Sie selbst mit sozialen Medien? Und wie ist das in Ihrer Heimat?",
  },
  {
    title: "Arbeiten im Homeoffice",
    textA:
      "Im Homeoffice spart man viel Zeit, weil man nicht zur Arbeit fahren muss. Man kann sich den Tag freier einteilen.",
    reactA: "Das stimmt, aber ich glaube, zu Hause ist es manchmal schwer, Arbeit und Freizeit zu trennen.",
    textB:
      "Ich arbeite lieber im Büro. Im Homeoffice fehlt der Kontakt zu den Kollegen, und man fühlt sich oft allein.",
    question: "Möchten Sie lieber zu Hause oder im Büro arbeiten? Warum?",
  },
  {
    title: "Leben in der Stadt oder auf dem Land",
    textA:
      "In der Stadt gibt es viele Arbeitsplätze, Geschäfte und Busse. Man hat immer etwas zu tun und trifft viele Leute.",
    reactA: "Das ist ein Vorteil. Aber in der Stadt ist es oft laut und die Wohnungen sind teuer.",
    textB:
      "Auf dem Land ist das Leben ruhiger und gesünder. Man hat mehr Platz, und die Natur ist direkt vor der Tür.",
    question: "Wo möchten Sie später wohnen, in der Stadt oder auf dem Land?",
  },
];

const PLANS: Plan[] = [
  {
    title: "Ein Ausflug mit dem Deutschkurs",
    intro: "Ihr Deutschkurs möchte am Wochenende gemeinsam einen Ausflug machen. Sprechen Sie über die Punkte und einigen Sie sich.",
    points: [
      { icon: "🗺️", word: "Wohin?", idea: "Ich schlage vor, wir fahren zum Strand. Was meinen Sie?", reaction: "Gute Idee, aber vielleicht ist ein Ausflug in die Berge schöner. Was denken Sie?" },
      { icon: "📅", word: "Wann?", idea: "Wie wäre es mit Samstag? Da haben die meisten Zeit.", reaction: "Samstag passt mir gut. Wann treffen wir uns?" },
      { icon: "🚌", word: "Wie fahren?", idea: "Wir könnten mit dem Bus fahren, das ist billiger.", reaction: "Einverstanden. Der Bus ist auch bequemer." },
      { icon: "🥪", word: "Essen?", idea: "Sollen wir ein Picknick machen und Essen mitbringen?", reaction: "Ja, gern. Ich bringe Obst und Getränke mit." },
    ],
  },
  {
    title: "Eine Abschiedsfeier für einen Kollegen",
    intro: "Ein Kollege verlässt die Firma. Sie planen eine kleine Abschiedsfeier. Besprechen Sie die Punkte und einigen Sie sich.",
    points: [
      { icon: "📍", word: "Wo?", idea: "Wir könnten in der Kantine feiern. Das ist einfach.", reaction: "Hm, ein Restaurant wäre schöner. Aber die Kantine ist billiger. Was meinen Sie?" },
      { icon: "🕓", word: "Wann?", idea: "Ich schlage Freitag um 16 Uhr vor.", reaction: "Freitag ist gut, dann arbeitet keiner mehr lange." },
      { icon: "🍰", word: "Essen und Trinken?", idea: "Jeder bringt etwas mit, zum Beispiel Kuchen oder Salat.", reaction: "Das gefällt mir. Ich backe einen Kuchen." },
      { icon: "🎁", word: "Geschenk?", idea: "Wir sammeln Geld und kaufen ein gemeinsames Geschenk.", reaction: "Gute Idee. Wie viel soll jeder bezahlen?" },
    ],
  },
  {
    title: "Ein Sommerfest im Wohnhaus",
    intro: "In Ihrem Wohnhaus soll ein Sommerfest stattfinden. Sprechen Sie über die Planung und einigen Sie sich.",
    points: [
      { icon: "🏡", word: "Ort?", idea: "Wir können im Hof feiern. Dort ist viel Platz.", reaction: "Ja, wenn das Wetter gut ist. Und wenn es regnet?" },
      { icon: "🎵", word: "Musik?", idea: "Wir brauchen leise Musik, damit niemand gestört wird.", reaction: "Einverstanden. Ich habe einen kleinen Lautsprecher." },
      { icon: "🎲", word: "Programm?", idea: "Wie wäre es mit Spielen für die Kinder?", reaction: "Super, die Kinder freuen sich bestimmt." },
      { icon: "✉️", word: "Einladung?", idea: "Wir hängen eine Einladung im Treppenhaus auf.", reaction: "Gut. Ich schreibe sie heute Abend." },
    ],
  },
];

const PHRASES = [
  "Ich möchte Ihnen von … erzählen.",
  "Meiner Meinung nach …",
  "Ich bin der Meinung, dass …",
  "Da stimme ich Ihnen zu. / Das sehe ich anders.",
  "Ich schlage vor, dass wir …",
  "Wie wäre es, wenn wir …?",
  "Einverstanden, dann machen wir das so.",
];

const CHECKLIST = [
  "Ausweis und Prüfungsunterlagen bereit",
  "Mikrofon getestet",
  "Aufgabenblätter für alle drei Teile gelesen",
  "Notizen zu Teil 2 und Teil 3 gemacht",
];

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function makeContent(): Content {
  return { topic: pickOne(TOPICS), plan: pickOne(PLANS) };
}

const DEFAULT_CONTENT: Content = { topic: TOPICS[0]!, plan: PLANS[0]! };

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

export default function TelcB1ExamPage() {
  const [examStarted, setExamStarted] = useState(false);
  const [partIdx, setPartIdx] = useState(0); // 0 = Teil 1, 1 = Teil 2, 2 = Teil 3, 3 = Ergebnis
  const [faces, setFaces] = useState<[number, number]>([0, -1]); // which part each side of the flip card shows
  const [rotation, setRotation] = useState(0);
  const [timer, setTimer] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [round, setRound] = useState(0); // Teil 3: point 1 to 4
  const [drawn, setDrawn] = useState<number | null>(null);
  const [used, setUsed] = useState<number[]>([]);
  const [step, setStep] = useState(0);

  // preparation area (20 minutes)
  const [prepStarted, setPrepStarted] = useState(false);
  const [prepRunning, setPrepRunning] = useState(false);
  const [prepLeft, setPrepLeft] = useState(PREP_SECONDS);
  const [prepTab, setPrepTab] = useState(0);
  const [checks, setChecks] = useState<boolean[]>(CHECKLIST.map(() => false));
  const [notes, setNotes] = useState<string[]>(["", "", ""]);

  const mic = useMic();
  const { stop: stopMic } = mic;

  const partRef = useRef(0);
  const rotRef = useRef(0);
  const contentRef = useRef<Content>(DEFAULT_CONTENT);
  const preparedRef = useRef(false);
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
    if (n === 0)
      return "Teil eins: Kontaktaufnahme. Sie lernen sich kennen. Bitte stellen Sie sich vor und unterhalten Sie sich mit Ihrem Partner.";
    if (n === 1)
      return `Teil zwei: Gespräch über ein Thema. Thema: „${c.topic.title}“. Stellen Sie Ihren Text vor, hören Sie Ihrem Partner zu und sprechen Sie dann über das Thema.`;
    if (n === 2)
      return `Teil drei: Gemeinsam etwas planen. „${c.plan.title}“. Besprechen Sie die Punkte und einigen Sie sich.`;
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

  // countdown for the 20 minutes preparation time
  useEffect(() => {
    if (!prepRunning) return;
    const id = setInterval(() => {
      setPrepLeft((left) => {
        if (left <= 1) {
          clearInterval(id);
          setPrepRunning(false);
          return 0;
        }
        return left - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [prepRunning]);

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

  function startPrep() {
    if (!preparedRef.current) {
      const fresh = makeContent();
      contentRef.current = fresh;
      setContent(fresh);
      preparedRef.current = true;
    }
    setPrepStarted(true);
    setPrepRunning(true);
  }

  function resetPrep() {
    setPrepRunning(false);
    setPrepLeft(PREP_SECONDS);
  }

  function startExam() {
    if (!preparedRef.current) {
      const fresh = makeContent();
      contentRef.current = fresh;
      setContent(fresh);
      preparedRef.current = true;
    }
    setPrepRunning(false);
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
    preparedRef.current = false;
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
    setPrepStarted(false);
    setPrepRunning(false);
    setPrepLeft(PREP_SECONDS);
    setPrepTab(0);
    setNotes(["", "", ""]);
    setChecks(CHECKLIST.map(() => false));
  }

  // Teil 1: the partner / Interlokutorin asks getting-to-know questions
  function askQuestion() {
    const n = step % GETTING_TO_KNOW.length;
    addMessage(n === 0 ? "examiner" : "partner", GETTING_TO_KNOW[n]!);
    flashSpeaker(n === 0 ? "examiner" : "partner");
    setStep((s) => s + 1);
  }

  // Teil 3: pick a point
  function drawPoint(i: number) {
    if (!examStarted || partIdx !== 2 || drawn !== null || used.includes(i)) return;
    const p = content.plan.points[i]!;
    addMessage("system", `Ihr Vorschlag: ${p.icon} ${p.word} Beispiel: „${p.idea}“`);
    setDrawn(i);
    setUsed((u) => [...u, i]);
    setStep(1);
  }

  // Teil 2 and Teil 3: the conversation steps
  function nextStep() {
    if (partIdx === 1) {
      const t = content.topic;
      if (step === 0) {
        addMessage("system", `Sie stellen Ihren Text vor: „${t.textA}“`);
        setStep(1);
      } else if (step === 1) {
        addMessage("partner", t.reactA);
        flashSpeaker("partner");
        setStep(2);
      } else if (step === 2) {
        addMessage("partner", `Mein Text: „${t.textB}“`);
        flashSpeaker("partner");
        setStep(3);
      } else if (step === 3) {
        addMessage("system", "Reagieren Sie auf Ihren Partner und sagen Sie Ihre eigene Meinung.");
        addMessage("partner", t.question);
        flashSpeaker("partner");
        setStep(4);
      } else {
        goNext();
      }
      return;
    }
    if (partIdx === 2) {
      if (drawn === null) return;
      const p = content.plan.points[drawn]!;
      if (step === 1) {
        addMessage("partner", p.reaction);
        flashSpeaker("partner");
        setStep(2);
      } else if (step === 2) {
        addMessage("system", `Einigung ${round + 1} von 4: ${p.icon} ${p.word}`);
        setStep(3);
      } else if (round < 3) {
        setRound(round + 1);
        setDrawn(null);
        setStep(0);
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
    examStarted && partIdx < 3 ? formatClock(timer) : examStarted ? formatClock(0) : formatClock(EXAM_SECONDS);
  const timerLow = examStarted && partIdx < 3 && timer > 0 && timer < 30;

  const personClass = (who: Speaker) => {
    const speaking = who === "user" ? mic.speaking : activeSpeaker === who;
    return `tb-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return mic.speaking ? "Spricht..." : mic.active ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Leitet die Prüfung";
  };

  const wave = (
    <div ref={waveRef} className={`tb-wave ${mic.active ? "live" : ""}`} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div key={i} className="tb-wave-bar" />
      ))}
    </div>
  );

  // ----- task sheet used in the preparation area (not clickable) -----
  function renderSheet(n: number) {
    if (n === 0) {
      return (
        <div className="tb-sheet">
          <h3 className="tb-sheet-title">Teil 1 · Kontaktaufnahme</h3>
          <p className="tb-face-text">
            Sie lernen Ihren Gesprächspartner kennen. Sprechen Sie über diese Punkte. Entscheiden Sie auch, ob Sie „du“
            oder „Sie“ sagen.
          </p>
          <div className="tb-keywords">
            {KEYWORDS.map((k) => (
              <div key={k.word} className="tb-keyword">
                {k.word}
                <small>{k.hint}</small>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (n === 1) {
      return (
        <div className="tb-sheet">
          <h3 className="tb-sheet-title">Teil 2 · Thema: {content.topic.title}</h3>
          <p className="tb-face-text">
            Lesen Sie Ihren Text. Stellen Sie ihn Ihrem Partner vor, hören Sie seinen Text und sprechen Sie dann
            gemeinsam über das Thema.
          </p>
          <blockquote className="tb-quote">{content.topic.textA}</blockquote>
        </div>
      );
    }
    return (
      <div className="tb-sheet">
        <h3 className="tb-sheet-title">Teil 3 · {content.plan.title}</h3>
        <p className="tb-face-text">{content.plan.intro}</p>
        <div className="tb-points">
          {content.plan.points.map((p) => (
            <div key={p.word} className="tb-point">
              <span className="tb-node-icon">{p.icon}</span>
              {p.word}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ----- one side of the flip card -----
  function renderFace(n: number) {
    if (n === 0) {
      return (
        <div className="tb-face-body">
          <div className="tb-face-head">
            <span className="tb-task-tag">Teil 1</span>
            <span className="tb-task-points">{PARTS[0]!.minutes} · max. 15 Punkte</span>
          </div>
          <h3 className="tb-face-title">Kontaktaufnahme</h3>
          <p className="tb-face-text">
            Sie lernen sich in einem zwanglosen Gespräch kennen. Sprechen Sie über die Punkte und stellen Sie auch Ihrem
            Partner Fragen.
          </p>

          <div className="tb-keywords">
            {KEYWORDS.map((k) => (
              <div key={k.word} className="tb-keyword">
                {k.word}
                <small>{k.hint}</small>
              </div>
            ))}
          </div>

          {examStarted && partIdx === 0 && (
            <button type="button" className="tb-next-btn" onClick={askQuestion}>
              Gesprächspartner fragt &rarr;
            </button>
          )}
        </div>
      );
    }

    if (n === 1) {
      const active = examStarted && partIdx === 1;
      const labels = [
        "Ich stelle meinen Text vor →",
        "Partner reagiert →",
        "Partner stellt seinen Text vor →",
        "Ich reagiere und diskutiere →",
        "Teil abschließen →",
      ];
      return (
        <div className="tb-face-body">
          <div className="tb-face-head">
            <span className="tb-task-tag">Teil 2</span>
            <span className="tb-task-points">{PARTS[1]!.minutes} · max. 30 Punkte</span>
          </div>
          <h3 className="tb-face-title">Gespräch über ein Thema</h3>
          <p className="tb-face-text">
            Stellen Sie Ihren Text vor, hören Sie Ihrem Partner zu, reagieren Sie und sagen Sie Ihre Meinung.
          </p>

          <div className="tb-round">Thema: {content.topic.title}</div>
          <blockquote className={`tb-quote ${active && step <= 1 ? "live" : ""}`}>
            <span className="tb-quote-label">Ihr Text (Kandidat A)</span>
            {content.topic.textA}
          </blockquote>

          <ol className="tb-steps">
            {labels.slice(0, 4).map((l, i) => (
              <li key={l} className={active && step > i ? "done" : active && step === i ? "now" : ""}>
                {l.replace(" →", "")}
              </li>
            ))}
          </ol>

          {active && (
            <button type="button" className="tb-next-btn" onClick={nextStep}>
              {labels[Math.min(step, 4)]}
            </button>
          )}
        </div>
      );
    }

    if (n === 2) {
      const active = examStarted && partIdx === 2;
      const r = active ? round : 0;
      const labels = [
        "Wählen Sie einen Punkt",
        "Partner reagiert →",
        "Einigen →",
        r < 3 ? "Nächster Punkt →" : "Teil abschließen →",
      ];
      return (
        <div className="tb-face-body">
          <div className="tb-face-head">
            <span className="tb-task-tag">Teil 3</span>
            <span className="tb-task-points">{PARTS[2]!.minutes} · max. 30 Punkte</span>
          </div>
          <h3 className="tb-face-title">Gemeinsam etwas planen</h3>
          <p className="tb-face-text">{content.plan.intro}</p>

          <div className="tb-round">
            {content.plan.title} · Punkt {r + 1} von 4
          </div>

          <div className="tb-wordcards">
            {content.plan.points.map((p, i) => {
              const chosen = active && drawn === i;
              const gone = active && used.includes(i) && !chosen;
              return (
                <button
                  key={p.word}
                  type="button"
                  className={`tb-wordcard ${chosen ? "up" : gone ? "used" : ""}`}
                  disabled={!active || drawn !== null || gone}
                  onClick={() => drawPoint(i)}
                >
                  <span className="tb-node-icon">{p.icon}</span>
                  {p.word}
                  <span className="tb-draw-tag">{chosen ? "Ihr Vorschlag" : gone ? "Besprochen" : "Punkt"}</span>
                </button>
              );
            })}
          </div>

          {active && (
            <button type="button" className="tb-next-btn" disabled={drawn === null} onClick={nextStep}>
              {labels[Math.min(step, 3)]}
            </button>
          )}
        </div>
      );
    }

    // n === 3: result
    return (
      <div className="tb-face-body">
        <div className="tb-face-head">
          <span className="tb-task-tag">Ergebnis</span>
          <span className="tb-task-points">Beschlussfassung</span>
        </div>
        <h3 className="tb-face-title">Mündliche Prüfung beendet</h3>
        <p className="tb-face-text">
          Jetzt verlassen die Kandidaten den Raum. Die Interlokutorin und der Assessor vergleichen ihre Bewertungen.
        </p>

        <div className="tb-score-list">
          <div className="tb-score-row">
            <span>Teil 1 · Kontaktaufnahme</span>
            <strong>max. 15 Punkte</strong>
          </div>
          <div className="tb-score-row">
            <span>Teil 2 · Gespräch über ein Thema</span>
            <strong>max. 30 Punkte</strong>
          </div>
          <div className="tb-score-row">
            <span>Teil 3 · Gemeinsam planen</span>
            <strong>max. 30 Punkte</strong>
          </div>
          <div className="tb-score-row total">
            <span>Mündliche Prüfung gesamt</span>
            <strong>75 von 300 Punkten</strong>
          </div>
        </div>

        <p className="tb-modal-note">
          Practice mode: no official score is given here. For the speaking part you need at least 45 of 75 points
          (60 %). The written part (Lesen, Hören, Schreiben) gives the other 225 points, and you need at least 180 of
          300 points in total. The topics here are practice topics, not real exam sheets.
        </p>

        <div className="tb-modal-actions">
          <button type="button" className="tb-btn next" onClick={endExam}>
            Try again
          </button>
          <Link href="/exam/Mode/Telc/Stages" className="tb-btn start tb-link">
            Back to levels
          </Link>
        </div>
      </div>
    );
  }

  const visibleFace = (rotation / 180) % 2 === 0 ? 0 : 1;

  return (
    <div className="tb-shell">
      {/* HEADER */}
      <header className="tb-header">
        <div className="tb-brand">
          <div className="tb-brand-mark">B1</div>
          <div>
            <h1 className="tb-brand-title">German Practice Exam</h1>
            <p className="tb-brand-sub">telc Deutsch B1 · Mündliche Prüfung</p>
          </div>
        </div>

        <div className="tb-header-right">
          <span className="tb-level-chip">telc · CEFR B1</span>
          <span className="tb-live-chip">
            <span className={`tb-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`tb-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="tb-stepper" aria-label="Exam progress">
        <div className="tb-stepper-inner">
          {[{ label: "Prep", sub: "Vorbereitung" }, ...PARTS.map((p) => ({ label: p.label, sub: p.sub }))].map(
            (s, i, all) => {
              const state = i === stepperIdx ? "active" : examStarted && i < stepperIdx ? "done" : "";
              return (
                <div key={s.label} className={`tb-step ${state}`}>
                  <div className="tb-step-num">{state === "done" ? "✓" : i + 1}</div>
                  <div className="tb-step-label">
                    <span>{s.label}</span>
                    <span className="tb-step-sub">{s.sub}</span>
                  </div>
                  {i < all.length - 1 && <span className="tb-step-sep">/</span>}
                </div>
              );
            }
          )}
        </div>
      </nav>

      {/* ============ BEFORE THE EXAM: preparation area and part options are separate ============ */}
      {!examStarted && (
        <main className="tb-prep-grid">
          {/* LEFT: preparation area (20 minutes) */}
          <section className="tb-panel tb-panel-pad">
            <div className="tb-panel-head">
              <h2 className="tb-panel-title">Vorbereitungsbereich</h2>
              <span className="tb-task-tag">20 Min.</span>
            </div>

            <div className="tb-notice">
              <strong>telc B1:</strong> Vor dem Sprechen haben Sie 20 Minuten Vorbereitungszeit. Sie bekommen für jeden
              Teil ein Aufgabenblatt und können sich Notizen machen.
            </div>

            <div className="tb-preptimer">
              <span className={`tb-prepclock ${prepRunning && prepLeft < 120 ? "low" : ""}`}>{formatClock(prepLeft)}</span>
              <div className="tb-prepbtns">
                {!prepStarted || (!prepRunning && prepLeft > 0 && prepLeft === PREP_SECONDS) ? (
                  <button type="button" className="tb-btn start" onClick={startPrep}>
                    Vorbereitung starten
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tb-btn next"
                    disabled={prepLeft === 0}
                    onClick={() => setPrepRunning((r) => !r)}
                  >
                    {prepRunning ? "Pause" : "Weiter"}
                  </button>
                )}
                <button type="button" className="tb-btn" onClick={resetPrep} disabled={!prepStarted}>
                  Zurücksetzen
                </button>
              </div>
              <p className="tb-mic-hint">
                {!prepStarted
                  ? "Drücken Sie „Vorbereitung starten“, um die Aufgabenblätter zu sehen."
                  : prepLeft === 0
                    ? "Die Vorbereitungszeit ist vorbei."
                    : prepRunning
                      ? "Die Zeit läuft."
                      : "Pausiert."}
              </p>
            </div>

            <h3 className="tb-sub-title">Aufgabenblätter und Notizen</h3>
            <div className="tb-tabs">
              {["Teil 1", "Teil 2", "Teil 3"].map((t, i) => (
                <button
                  key={t}
                  type="button"
                  className={`tb-tab ${prepTab === i ? "on" : ""}`}
                  onClick={() => setPrepTab(i)}
                >
                  {t}
                </button>
              ))}
            </div>
            {prepStarted ? (
              renderSheet(prepTab)
            ) : (
              <div className="tb-sheet locked">Die Aufgabenblätter erscheinen, wenn Sie die Vorbereitung starten.</div>
            )}
            <textarea
              className="tb-notes"
              value={notes[prepTab] ?? ""}
              onChange={(e) => setNotes((n) => n.map((v, j) => (j === prepTab ? e.target.value : v)))}
              placeholder={`Notizen für Teil ${prepTab + 1}...`}
              rows={4}
            />

            <h3 className="tb-sub-title">Checkliste</h3>
            <div className="tb-checklist">
              {CHECKLIST.map((item, i) => (
                <label key={item} className={`tb-check ${checks[i] ? "done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checks[i]}
                    onChange={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <h3 className="tb-sub-title">Mikrofon testen</h3>
            <div className="tb-mictest">
              {wave}
              <button
                type="button"
                className={`tb-btn mic ${mic.active ? "on" : ""}`}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Mikrofon testen"}
              </button>
              <p className="tb-mic-hint">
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

            <h3 className="tb-sub-title">Nützliche Sätze</h3>
            <div className="tb-phrases">
              {PHRASES.map((p) => (
                <span key={p} className="tb-phrase">
                  {p}
                </span>
              ))}
            </div>
          </section>

          {/* RIGHT: part options */}
          <section className="tb-panel tb-panel-pad">
            <div className="tb-panel-head">
              <h2 className="tb-panel-title">Prüfungsteile</h2>
              <span className="tb-task-tag">telc B1</span>
            </div>

            <div className="tb-stats">
              <div className="tb-stat">
                <strong>ca. 15</strong>
                <span>Minuten</span>
              </div>
              <div className="tb-stat">
                <strong>20</strong>
                <span>Min. Vorbereitung</span>
              </div>
              <div className="tb-stat">
                <strong>2</strong>
                <span>Prüfende</span>
              </div>
              <div className="tb-stat">
                <strong>75</strong>
                <span>Punkte</span>
              </div>
            </div>

            <div className="tb-parts">
              {PARTS.slice(0, 3).map((p, i) => (
                <div key={p.label} className="tb-part-card">
                  <div className="tb-part-top">
                    <span className="tb-task-tag">{p.label}</span>
                    <span className="tb-task-points">
                      {p.minutes} · max. {p.points} Punkte
                    </span>
                  </div>
                  <h3 className="tb-part-title">
                    {i === 0 && "Kontaktaufnahme"}
                    {i === 1 && "Gespräch über ein Thema"}
                    {i === 2 && "Gemeinsam etwas planen"}
                  </h3>
                  <p className="tb-part-text">
                    {i === 0 && "Sie lernen sich in einem zwanglosen Gespräch kennen und stellen Fragen."}
                    {i === 1 && "Sie stellen Ihren Text vor, hören Ihren Partner und sagen Ihre Meinung zum Thema."}
                    {i === 2 && "Sie planen gemeinsam etwas, machen Vorschläge, reagieren und einigen sich."}
                  </p>
                </div>
              ))}
              <div className="tb-part-card muted">
                <div className="tb-part-top">
                  <span className="tb-task-tag">Danach</span>
                  <span className="tb-task-points">Beschlussfassung</span>
                </div>
                <h3 className="tb-part-title">Bewertung</h3>
                <p className="tb-part-text">Die Prüfenden besprechen die Bewertung ohne die Teilnehmenden.</p>
              </div>
            </div>

            <button type="button" className="tb-btn start full big" onClick={startExam}>
              Prüfung starten
            </button>
          </section>
        </main>
      )}

      {/* ============ AFTER START: every part is on ONE card that flips ============ */}
      {examStarted && (
        <main className="tb-main">
          {/* LEFT: ROOM */}
          <section className="tb-panel tb-panel-pad">
            <div className="tb-panel-head">
              <h2 className="tb-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            </div>
            <span className="tb-status-text">{statusText}</span>

            <div className="tb-people">
              <div className={personClass("user")}>
                <div className="tb-avatar">A</div>
                <p className="tb-person-name">Sie (Kandidat A)</p>
                <p className="tb-person-state">{personState("user")}</p>
              </div>
              <div className={personClass("partner")}>
                <div className="tb-avatar">B</div>
                <p className="tb-person-name">Josh (Kandidat B)</p>
                <p className="tb-person-state">{personState("partner")}</p>
              </div>
              <div className={personClass("examiner")}>
                <div className="tb-avatar">I</div>
                <p className="tb-person-name">Frau Becker</p>
                <p className="tb-person-state">{personState("examiner")}</p>
                <p className="tb-person-role">Interlokutorin</p>
              </div>
              <div className="tb-person examiner">
                <div className="tb-avatar">As</div>
                <p className="tb-person-name">Herr Weber</p>
                <p className="tb-person-state">Hört zu und bewertet</p>
                <p className="tb-person-role">Assessor</p>
              </div>
            </div>

            {wave}

            <div className="tb-controls">
              <button
                type="button"
                className={`tb-btn mic ${mic.active ? "on" : ""}`}
                disabled={!micAllowed}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Sprechen"}
              </button>
              <button type="button" className="tb-btn next" disabled={partIdx === 3} onClick={goNext}>
                {partIdx === 2 ? "Ergebnis →" : "Nächster Teil →"}
              </button>
              <button type="button" className="tb-btn end full" onClick={endExam}>
                End exam &#10005;
              </button>
            </div>
          </section>

          {/* MIDDLE: the flip card */}
          <section className="tb-panel tb-panel-pad tb-stage">
            <div className="tb-panel-head">
              <h2 className="tb-panel-title accent">Exam Topics</h2>
              <span className="tb-task-tag">{PARTS[partIdx]!.label}</span>
            </div>

            <div className="tb-flip">
              <div className="tb-flip-inner" style={{ transform: `rotateY(${rotation}deg)` }}>
                <div className={`tb-face front ${visibleFace === 0 ? "" : "hidden"}`}>
                  {faces[0] >= 0 && renderFace(faces[0])}
                </div>
                <div className={`tb-face back ${visibleFace === 1 ? "" : "hidden"}`}>
                  {faces[1] >= 0 && renderFace(faces[1])}
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: CONVERSATION */}
          <section className="tb-panel tb-convo">
            <div className="tb-convo-head">
              <h2 className="tb-panel-title">Live Conversation</h2>
              <span className="tb-rec">REC</span>
            </div>

            <div className="tb-convo-body">
              {messages.length === 0 ? (
                <div className="tb-empty">Start exam to begin...</div>
              ) : (
                messages.map((m) => {
                  if (m.sender === "system") {
                    return (
                      <div key={m.id} className="tb-system-msg">
                        {m.text}
                      </div>
                    );
                  }
                  const who =
                    m.sender === "user" ? "YOU" : m.sender === "examiner" ? "INTERLOKUTORIN" : "PARTNER (Josh)";
                  return (
                    <div key={m.id} className={`tb-msg ${m.sender === "user" ? "user" : ""}`}>
                      <span className="tb-msg-meta">
                        {who} &bull; {m.time}
                      </span>
                      <div className={`tb-bubble ${m.sender}`}>{m.text}</div>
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