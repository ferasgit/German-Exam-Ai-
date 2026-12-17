"use client";

/**
 * TELC EXAM: telc Deutsch B2, speaking exam (Mündliche Prüfung)
 *
 * Official structure (telc Deutsch B2 exam brochure):
 *  - about 16 minutes for a pair exam, 2 examiners (Interlokutor leads, Assessor scores)
 *  - 20 minutes of PREPARATION TIME before the speaking exam
 *  - Einander kennenlernen (about 1 min): short warm-up, NOT scored
 *  - Teil 1 Über Erfahrungen sprechen (about 5 min, 25 points): short presentation of
 *    a topic you chose, then questions from your partner
 *  - Teil 2 Diskussion (about 5 min, 25 points): discuss a statement, give arguments
 *    and react to your partner
 *  - Teil 3 Gemeinsam etwas planen (about 5 min, 25 points): plan something together
 *  - speaking = 75 of 300 points
 *
 * LAYOUT: before the exam the preparation area and the part overview are separate.
 * When the exam starts all parts use ONE card that flips to the next part.
 *
 * STATUS: UI only. Examiner and partner lines are scripted placeholders.
 * The wave moves only when the microphone hears your voice. Nothing is recorded.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./TelcB2.css";

type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };

type Experience = { title: string; points: string[]; example: string; followUp: string; partnerSpeech: string };
type Discussion = {
  title: string;
  question: string;
  pro: string[];
  contra: string[];
  proLine: string;
  contraLine: string;
};
type PlanPoint = { icon: string; word: string; idea: string; reaction: string };
type Plan = { title: string; intro: string; points: PlanPoint[] };
type Content = { exp: Experience[]; disc: Discussion; position: "Pro" | "Kontra"; plan: Plan };

const EXAM_SECONDS = 960; // about 16 minutes
const PREP_SECONDS = 1200; // 20 minutes preparation time

const PARTS = [
  { label: "Teil 1", sub: "Über Erfahrungen sprechen", seconds: 360, minutes: "ca. 5 Min.", points: 25 },
  { label: "Teil 2", sub: "Diskussion", seconds: 300, minutes: "ca. 5 Min.", points: 25 },
  { label: "Teil 3", sub: "Gemeinsam planen", seconds: 300, minutes: "ca. 5 Min.", points: 25 },
  { label: "Ergebnis", sub: "Beschlussfassung", seconds: 0, minutes: "", points: 0 },
];

/* ---------- practice content (add more any time) ---------- */

const EXPERIENCE_SETS: Experience[][] = [
  [
    {
      title: "Ein Auslandsaufenthalt",
      points: ["Wann und wo?", "Warum?", "Was haben Sie erlebt?", "Was haben Sie gelernt?"],
      example: "Ich möchte über meinen Aufenthalt im Ausland sprechen. Er hat mein Leben stark verändert.",
      followUp: "Das klingt interessant. Was war für Sie am schwierigsten?",
      partnerSpeech:
        "Ich spreche über ein Ehrenamt. Ich helfe seit zwei Jahren in einem Tierheim, weil ich Tiere liebe. Dabei habe ich viel Verantwortung gelernt.",
    },
    {
      title: "Ein Ehrenamt",
      points: ["Wo und seit wann?", "Warum?", "Aufgaben", "Was bringt es Ihnen?"],
      example: "Ich möchte über meine ehrenamtliche Arbeit sprechen. Sie ist mir sehr wichtig.",
      followUp: "Wie viel Zeit nehmen Sie sich dafür? Ist das nicht anstrengend?",
      partnerSpeech:
        "Ich erzähle von einem Auslandsaufenthalt in Hamburg. Dort habe ich ein Jahr studiert und viele neue Freunde gefunden. Die Sprache zu sprechen war am Anfang schwer.",
    },
  ],
  [
    {
      title: "Mein erster Arbeitstag",
      points: ["Wo?", "Wie war die Stimmung?", "Was war schwierig?", "Was haben Sie daraus gelernt?"],
      example: "Ich spreche über meinen ersten Arbeitstag. Ich war sehr nervös, aber er war am Ende positiv.",
      followUp: "Wie haben die Kollegen reagiert? Wurden Sie gut eingearbeitet?",
      partnerSpeech:
        "Ich möchte über eine Reise sprechen, die mich verändert hat. Ich war allein in Nepal unterwegs und habe gelernt, selbstständig zu sein.",
    },
    {
      title: "Eine besondere Reise",
      points: ["Wohin und wann?", "Mit wem?", "Besondere Erlebnisse", "Was hat sich geändert?"],
      example: "Ich möchte über eine Reise erzählen, die ich nie vergessen werde.",
      followUp: "Würden Sie die Reise noch einmal machen? Warum?",
      partnerSpeech:
        "Mein Thema ist mein erster Arbeitstag. Ich war aufgeregt, aber die Kollegen waren sehr freundlich. Ich habe schnell gelernt, Fragen zu stellen.",
    },
  ],
];

const DISCUSSIONS: Discussion[] = [
  {
    title: "Handys in der Schule",
    question: "Sollen Handys im Unterricht verboten werden?",
    pro: ["Konzentration", "Weniger Mobbing", "Direkte Gespräche"],
    contra: ["Handys als Lernhilfe", "Notfälle", "Verantwortung lernen"],
    proLine: "Ich bin dafür, dass Handys im Unterricht verboten werden. Die Schüler sind sonst abgelenkt und können sich schlecht konzentrieren.",
    contraLine: "Ich sehe das anders. Handys sind auch eine Lernhilfe, zum Beispiel für Wörterbücher oder Recherchen, und Schüler müssen den richtigen Umgang lernen.",
  },
  {
    title: "Homeoffice",
    question: "Sollen alle Firmen Homeoffice anbieten?",
    pro: ["Zeitersparnis", "Bessere Work-Life-Balance", "Weniger Verkehr"],
    contra: ["Kontakt zu Kollegen", "Teamarbeit", "Zu Hause schwer zu trennen"],
    proLine: "Meiner Meinung nach sollten Firmen Homeoffice anbieten. Man spart viel Zeit und Geld, und der Verkehr wird weniger.",
    contraLine: "Da bin ich anderer Meinung. Im Büro arbeitet man besser im Team, und der persönliche Kontakt geht zu Hause verloren.",
  },
  {
    title: "Studium oder Ausbildung",
    question: "Ist ein Studium besser als eine Berufsausbildung?",
    pro: ["Bessere Karrierechancen", "Höheres Gehalt", "Breites Wissen"],
    contra: ["Praxis von Anfang an", "Eigenes Geld früh", "Gute Jobchancen"],
    proLine: "Ich finde, ein Studium ist besser. Man hat später bessere Karrierechancen und verdient meistens mehr.",
    contraLine: "Das sehe ich nicht so. In einer Ausbildung lernt man schon früh die Praxis kennen und verdient sofort eigenes Geld.",
  },
];

const PLANS: Plan[] = [
  {
    title: "Eine Firmenfeier zum Jubiläum",
    intro: "Ihre Firma feiert ihr zehnjähriges Jubiläum. Sie organisieren die Feier gemeinsam. Besprechen Sie die Punkte und einigen Sie sich.",
    points: [
      { icon: "📍", word: "Ort", idea: "Ich schlage vor, wir mieten einen Saal in der Stadt. Was halten Sie davon?", reaction: "Das wäre schön, aber ist das nicht zu teuer? Vielleicht reicht unsere Kantine." },
      { icon: "🎤", word: "Programm", idea: "Wir könnten eine kurze Rede, Musik und ein Quiz organisieren.", reaction: "Gute Idee. Ein Quiz bringt die Abteilungen zusammen." },
      { icon: "💶", word: "Budget", idea: "Wir sollten das Budget zuerst mit der Geschäftsleitung klären.", reaction: "Einverstanden. Ich frage nach, wie viel wir ausgeben dürfen." },
      { icon: "✉️", word: "Einladung", idea: "Wir verschicken die Einladung per E-Mail, mindestens vier Wochen vorher.", reaction: "Ja, und wir bitten um eine Rückmeldung bis zu einem festen Datum." },
    ],
  },
  {
    title: "Ein Workshop für neue Mitarbeiter",
    intro: "Sie planen einen Einführungsworkshop für neue Mitarbeiter. Besprechen Sie die Punkte und einigen Sie sich.",
    points: [
      { icon: "📚", word: "Inhalte", idea: "Ich denke, wir sollten die Firmenregeln und die wichtigsten Programme vorstellen.", reaction: "Ja, und auch eine Führung durch das Gebäude wäre sinnvoll." },
      { icon: "📅", word: "Termin", idea: "Wie wäre es mit dem ersten Montag im Monat?", reaction: "Montag ist ungünstig, da sind viele Besprechungen. Wie wäre Dienstag?" },
      { icon: "💻", word: "Technik", idea: "Wir brauchen einen Raum mit Beamer und gutem WLAN.", reaction: "Stimmt. Ich reserviere den großen Besprechungsraum." },
      { icon: "🥐", word: "Verpflegung", idea: "Wir bestellen Kaffee und belegte Brötchen für alle.", reaction: "Gute Idee, aber denken wir auch an vegetarische Optionen." },
    ],
  },
  {
    title: "Ein Informationsstand beim Stadtfest",
    intro: "Ihr Verein möchte sich beim Stadtfest präsentieren. Besprechen Sie die Planung und einigen Sie sich.",
    points: [
      { icon: "👥", word: "Aufgaben", idea: "Wir teilen die Schichten auf, damit niemand den ganzen Tag arbeiten muss.", reaction: "Einverstanden. Ich mache gern die Vormittagsschicht." },
      { icon: "🎁", word: "Angebot", idea: "Wir können Flyer und kleine Geschenke verteilen.", reaction: "Gut, aber Geschenke kosten Geld. Vielleicht reichen Flyer und ein Gewinnspiel." },
      { icon: "📣", word: "Werbung", idea: "Wir sollten das Ganze vorher in sozialen Medien ankündigen.", reaction: "Ja, und auch Plakate im Viertel aufhängen." },
      { icon: "🧰", word: "Material", idea: "Wir brauchen einen Tisch, zwei Pavillons und Stühle.", reaction: "Ich kann den Pavillon vom Verein mitbringen." },
    ],
  },
];

const PHRASES = [
  "Ich möchte über … berichten.",
  "Meiner Meinung nach … / Ich bin überzeugt, dass …",
  "Einerseits …, andererseits …",
  "Da bin ich anderer Meinung, weil …",
  "Das ist zwar richtig, aber …",
  "Ich schlage vor, dass wir …",
  "Lassen Sie uns einen Kompromiss finden.",
];

const CHECKLIST = [
  "Ausweis und Prüfungsunterlagen bereit",
  "Mikrofon getestet",
  "Aufgabenblätter für alle drei Teile gelesen",
  "Notizen und Argumente vorbereitet",
];

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function makeContent(): Content {
  return {
    exp: pickOne(EXPERIENCE_SETS),
    disc: pickOne(DISCUSSIONS),
    position: Math.random() < 0.5 ? "Pro" : "Kontra",
    plan: pickOne(PLANS),
  };
}

const DEFAULT_CONTENT: Content = {
  exp: EXPERIENCE_SETS[0]!,
  disc: DISCUSSIONS[0]!,
  position: "Pro",
  plan: PLANS[0]!,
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

export default function TelcB2ExamPage() {
  const [examStarted, setExamStarted] = useState(false);
  const [partIdx, setPartIdx] = useState(0); // 0 = Teil 1, 1 = Teil 2, 2 = Teil 3, 3 = Ergebnis
  const [faces, setFaces] = useState<[number, number]>([0, -1]); // which part each side of the flip card shows
  const [rotation, setRotation] = useState(0);
  const [timer, setTimer] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [round, setRound] = useState(0); // Teil 3: point 1 to 4
  const [drawn, setDrawn] = useState<number | null>(null); // Teil 1: chosen topic, Teil 3: chosen point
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
      return "Guten Tag. Zuerst lernen wir uns kurz kennen (das wird nicht bewertet). Danach Teil eins: Über Erfahrungen sprechen. Wählen Sie ein Thema und halten Sie eine kurze Präsentation.";
    if (n === 1)
      return `Teil zwei: Diskussion. Frage: „${c.disc.question}“. Sie vertreten die Position „${c.position}“. Diskutieren Sie mit Ihrem Partner.`;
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

  function prepareContent() {
    if (!preparedRef.current) {
      const fresh = makeContent();
      contentRef.current = fresh;
      setContent(fresh);
      preparedRef.current = true;
    }
  }

  function startPrep() {
    prepareContent();
    setPrepStarted(true);
    setPrepRunning(true);
  }

  function resetPrep() {
    setPrepRunning(false);
    setPrepLeft(PREP_SECONDS);
  }

  function startExam() {
    prepareContent();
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

  // Teil 1 and Teil 3: choose a card (topic or planning point)
  function drawCard(i: number) {
    if (!examStarted || drawn !== null) return;
    if (partIdx === 0) {
      if (step !== 1) return;
      const e = content.exp[i]!;
      addMessage("system", `Sie haben das Thema gewählt: „${e.title}“`);
      setDrawn(i);
    } else if (partIdx === 2) {
      if (used.includes(i)) return;
      const p = content.plan.points[i]!;
      addMessage("system", `Ihr Vorschlag: ${p.icon} ${p.word} Beispiel: „${p.idea}“`);
      setDrawn(i);
      setUsed((u) => [...u, i]);
      setStep(1);
    }
  }

  // all conversation steps of the three parts
  function nextStep() {
    if (partIdx === 0) {
      const mine = content.exp[drawn ?? 0]!;
      const other = content.exp[drawn === 0 ? 1 : 0]!;
      if (step === 0) {
        addMessage("examiner", "Guten Tag! Schön, dass Sie da sind. Woher kommen Sie, und was machen Sie beruflich?");
        flashSpeaker("examiner");
        addMessage("partner", "Hallo! Ich freue mich, Sie kennenzulernen.");
        setStep(1);
      } else if (step === 1) {
        if (drawn === null) return;
        addMessage("system", `Sie präsentieren: „${mine.example}“ Punkte: ${mine.points.join(" · ")}`);
        setStep(2);
      } else if (step === 2) {
        addMessage("partner", mine.followUp);
        flashSpeaker("partner");
        setStep(3);
      } else if (step === 3) {
        addMessage("partner", other.partnerSpeech);
        flashSpeaker("partner");
        setStep(4);
      } else if (step === 4) {
        addMessage("system", "Stellen Sie Ihrem Partner Rückfragen zu seiner Präsentation.");
        setStep(5);
      } else {
        goNext();
      }
      return;
    }
    if (partIdx === 1) {
      const d = content.disc;
      const mine = content.position === "Pro" ? d.proLine : d.contraLine;
      const theirs = content.position === "Pro" ? d.contraLine : d.proLine;
      if (step === 0) {
        addMessage("system", `Ihre Position: ${content.position}. Beispiel: „${mine}“`);
        setStep(1);
      } else if (step === 1) {
        addMessage("partner", theirs);
        flashSpeaker("partner");
        setStep(2);
      } else if (step === 2) {
        addMessage("system", "Gehen Sie auf die Argumente Ihres Partners ein und nennen Sie ein Beispiel.");
        setStep(3);
      } else if (step === 3) {
        addMessage("partner", "Das verstehe ich, aber ich bleibe dabei: Man muss auch die Nachteile sehen. Was meinen Sie dazu?");
        flashSpeaker("partner");
        setStep(4);
      } else if (step === 4) {
        addMessage("system", "Ziehen Sie ein Fazit: Worin sind Sie sich einig, worin nicht?");
        setStep(5);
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
    return `tr-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return mic.speaking ? "Spricht..." : mic.active ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Leitet die Prüfung";
  };

  const wave = (
    <div ref={waveRef} className={`tr-wave ${mic.active ? "live" : ""}`} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div key={i} className="tr-wave-bar" />
      ))}
    </div>
  );

  // ----- task sheet used in the preparation area (not clickable) -----
  function renderSheet(n: number) {
    if (n === 0) {
      return (
        <div className="tr-sheet">
          <h3 className="tr-sheet-title">Teil 1 · Über Erfahrungen sprechen</h3>
          <p className="tr-face-text">
            Wählen Sie eines der beiden Themen und bereiten Sie eine kurze Präsentation vor. Nutzen Sie die Leitpunkte.
          </p>
          <div className="tr-topics">
            {content.exp.map((e) => (
              <div key={e.title} className="tr-topic">
                <strong>{e.title}</strong>
                <ul>
                  {e.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (n === 1) {
      const args = content.position === "Pro" ? content.disc.pro : content.disc.contra;
      return (
        <div className="tr-sheet">
          <h3 className="tr-sheet-title">Teil 2 · Diskussion: {content.disc.title}</h3>
          <p className="tr-face-text">„{content.disc.question}“</p>
          <div className="tr-position">
            Ihre Position: <strong>{content.position}</strong>
          </div>
          <ul className="tr-args">
            {args.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      );
    }
    return (
      <div className="tr-sheet">
        <h3 className="tr-sheet-title">Teil 3 · {content.plan.title}</h3>
        <p className="tr-face-text">{content.plan.intro}</p>
        <div className="tr-points">
          {content.plan.points.map((p) => (
            <div key={p.word} className="tr-point">
              <span className="tr-node-icon">{p.icon}</span>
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
      const active = examStarted && partIdx === 0;
      const labels = [
        "Kennenlernen (nicht bewertet) →",
        drawn === null ? "Wählen Sie ein Thema" : "Ich präsentiere →",
        "Partner fragt nach →",
        "Partner präsentiert →",
        "Ich stelle Rückfragen →",
        "Teil abschließen →",
      ];
      return (
        <div className="tr-face-body">
          <div className="tr-face-head">
            <span className="tr-task-tag">Teil 1</span>
            <span className="tr-task-points">{PARTS[0]!.minutes} · max. 25 Punkte</span>
          </div>
          <h3 className="tr-face-title">Über Erfahrungen sprechen</h3>
          <p className="tr-face-text">
            Wählen Sie ein Thema, halten Sie eine kurze Präsentation und beantworten Sie die Fragen Ihres Partners.
            Danach hören Sie seine Präsentation und stellen Rückfragen.
          </p>

          <div className="tr-round">{step === 0 && active ? "Einander kennenlernen (ca. 1 Min., nicht bewertet)" : "Wählen Sie ein Thema"}</div>

          <div className="tr-wordcards">
            {content.exp.map((e, i) => {
              const chosen = active && drawn === i;
              const gone = active && drawn !== null && drawn !== i;
              return (
                <button
                  key={e.title}
                  type="button"
                  className={`tr-wordcard topic ${chosen ? "up" : gone ? "used" : ""}`}
                  disabled={!active || step !== 1 || drawn !== null}
                  onClick={() => drawCard(i)}
                >
                  {e.title}
                  <ul className="tr-mini">
                    {e.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <span className="tr-draw-tag">{chosen ? "Ihr Thema" : gone ? "Thema des Partners" : "Thema"}</span>
                </button>
              );
            })}
          </div>

          {active && (
            <button
              type="button"
              className="tr-next-btn"
              disabled={step === 1 && drawn === null}
              onClick={nextStep}
            >
              {labels[Math.min(step, 5)]}
            </button>
          )}
        </div>
      );
    }

    if (n === 1) {
      const active = examStarted && partIdx === 1;
      const labels = [
        "Ich eröffne die Diskussion →",
        "Partner widerspricht →",
        "Ich antworte →",
        "Partner argumentiert weiter →",
        "Gemeinsames Fazit →",
        "Teil abschließen →",
      ];
      const args = content.position === "Pro" ? content.disc.pro : content.disc.contra;
      return (
        <div className="tr-face-body">
          <div className="tr-face-head">
            <span className="tr-task-tag">Teil 2</span>
            <span className="tr-task-points">{PARTS[1]!.minutes} · max. 25 Punkte</span>
          </div>
          <h3 className="tr-face-title">Diskussion</h3>
          <p className="tr-face-text">
            Diskutieren Sie das Thema mit Ihrem Partner. Nennen Sie Argumente, reagieren Sie auf die Argumente Ihres
            Partners und ziehen Sie am Ende ein Fazit.
          </p>

          <div className="tr-round">Thema: {content.disc.title}</div>
          <blockquote className="tr-quote live">
            <span className="tr-quote-label">Diskussionsfrage</span>
            {content.disc.question}
          </blockquote>
          <div className="tr-position">
            Ihre Position: <strong>{content.position}</strong>
          </div>
          <ul className="tr-args">
            {args.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>

          <ol className="tr-steps">
            {labels.slice(0, 5).map((l, i) => (
              <li key={l} className={active && step > i ? "done" : active && step === i ? "now" : ""}>
                {l.replace(" →", "")}
              </li>
            ))}
          </ol>

          {active && (
            <button type="button" className="tr-next-btn" onClick={nextStep}>
              {labels[Math.min(step, 5)]}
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
        <div className="tr-face-body">
          <div className="tr-face-head">
            <span className="tr-task-tag">Teil 3</span>
            <span className="tr-task-points">{PARTS[2]!.minutes} · max. 25 Punkte</span>
          </div>
          <h3 className="tr-face-title">Gemeinsam etwas planen</h3>
          <p className="tr-face-text">{content.plan.intro}</p>

          <div className="tr-round">
            {content.plan.title} · Punkt {r + 1} von 4
          </div>

          <div className="tr-wordcards">
            {content.plan.points.map((p, i) => {
              const chosen = active && drawn === i;
              const gone = active && used.includes(i) && !chosen;
              return (
                <button
                  key={p.word}
                  type="button"
                  className={`tr-wordcard ${chosen ? "up" : gone ? "used" : ""}`}
                  disabled={!active || drawn !== null || gone}
                  onClick={() => drawCard(i)}
                >
                  <span className="tr-node-icon">{p.icon}</span>
                  {p.word}
                  <span className="tr-draw-tag">{chosen ? "Ihr Vorschlag" : gone ? "Besprochen" : "Punkt"}</span>
                </button>
              );
            })}
          </div>

          {active && (
            <button type="button" className="tr-next-btn" disabled={drawn === null} onClick={nextStep}>
              {labels[Math.min(step, 3)]}
            </button>
          )}
        </div>
      );
    }

    // n === 3: result
    return (
      <div className="tr-face-body">
        <div className="tr-face-head">
          <span className="tr-task-tag">Ergebnis</span>
          <span className="tr-task-points">Beschlussfassung</span>
        </div>
        <h3 className="tr-face-title">Mündliche Prüfung beendet</h3>
        <p className="tr-face-text">
          Jetzt verlassen die Kandidaten den Raum. Die Interlokutorin und der Assessor vergleichen ihre Bewertungen.
        </p>

        <div className="tr-score-list">
          <div className="tr-score-row">
            <span>Teil 1 · Über Erfahrungen sprechen</span>
            <strong>max. 25 Punkte</strong>
          </div>
          <div className="tr-score-row">
            <span>Teil 2 · Diskussion</span>
            <strong>max. 25 Punkte</strong>
          </div>
          <div className="tr-score-row">
            <span>Teil 3 · Gemeinsam planen</span>
            <strong>max. 25 Punkte</strong>
          </div>
          <div className="tr-score-row total">
            <span>Mündliche Prüfung gesamt</span>
            <strong>75 von 300 Punkten</strong>
          </div>
        </div>

        <p className="tr-modal-note">
          Practice mode: no official score is given here. The speaking part gives 75 of the 300 points of the telc B2
          exam, and the written part gives the other 225. The topics here are practice topics, not real exam sheets.
        </p>

        <div className="tr-modal-actions">
          <button type="button" className="tr-btn next" onClick={endExam}>
            Try again
          </button>
          <Link href="/exam/Mode/Telc/Stages" className="tr-btn start tr-link">
            Back to levels
          </Link>
        </div>
      </div>
    );
  }

  const visibleFace = (rotation / 180) % 2 === 0 ? 0 : 1;

  return (
    <div className="tr-shell">
      {/* HEADER */}
      <header className="tr-header">
        <div className="tr-brand">
          <div className="tr-brand-mark">B2</div>
          <div>
            <h1 className="tr-brand-title">German Practice Exam</h1>
            <p className="tr-brand-sub">telc Deutsch B2 · Mündliche Prüfung</p>
          </div>
        </div>

        <div className="tr-header-right">
          <span className="tr-level-chip">telc · CEFR B2</span>
          <span className="tr-live-chip">
            <span className={`tr-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`tr-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="tr-stepper" aria-label="Exam progress">
        <div className="tr-stepper-inner">
          {[{ label: "Prep", sub: "Vorbereitung" }, ...PARTS.map((p) => ({ label: p.label, sub: p.sub }))].map(
            (s, i, all) => {
              const state = i === stepperIdx ? "active" : examStarted && i < stepperIdx ? "done" : "";
              return (
                <div key={s.label} className={`tr-step ${state}`}>
                  <div className="tr-step-num">{state === "done" ? "✓" : i + 1}</div>
                  <div className="tr-step-label">
                    <span>{s.label}</span>
                    <span className="tr-step-sub">{s.sub}</span>
                  </div>
                  {i < all.length - 1 && <span className="tr-step-sep">/</span>}
                </div>
              );
            }
          )}
        </div>
      </nav>

      {/* ============ BEFORE THE EXAM: preparation area and part options are separate ============ */}
      {!examStarted && (
        <main className="tr-prep-grid">
          {/* LEFT: preparation area (20 minutes) */}
          <section className="tr-panel tr-panel-pad">
            <div className="tr-panel-head">
              <h2 className="tr-panel-title">Vorbereitungsbereich</h2>
              <span className="tr-task-tag">20 Min.</span>
            </div>

            <div className="tr-notice">
              <strong>telc B2:</strong> Vor dem Sprechen haben Sie 20 Minuten Vorbereitungszeit. Sie bekommen für jeden
              Teil ein Aufgabenblatt und können sich Notizen machen.
            </div>

            <div className="tr-preptimer">
              <span className={`tr-prepclock ${prepRunning && prepLeft < 120 ? "low" : ""}`}>{formatClock(prepLeft)}</span>
              <div className="tr-prepbtns">
                {!prepStarted || (!prepRunning && prepLeft === PREP_SECONDS) ? (
                  <button type="button" className="tr-btn start" onClick={startPrep}>
                    Vorbereitung starten
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tr-btn next"
                    disabled={prepLeft === 0}
                    onClick={() => setPrepRunning((r) => !r)}
                  >
                    {prepRunning ? "Pause" : "Weiter"}
                  </button>
                )}
                <button type="button" className="tr-btn" onClick={resetPrep} disabled={!prepStarted}>
                  Zurücksetzen
                </button>
              </div>
              <p className="tr-mic-hint">
                {!prepStarted
                  ? "Drücken Sie „Vorbereitung starten“, um die Aufgabenblätter zu sehen."
                  : prepLeft === 0
                    ? "Die Vorbereitungszeit ist vorbei."
                    : prepRunning
                      ? "Die Zeit läuft."
                      : "Pausiert."}
              </p>
            </div>

            <h3 className="tr-sub-title">Aufgabenblätter und Notizen</h3>
            <div className="tr-tabs">
              {["Teil 1", "Teil 2", "Teil 3"].map((t, i) => (
                <button
                  key={t}
                  type="button"
                  className={`tr-tab ${prepTab === i ? "on" : ""}`}
                  onClick={() => setPrepTab(i)}
                >
                  {t}
                </button>
              ))}
            </div>
            {prepStarted ? (
              renderSheet(prepTab)
            ) : (
              <div className="tr-sheet locked">Die Aufgabenblätter erscheinen, wenn Sie die Vorbereitung starten.</div>
            )}
            <textarea
              className="tr-notes"
              value={notes[prepTab] ?? ""}
              onChange={(e) => setNotes((n) => n.map((v, j) => (j === prepTab ? e.target.value : v)))}
              placeholder={`Notizen für Teil ${prepTab + 1}...`}
              rows={4}
            />

            <h3 className="tr-sub-title">Checkliste</h3>
            <div className="tr-checklist">
              {CHECKLIST.map((item, i) => (
                <label key={item} className={`tr-check ${checks[i] ? "done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checks[i]}
                    onChange={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <h3 className="tr-sub-title">Mikrofon testen</h3>
            <div className="tr-mictest">
              {wave}
              <button
                type="button"
                className={`tr-btn mic ${mic.active ? "on" : ""}`}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Mikrofon testen"}
              </button>
              <p className="tr-mic-hint">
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

            <h3 className="tr-sub-title">Nützliche Sätze</h3>
            <div className="tr-phrases">
              {PHRASES.map((p) => (
                <span key={p} className="tr-phrase">
                  {p}
                </span>
              ))}
            </div>
          </section>

          {/* RIGHT: part options */}
          <section className="tr-panel tr-panel-pad">
            <div className="tr-panel-head">
              <h2 className="tr-panel-title">Prüfungsteile</h2>
              <span className="tr-task-tag">telc B2</span>
            </div>

            <div className="tr-stats">
              <div className="tr-stat">
                <strong>ca. 16</strong>
                <span>Minuten</span>
              </div>
              <div className="tr-stat">
                <strong>20</strong>
                <span>Min. Vorbereitung</span>
              </div>
              <div className="tr-stat">
                <strong>2</strong>
                <span>Prüfende</span>
              </div>
              <div className="tr-stat">
                <strong>75</strong>
                <span>Punkte</span>
              </div>
            </div>

            <div className="tr-parts">
              {PARTS.slice(0, 3).map((p, i) => (
                <div key={p.label} className="tr-part-card">
                  <div className="tr-part-top">
                    <span className="tr-task-tag">{p.label}</span>
                    <span className="tr-task-points">
                      {p.minutes} · max. {p.points} Punkte
                    </span>
                  </div>
                  <h3 className="tr-part-title">
                    {i === 0 && "Über Erfahrungen sprechen"}
                    {i === 1 && "Diskussion"}
                    {i === 2 && "Gemeinsam etwas planen"}
                  </h3>
                  <p className="tr-part-text">
                    {i === 0 && "Sie wählen ein Thema, halten eine kurze Präsentation und beantworten Fragen."}
                    {i === 1 && "Sie diskutieren eine Frage, nennen Argumente und reagieren auf Ihren Partner."}
                    {i === 2 && "Sie planen gemeinsam etwas, machen Vorschläge und einigen sich."}
                  </p>
                </div>
              ))}
              <div className="tr-part-card muted">
                <div className="tr-part-top">
                  <span className="tr-task-tag">Vorher</span>
                  <span className="tr-task-points">ca. 1 Min. · nicht bewertet</span>
                </div>
                <h3 className="tr-part-title">Einander kennenlernen</h3>
                <p className="tr-part-text">Kurzes Aufwärmgespräch zu Beginn. Es wird nicht bewertet.</p>
              </div>
            </div>

            <button type="button" className="tr-btn start full big" onClick={startExam}>
              Prüfung starten
            </button>
          </section>
        </main>
      )}

      {/* ============ AFTER START: every part is on ONE card that flips ============ */}
      {examStarted && (
        <main className="tr-main">
          {/* LEFT: ROOM */}
          <section className="tr-panel tr-panel-pad">
            <div className="tr-panel-head">
              <h2 className="tr-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            </div>
            <span className="tr-status-text">{statusText}</span>

            <div className="tr-people">
              <div className={personClass("user")}>
                <div className="tr-avatar">A</div>
                <p className="tr-person-name">Sie (Kandidat A)</p>
                <p className="tr-person-state">{personState("user")}</p>
              </div>
              <div className={personClass("partner")}>
                <div className="tr-avatar">B</div>
                <p className="tr-person-name">Josh (Kandidat B)</p>
                <p className="tr-person-state">{personState("partner")}</p>
              </div>
              <div className={personClass("examiner")}>
                <div className="tr-avatar">I</div>
                <p className="tr-person-name">Frau Becker</p>
                <p className="tr-person-state">{personState("examiner")}</p>
                <p className="tr-person-role">Interlokutorin</p>
              </div>
              <div className="tr-person examiner">
                <div className="tr-avatar">As</div>
                <p className="tr-person-name">Herr Weber</p>
                <p className="tr-person-state">Hört zu und bewertet</p>
                <p className="tr-person-role">Assessor</p>
              </div>
            </div>

            {wave}

            <div className="tr-controls">
              <button
                type="button"
                className={`tr-btn mic ${mic.active ? "on" : ""}`}
                disabled={!micAllowed}
                onClick={() => (mic.active ? mic.stop() : void mic.start())}
              >
                {mic.active ? "■ Stop" : "🎙 Sprechen"}
              </button>
              <button type="button" className="tr-btn next" disabled={partIdx === 3} onClick={goNext}>
                {partIdx === 2 ? "Ergebnis →" : "Nächster Teil →"}
              </button>
              <button type="button" className="tr-btn end full" onClick={endExam}>
                End exam &#10005;
              </button>
            </div>
          </section>

          {/* MIDDLE: the flip card */}
          <section className="tr-panel tr-panel-pad tr-stage">
            <div className="tr-panel-head">
              <h2 className="tr-panel-title accent">Exam Topics</h2>
              <span className="tr-task-tag">{PARTS[partIdx]!.label}</span>
            </div>

            <div className="tr-flip">
              <div className="tr-flip-inner" style={{ transform: `rotateY(${rotation}deg)` }}>
                <div className={`tr-face front ${visibleFace === 0 ? "" : "hidden"}`}>
                  {faces[0] >= 0 && renderFace(faces[0])}
                </div>
                <div className={`tr-face back ${visibleFace === 1 ? "" : "hidden"}`}>
                  {faces[1] >= 0 && renderFace(faces[1])}
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: CONVERSATION */}
          <section className="tr-panel tr-convo">
            <div className="tr-convo-head">
              <h2 className="tr-panel-title">Live Conversation</h2>
              <span className="tr-rec">REC</span>
            </div>

            <div className="tr-convo-body">
              {messages.length === 0 ? (
                <div className="tr-empty">Start exam to begin...</div>
              ) : (
                messages.map((m) => {
                  if (m.sender === "system") {
                    return (
                      <div key={m.id} className="tr-system-msg">
                        {m.text}
                      </div>
                    );
                  }
                  const who =
                    m.sender === "user" ? "YOU" : m.sender === "examiner" ? "INTERLOKUTORIN" : "PARTNER (Josh)";
                  return (
                    <div key={m.id} className={`tr-msg ${m.sender === "user" ? "user" : ""}`}>
                      <span className="tr-msg-meta">
                        {who} &bull; {m.time}
                      </span>
                      <div className={`tr-bubble ${m.sender}`}>{m.text}</div>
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