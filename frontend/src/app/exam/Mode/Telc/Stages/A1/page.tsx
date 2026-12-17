"use client";

/**
 * TELC EXAM: telc Deutsch A1, speaking exam (Mündliche Prüfung)
 *
 * Official structure (telc model test for telc Deutsch A1 / Start Deutsch 1):
 *  - about 15 minutes, up to 4 candidates (A, B, C, D), 2 examiners:
 *    the Interlokutor (leads the exam) and the Assessor (listens and scores)
 *  - NO timed preparation time before the speaking exam
 *  - Teil 1 (about 3 min, 3 points): introduce yourself, spell, say numbers
 *  - Teil 2 (about 4 min, 6 points): ask for information and give information
 *    with keyword cards (two rounds)
 *  - Teil 3 (about 4 min, 6 points): formulate a request and react to a request
 *    with picture cards (two rounds)
 *  - after the candidates leave, the examiners decide (about 4 min)
 *  - Speaking = 15 of 60 points (written 45), results start at 36 points
 *
 * LAYOUT: before the exam the preparation area and the part overview are
 * separate. When the exam starts all parts use ONE card that flips to the next
 * part when a part is finished.
 *
 * STATUS: UI only. Examiner and partner lines are scripted placeholders.
 * The wave moves only when the microphone hears your voice. Nothing is recorded.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./TelcA1.css";

type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };

type T2Card = { word: string; question: string; answer: string };
type Theme = { title: string; cards: T2Card[] };
type T3Card = { icon: string; word: string; request: string; reaction: string };
type T3Set = { title: string; cards: T3Card[] };
type Content = { name: string; phone: string; themes: Theme[]; sets: T3Set[] };

const TOTAL_SECONDS = 900; // about 15 minutes

const PARTS = [
  { label: "Teil 1", sub: "Sich vorstellen", seconds: 180, minutes: "ca. 3 Min.", points: 3 },
  { label: "Teil 2", sub: "Informationen erfragen", seconds: 240, minutes: "ca. 4 Min.", points: 6 },
  { label: "Teil 3", sub: "Bitten formulieren", seconds: 240, minutes: "ca. 4 Min.", points: 6 },
  { label: "Ergebnis", sub: "Beschlussfassung", seconds: 0, minutes: "ca. 4 Min.", points: 0 },
];

/* ---------- practice content (add more any time) ---------- */

const KEYWORDS = [
  { word: "Name", hint: "Ich heiße …" },
  { word: "Alter", hint: "Ich bin … Jahre alt." },
  { word: "Land", hint: "Ich komme aus …" },
  { word: "Wohnort", hint: "Ich wohne in …" },
  { word: "Sprachen", hint: "Ich spreche …" },
  { word: "Beruf", hint: "Ich bin / Ich arbeite als …" },
  { word: "Hobby", hint: "Mein Hobby ist …" },
];

const NAMES = ["MÜLLER", "SCHMIDT", "WEBER", "FISCHER", "BECKER", "WAGNER"];
const PHONES = ["0176 5543 2109", "030 4821 7765", "0151 3390 4478", "089 6612 3350"];

const THEMES: Theme[] = [
  {
    title: "Essen und Trinken",
    cards: [
      { word: "Frühstück?", question: "Wann essen Sie Frühstück?", answer: "Ich esse um sieben Uhr Frühstück." },
      { word: "Lieblingsessen?", question: "Was ist Ihr Lieblingsessen?", answer: "Mein Lieblingsessen ist Reis." },
      { word: "Getränk?", question: "Was trinken Sie gern?", answer: "Ich trinke gern Tee." },
      { word: "Restaurant?", question: "Gehen Sie oft ins Restaurant?", answer: "Nein, ich koche zu Hause." },
    ],
  },
  {
    title: "Wohnen",
    cards: [
      { word: "Wohnort?", question: "Wo wohnen Sie?", answer: "Ich wohne in Kochi." },
      { word: "Wohnung?", question: "Haben Sie eine Wohnung?", answer: "Ja, ich habe eine kleine Wohnung." },
      { word: "Zimmer?", question: "Wie viele Zimmer haben Sie?", answer: "Ich habe drei Zimmer." },
      { word: "Miete?", question: "Wie viel kostet Ihre Wohnung?", answer: "Sie kostet 400 Euro im Monat." },
    ],
  },
  {
    title: "Freizeit",
    cards: [
      { word: "Hobby?", question: "Was ist Ihr Hobby?", answer: "Mein Hobby ist Fußball." },
      { word: "Wochenende?", question: "Was machen Sie am Wochenende?", answer: "Ich besuche meine Familie." },
      { word: "Musik?", question: "Hören Sie gern Musik?", answer: "Ja, sehr gern." },
      { word: "Sport?", question: "Machen Sie Sport?", answer: "Ja, ich spiele Cricket." },
    ],
  },
];

const T3_SETS: T3Set[] = [
  {
    title: "Im Restaurant",
    cards: [
      { icon: "🧂", word: "Salz", request: "Können Sie mir bitte das Salz geben?", reaction: "Ja, gern." },
      { icon: "💧", word: "Wasser", request: "Bringen Sie mir bitte ein Wasser?", reaction: "Natürlich, sofort." },
      { icon: "🧾", word: "Rechnung", request: "Die Rechnung, bitte.", reaction: "Gern, einen Moment." },
      { icon: "🪑", word: "Tisch", request: "Haben Sie einen Tisch für zwei?", reaction: "Nein, tut mir leid. Alles ist besetzt." },
    ],
  },
  {
    title: "Im Unterricht",
    cards: [
      { icon: "🖊️", word: "Stift", request: "Haben Sie einen Stift für mich?", reaction: "Ja, hier bitte." },
      { icon: "🪟", word: "Fenster", request: "Können Sie bitte das Fenster öffnen?", reaction: "Ja, gern." },
      { icon: "🔁", word: "Wiederholen", request: "Können Sie das bitte wiederholen?", reaction: "Ja, natürlich." },
      { icon: "📖", word: "Buch", request: "Leihen Sie mir bitte Ihr Buch?", reaction: "Nein, leider nicht. Ich brauche es." },
    ],
  },
  {
    title: "Beim Einkaufen",
    cards: [
      { icon: "🛍️", word: "Tasche", request: "Kann ich bitte eine Tasche haben?", reaction: "Ja, die kostet zehn Cent." },
      { icon: "💶", word: "Preis", request: "Wie viel kostet das?", reaction: "Das kostet fünf Euro." },
      { icon: "📱", word: "Handy", request: "Kann ich bitte Ihr Handy benutzen?", reaction: "Nein, tut mir leid." },
      { icon: "🚌", word: "Bus", request: "Wann fährt der Bus?", reaction: "Um acht Uhr." },
    ],
  },
];

const PHRASES = ["Wie bitte?", "Noch einmal, bitte.", "Langsamer, bitte.", "Ich verstehe nicht.", "Wie schreibt man das?"];

const CHECKLIST = [
  "Ausweis und Prüfungsunterlagen bereit",
  "Mikrofon getestet",
  "Name buchstabieren geübt",
  "Zahlen von 0 bis 100 geübt",
];

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function pickTwo<T>(list: T[]): T[] {
  const first = pickOne(list);
  const second = pickOne(list.filter((x) => x !== first));
  return [first, second];
}

function makeContent(): Content {
  return { name: pickOne(NAMES), phone: pickOne(PHONES), themes: pickTwo(THEMES), sets: pickTwo(T3_SETS) };
}

const DEFAULT_CONTENT: Content = {
  name: NAMES[0]!,
  phone: PHONES[0]!,
  themes: [THEMES[0]!, THEMES[1]!],
  sets: [T3_SETS[0]!, T3_SETS[1]!],
};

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

export default function TelcA1ExamPage() {
  const [examStarted, setExamStarted] = useState(false);
  const [partIdx, setPartIdx] = useState(0); // 0 = Teil 1, 1 = Teil 2, 2 = Teil 3, 3 = Ergebnis
  const [faces, setFaces] = useState<[number, number]>([0, -1]); // which part each side of the flip card shows
  const [rotation, setRotation] = useState(0);
  const [timer, setTimer] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [round, setRound] = useState(0);
  const [drawn, setDrawn] = useState<number | null>(null);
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

  const examinerLine = useCallback(
    (n: number, c: Content): string => {
      if (n === 0)
        return "Teil eins: Bitte stellen Sie sich vor. Danach buchstabieren Sie Ihren Namen und nennen Sie Ihre Telefonnummer.";
      if (n === 1)
        return `Teil zwei: Sie bekommen Karten mit Stichwörtern. Thema: „${c.themes[0]!.title}“. Fragen Sie Ihren Partner mit dem Stichwort. Danach fragt er Sie.`;
      if (n === 2)
        return `Teil drei: Sie bekommen Karten mit Bildern. Thema: „${c.sets[0]!.title}“. Formulieren Sie eine Bitte. Ihr Partner reagiert. Danach ist er dran.`;
      return "Vielen Dank, die Prüfung ist beendet. Die Prüfenden besprechen jetzt das Ergebnis.";
    },
    []
  );

  // go to a part; flip = true turns the card over to show it
  const beginPart = useCallback(
    (next: number, flip: boolean) => {
      partRef.current = next;
      setPartIdx(next);
      setRound(0);
      setDrawn(null);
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
    setStep(0);
    setTimer(0);
  }

  // Teil 1: the Interlokutor asks questions
  function askExaminer() {
    const lines = [
      "Guten Tag! Wie heißen Sie?",
      "Wie alt sind Sie, und woher kommen Sie?",
      "Wie ist Ihr Familienname? Bitte buchstabieren Sie.",
      "Wie ist Ihre Telefonnummer?",
    ];
    addMessage("examiner", lines[step % lines.length]!);
    flashSpeaker("examiner");
    setStep((n) => n + 1);
  }

  // Teil 2 and Teil 3: pick a card
  function drawCard(i: number) {
    if (!examStarted || drawn !== null) return;
    if (partIdx === 1) {
      const card = content.themes[round]!.cards[i]!;
      addMessage("system", `Ihre Karte: ${card.word} Beispiel: „${card.question}“`);
    } else if (partIdx === 2) {
      const card = content.sets[round]!.cards[i]!;
      addMessage("system", `Ihre Karte: ${card.icon} ${card.word} Beispiel: „${card.request}“`);
    } else {
      return;
    }
    setDrawn(i);
    setStep(1);
  }

  // Teil 2 and Teil 3: the partner answers, then asks, then the next round starts
  function nextStep() {
    if (drawn === null) return;
    const len = 4;
    if (partIdx === 1) {
      const cards = content.themes[round]!.cards;
      if (step === 1) {
        addMessage("partner", cards[drawn]!.answer);
        flashSpeaker("partner");
        setStep(2);
      } else if (step === 2) {
        addMessage("partner", cards[(drawn + 1) % len]!.question);
        flashSpeaker("partner");
        setStep(3);
      }
    } else if (partIdx === 2) {
      const cards = content.sets[round]!.cards;
      if (step === 1) {
        addMessage("partner", cards[drawn]!.reaction);
        flashSpeaker("partner");
        setStep(2);
      } else if (step === 2) {
        addMessage("partner", cards[(drawn + 1) % len]!.request);
        flashSpeaker("partner");
        setStep(3);
      }
    }
    if (step === 3) {
      if (round < 1) {
        setRound(1);
        setDrawn(null);
        setStep(0);
        const title = partIdx === 1 ? content.themes[1]!.title : content.sets[1]!.title;
        addMessage("system", `--- Runde 2: ${title} ---`);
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

  const timerText = examStarted && partIdx < 3 ? formatClock(timer) : examStarted ? formatClock(0) : formatClock(TOTAL_SECONDS);
  const timerLow = examStarted && partIdx < 3 && timer > 0 && timer < 30;

  const personClass = (who: Speaker) => {
    const speaking = who === "user" ? mic.speaking : activeSpeaker === who;
    return `tc-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return mic.speaking ? "Spricht..." : mic.active ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Leitet die Prüfung";
  };

  const wave = (
    <div ref={waveRef} className={`tc-wave ${mic.active ? "live" : ""}`} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div key={i} className="tc-wave-bar" />
      ))}
    </div>
  );

  // ----- one side of the flip card -----
  function renderFace(n: number) {
    if (n === 0) {
      return (
        <div className="tc-face-body">
          <div className="tc-face-head">
            <span className="tc-task-tag">Teil 1</span>
            <span className="tc-task-points">{PARTS[0]!.minutes} · max. 3 Punkte</span>
          </div>
          <h3 className="tc-face-title">Sich vorstellen, buchstabieren, Zahlen nennen</h3>
          <p className="tc-face-text">
            Stellen Sie sich mit den Stichwörtern vor. Dann buchstabieren Sie einen Namen und nennen eine Telefonnummer.
          </p>

          <div className="tc-keywords">
            {KEYWORDS.map((k) => (
              <div key={k.word} className="tc-keyword">
                {k.word}
                <small>{k.hint}</small>
              </div>
            ))}
          </div>

          <div className="tc-challenge">
            <div className="tc-challenge-box">
              <span className="tc-challenge-label">Buchstabieren</span>
              <span className="tc-challenge-value">{content.name.split("").join(" – ")}</span>
            </div>
            <div className="tc-challenge-box">
              <span className="tc-challenge-label">Zahlen</span>
              <span className="tc-challenge-value">{content.phone}</span>
            </div>
          </div>

          {examStarted && partIdx === 0 && (
            <button type="button" className="tc-next-btn" onClick={askExaminer}>
              Interlokutor fragt &rarr;
            </button>
          )}
        </div>
      );
    }

    if (n === 1 || n === 2) {
      const isT2 = n === 1;
      const active = examStarted && partIdx === n;
      const r = active ? round : 0;
      const title = isT2 ? content.themes[r]!.title : content.sets[r]!.title;
      const stepLabels = isT2
        ? ["Wählen Sie eine Karte", "Partner antwortet →", "Partner fragt →", r < 1 ? "Nächste Runde →" : "Teil abschließen →"]
        : ["Wählen Sie eine Karte", "Partner reagiert →", "Partner bittet Sie →", r < 1 ? "Nächste Runde →" : "Teil abschließen →"];
      return (
        <div className="tc-face-body">
          <div className="tc-face-head">
            <span className="tc-task-tag">Teil {n + 1}</span>
            <span className="tc-task-points">{PARTS[n]!.minutes} · max. 6 Punkte</span>
          </div>
          <h3 className="tc-face-title">
            {isT2 ? "Um Informationen bitten und geben" : "Bitten formulieren und darauf reagieren"}
          </h3>
          <p className="tc-face-text">
            {isT2
              ? "Ziehen Sie eine Karte und stellen Sie Ihrem Partner eine Frage mit dem Stichwort. Danach fragt er Sie."
              : "Ziehen Sie eine Bildkarte und formulieren Sie eine Bitte. Ihr Partner reagiert. Danach ist er dran."}
          </p>

          <div className="tc-round">
            Runde {r + 1} von 2 · {title}
          </div>

          <div className="tc-wordcards">
            {(isT2 ? content.themes[r]!.cards : content.sets[r]!.cards).map((card, i) => {
              const chosen = active && drawn === i;
              const cls = chosen ? "up" : active && drawn !== null ? "used" : "";
              const label = "icon" in card ? `${card.icon} ${card.word}` : card.word;
              return (
                <button
                  key={label}
                  type="button"
                  className={`tc-wordcard tc-draw ${cls}`}
                  disabled={!active || drawn !== null}
                  onClick={() => drawCard(i)}
                >
                  {label}
                  <span className="tc-draw-tag">{chosen ? "Ihre Karte" : "Karte"}</span>
                </button>
              );
            })}
          </div>

          {active && (
            <button
              type="button"
              className="tc-next-btn"
              disabled={drawn === null}
              onClick={nextStep}
            >
              {stepLabels[Math.min(step, 3)]}
            </button>
          )}
        </div>
      );
    }

    // n === 3: result
    return (
      <div className="tc-face-body">
        <div className="tc-face-head">
          <span className="tc-task-tag">Ergebnis</span>
          <span className="tc-task-points">Beschlussfassung ca. 4 Min.</span>
        </div>
        <h3 className="tc-face-title">Mündliche Prüfung beendet</h3>
        <p className="tc-face-text">
          Jetzt verlassen die Kandidaten den Raum. Der Interlokutor und der Assessor besprechen die Bewertung.
        </p>

        <div className="tc-score-list">
          <div className="tc-score-row">
            <span>Teil 1 · Sich vorstellen</span>
            <strong>max. 3 Punkte</strong>
          </div>
          <div className="tc-score-row">
            <span>Teil 2 · Informationen erfragen</span>
            <strong>max. 6 Punkte</strong>
          </div>
          <div className="tc-score-row">
            <span>Teil 3 · Bitten formulieren</span>
            <strong>max. 6 Punkte</strong>
          </div>
          <div className="tc-score-row total">
            <span>Mündliche Prüfung gesamt</span>
            <strong>15 von 60 Punkten</strong>
          </div>
        </div>

        <p className="tc-modal-note">
          Practice mode: no official score is given here. Real examiners score each task of Teil 1 with 1, 0.5 or 0
          points. The written part (Hören, Lesen, Schreiben) gives the other 45 points, and the certificate levels
          start at 36 of 60 points. The cards here are practice cards, not real exam cards.
        </p>

        <div className="tc-modal-actions">
          <button type="button" className="tc-btn next" onClick={endExam}>
            Try again
          </button>
          <Link href="/exam/Mode/Telc/Stages" className="tc-btn start tc-link">
            Back to levels
          </Link>
        </div>
      </div>
    );
  }

  const visibleFace = (rotation / 180) % 2 === 0 ? 0 : 1;

  return (
    <div className="tc-shell">
      {/* HEADER */}
      <header className="tc-header">
        <div className="tc-brand">
          <div className="tc-brand-mark">A1</div>
          <div>
            <h1 className="tc-brand-title">German Practice Exam</h1>
            <p className="tc-brand-sub">telc Deutsch A1 · Mündliche Prüfung</p>
          </div>
        </div>

        <div className="tc-header-right">
          <span className="tc-level-chip">telc · CEFR A1</span>
          <span className="tc-live-chip">
            <span className={`tc-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`tc-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="tc-stepper" aria-label="Exam progress">
        <div className="tc-stepper-inner">
          {[
            { label: "Prep", sub: "Vorbereitung" },
            ...PARTS.map((p) => ({ label: p.label, sub: p.sub })),
          ].map((s, i, all) => {
            const state = i === stepperIdx ? "active" : examStarted && i < stepperIdx ? "done" : "";
            return (
              <div key={s.label} className={`tc-step ${state}`}>
                <div className="tc-step-num">{state === "done" ? "✓" : i + 1}</div>
                <div className="tc-step-label">
                  <span>{s.label}</span>
                  <span className="tc-step-sub">{s.sub}</span>
                </div>
                {i < all.length - 1 && <span className="tc-step-sep">/</span>}
              </div>
            );
          })}
        </div>
      </nav>

      {/* ============ BEFORE THE EXAM: preparation area and part options are separate ============ */}
      {!examStarted && (
        <main className="tc-prep-grid">
          {/* LEFT: preparation area */}
          <section className="tc-panel tc-panel-pad">
            <div className="tc-panel-head">
              <h2 className="tc-panel-title">Vorbereitungsbereich</h2>
              <span className="tc-task-tag">Prep</span>
            </div>

            <div className="tc-notice">
              <strong>Wichtig:</strong> Bei telc Deutsch A1 gibt es keine feste Vorbereitungszeit vor dem Sprechen. Sie
              gehen direkt in die Prüfung. Dieser Bereich ist zum freien Üben, ohne Zeitlimit.
            </div>

            <h3 className="tc-sub-title">Checkliste</h3>
            <div className="tc-checklist">
              {CHECKLIST.map((item, i) => (
                <label key={item} className={`tc-check ${checks[i] ? "done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checks[i]}
                    onChange={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <h3 className="tc-sub-title">Mikrofon testen</h3>
            <div className="tc-mictest">
              {wave}
              <button
                type="button"
                className={`tc-btn mic ${mic.active ? "on" : ""}`}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Mikrofon testen"}
              </button>
              <p className="tc-mic-hint">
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

            <h3 className="tc-sub-title">Nützliche Sätze</h3>
            <div className="tc-phrases">
              {PHRASES.map((p) => (
                <span key={p} className="tc-phrase">
                  {p}
                </span>
              ))}
            </div>

            <h3 className="tc-sub-title">Notizen (nur zum Üben)</h3>
            <textarea
              className="tc-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Schreiben Sie hier Ihren Namen, Ihre Adresse, Ihre Telefonnummer..."
              rows={4}
            />
          </section>

          {/* RIGHT: part options */}
          <section className="tc-panel tc-panel-pad">
            <div className="tc-panel-head">
              <h2 className="tc-panel-title">Prüfungsteile</h2>
              <span className="tc-task-tag">telc A1</span>
            </div>

            <div className="tc-stats">
              <div className="tc-stat">
                <strong>ca. 15</strong>
                <span>Minuten</span>
              </div>
              <div className="tc-stat">
                <strong>2</strong>
                <span>Prüfende</span>
              </div>
              <div className="tc-stat">
                <strong>bis 4</strong>
                <span>Teilnehmende</span>
              </div>
              <div className="tc-stat">
                <strong>15</strong>
                <span>Punkte</span>
              </div>
            </div>

            <div className="tc-parts">
              {PARTS.slice(0, 3).map((p, i) => (
                <div key={p.label} className="tc-part-card">
                  <div className="tc-part-top">
                    <span className="tc-task-tag">{p.label}</span>
                    <span className="tc-task-points">
                      {p.minutes} · max. {p.points} Punkte
                    </span>
                  </div>
                  <h3 className="tc-part-title">
                    {i === 0 && "Sich vorstellen"}
                    {i === 1 && "Um Informationen bitten und Informationen geben"}
                    {i === 2 && "Bitten formulieren und darauf reagieren"}
                  </h3>
                  <p className="tc-part-text">
                    {i === 0 && "Sie stellen sich vor, buchstabieren Ihren Namen und nennen Zahlen."}
                    {i === 1 && "Mit Stichwortkarten stellen Sie Fragen und antworten auf Fragen. Zwei Runden."}
                    {i === 2 && "Mit Bildkarten formulieren Sie Bitten und reagieren auf Bitten. Zwei Runden."}
                  </p>
                </div>
              ))}
              <div className="tc-part-card muted">
                <div className="tc-part-top">
                  <span className="tc-task-tag">Danach</span>
                  <span className="tc-task-points">ca. 4 Min.</span>
                </div>
                <h3 className="tc-part-title">Beschlussfassung</h3>
                <p className="tc-part-text">Die Prüfenden besprechen die Bewertung ohne die Teilnehmenden.</p>
              </div>
            </div>

            <button type="button" className="tc-btn start full big" onClick={startExam}>
              Prüfung starten
            </button>
          </section>
        </main>
      )}

      {/* ============ AFTER START: every part is on ONE card that flips ============ */}
      {examStarted && (
        <main className="tc-main">
          {/* LEFT: ROOM */}
          <section className="tc-panel tc-panel-pad">
            <div className="tc-panel-head">
              <h2 className="tc-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            </div>
            <span className="tc-status-text">{statusText}</span>

            <div className="tc-people">
              <div className={personClass("user")}>
                <div className="tc-avatar">A</div>
                <p className="tc-person-name">Sie (Kandidat A)</p>
                <p className="tc-person-state">{personState("user")}</p>
              </div>
              <div className={personClass("partner")}>
                <div className="tc-avatar">B</div>
                <p className="tc-person-name">Josh (Kandidat B)</p>
                <p className="tc-person-state">{personState("partner")}</p>
              </div>
              <div className={personClass("examiner")}>
                <div className="tc-avatar">I</div>
                <p className="tc-person-name">Frau Becker</p>
                <p className="tc-person-state">{personState("examiner")}</p>
                <p className="tc-person-role">Interlokutorin</p>
              </div>
              <div className="tc-person examiner">
                <div className="tc-avatar">As</div>
                <p className="tc-person-name">Herr Weber</p>
                <p className="tc-person-state">Hört zu und bewertet</p>
                <p className="tc-person-role">Assessor</p>
              </div>
            </div>

            {wave}

            <div className="tc-controls">
              <button
                type="button"
                className={`tc-btn mic ${mic.active ? "on" : ""}`}
                disabled={!micAllowed}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Sprechen"}
              </button>
              <button type="button" className="tc-btn next" disabled={partIdx === 3} onClick={goNext}>
                {partIdx === 2 ? "Ergebnis →" : "Nächster Teil →"}
              </button>
              <button type="button" className="tc-btn end full" onClick={endExam}>
                End exam &#10005;
              </button>
            </div>
          </section>

          {/* MIDDLE: the flip card */}
          <section className="tc-panel tc-panel-pad tc-stage">
            <div className="tc-panel-head">
              <h2 className="tc-panel-title accent">Exam Topics</h2>
              <span className="tc-task-tag">{PARTS[partIdx]!.label}</span>
            </div>

            <div className="tc-flip">
              <div className="tc-flip-inner" style={{ transform: `rotateY(${rotation}deg)` }}>
                <div className={`tc-face front ${visibleFace === 0 ? "" : "hidden"}`}>
                  {faces[0] >= 0 && renderFace(faces[0])}
                </div>
                <div className={`tc-face back ${visibleFace === 1 ? "" : "hidden"}`}>
                  {faces[1] >= 0 && renderFace(faces[1])}
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: CONVERSATION */}
          <section className="tc-panel tc-convo">
            <div className="tc-convo-head">
              <h2 className="tc-panel-title">Live Conversation</h2>
              <span className="tc-rec">REC</span>
            </div>

            <div className="tc-convo-body">
              {messages.length === 0 ? (
                <div className="tc-empty">Start exam to begin...</div>
              ) : (
                messages.map((m) => {
                  if (m.sender === "system") {
                    return (
                      <div key={m.id} className="tc-system-msg">
                        {m.text}
                      </div>
                    );
                  }
                  const who =
                    m.sender === "user" ? "YOU" : m.sender === "examiner" ? "INTERLOKUTORIN" : "PARTNER (Josh)";
                  return (
                    <div key={m.id} className={`tc-msg ${m.sender === "user" ? "user" : ""}`}>
                      <span className="tc-msg-meta">
                        {who} &bull; {m.time}
                      </span>
                      <div className={`tc-bubble ${m.sender}`}>{m.text}</div>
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