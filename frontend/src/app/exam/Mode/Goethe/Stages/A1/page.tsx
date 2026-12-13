"use client";

/**
 * A1 EXAM: Goethe-Zertifikat A1 "Start Deutsch 1", speaking module (Sprechen)
 *
 * Official structure (goethe.de):
 *  - about 15 minutes in total, each part about 5 minutes, NO preparation time
 *  - Teil 1 (max 3 points): introduce yourself with keywords, then spell
 *    details about YOURSELF (name, town, street...) and say numbers about
 *    yourself (phone, house number, postcode...)
 *  - Teil 2 (max 6 points): 2 themes. You draw a face-down card, ask your
 *    partner a question about it, the partner answers. Then the partner asks you.
 *  - Teil 3 (max 6 points): 2 rounds. You draw a face-down card, make a request,
 *    the partner reacts. Then the partner does the same.
 *  - 15 raw points, counted as 25 of 100 points in the full exam. 60 to pass.
 *  - Each task is scored full points, half points or 0 by two examiners.
 *
 * STATUS: UI only. The examiner and partner lines are scripted placeholders.
 * The mic button only changes the screen. The next step is to connect this page
 * to the backend websocket (same way as the B2 page) with A1 prompts.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./A1.css";

type A1Stage = "INTRO" | "TEIL1" | "TEIL2" | "TEIL3" | "RESULT";
type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };
type Draw = { user: number | null; partner: number | null };

const PART_SECONDS = 300; // about 5 minutes per part
const TOTAL_SECONDS = 900; // about 15 minutes in total

const STAGES: { key: A1Stage; label: string; sub: string; seconds: number }[] = [
  { key: "INTRO", label: "Intro", sub: "Begrüßung", seconds: 0 }, // greeting is not timed
  { key: "TEIL1", label: "Teil 1", sub: "Sich vorstellen", seconds: PART_SECONDS },
  { key: "TEIL2", label: "Teil 2", sub: "Fragen & Antworten", seconds: PART_SECONDS },
  { key: "TEIL3", label: "Teil 3", sub: "Bitten & Reagieren", seconds: PART_SECONDS },
  { key: "RESULT", label: "Ergebnis", sub: "Bewertung", seconds: 0 },
];

/* ---------- content pools (add more items any time) ---------- */

// Teil 1: keywords shown to everybody, with the start of each sentence
const TEIL1_KEYWORDS = [
  { word: "Name", hint: "Mein Name ist …" },
  { word: "Alter", hint: "Ich bin … Jahre alt." },
  { word: "Land", hint: "Ich komme aus …" },
  { word: "Wohnort", hint: "Ich lebe in …" },
  { word: "Sprachen", hint: "Ich spreche …" },
  { word: "Beruf", hint: "Ich bin … von Beruf." },
  { word: "Hobby", hint: "Mein Hobby ist …" },
];

// Teil 1: the examiner asks you to spell and say numbers about YOURSELF
type Target = { label: string; ask: string };
const SPELL_TARGETS: Target[] = [
  { label: "Vorname", ask: "Ihren Vornamen" },
  { label: "Familienname", ask: "Ihren Familiennamen" },
  { label: "Wohnort", ask: "Ihren Wohnort" },
  { label: "Straße", ask: "Ihre Straße" },
  { label: "Herkunftsland", ask: "Ihr Herkunftsland" },
];
const NUMBER_TARGETS: Target[] = [
  { label: "Telefonnummer", ask: "Ihre Telefonnummer" },
  { label: "Handynummer", ask: "Ihre Handynummer" },
  { label: "Hausnummer", ask: "Ihre Hausnummer" },
  { label: "Postleitzahl", ask: "Ihre Postleitzahl" },
];

// Teil 2: every exam uses 2 themes. Each theme has face-down cards.
type Theme = { name: string; cards: string[] };
const TEIL2_THEMES: Theme[] = [
  { name: "Wochenende", cards: ["Frühstück", "Sport", "Familie", "Ausflug", "Bücher", "Freunde"] },
  { name: "Schule", cards: ["Freunde", "Lehrer", "Computer", "Sprachen", "Essen", "Hausaufgaben"] },
  { name: "Einkaufen", cards: ["Supermarkt", "Obst", "Brot", "Geld", "Preis", "Tasche"] },
  { name: "Essen und Trinken", cards: ["Frühstück", "Obst", "Lieblingsessen", "Restaurant", "Wasser", "Preis"] },
];

// Teil 3: picture cards for requests (4 cards, 2 rounds)
type Picture = { emoji: string; name: string };
const TEIL3_PICTURES: Picture[] = [
  { emoji: "🪟", name: "Fenster" },
  { emoji: "🧂", name: "Salz" },
  { emoji: "📱", name: "Telefon" },
  { emoji: "✏️", name: "Stift" },
  { emoji: "💧", name: "Wasser" },
  { emoji: "🚪", name: "Tür" },
  { emoji: "📖", name: "Buch" },
  { emoji: "💡", name: "Licht" },
];

type ExamContent = {
  spell: Target[]; // 2 things to spell
  number: Target; // 1 number to say
  themes: Theme[]; // 2 themes for Teil 2
  pictures: Picture[]; // 4 cards for Teil 3
};

const DEFAULT_CONTENT: ExamContent = {
  spell: SPELL_TARGETS.slice(0, 2),
  number: NUMBER_TARGETS[0]!,
  themes: TEIL2_THEMES.slice(0, 2),
  pictures: TEIL3_PICTURES.slice(0, 4),
};

function pickOne<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function shuffled<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// new cards for every exam
function makeContent(): ExamContent {
  return {
    spell: shuffled(SPELL_TARGETS).slice(0, 2),
    number: pickOne(NUMBER_TARGETS),
    themes: shuffled(TEIL2_THEMES).slice(0, 2),
    pictures: shuffled(TEIL3_PICTURES).slice(0, 4),
  };
}

/* ---------- scripted lines (placeholder until the backend is connected) ---------- */

function scriptFor(stage: A1Stage, content: ExamContent): { sender: "examiner" | "partner"; text: string }[] {
  switch (stage) {
    case "INTRO":
      return [
        {
          sender: "examiner",
          text: "Guten Tag und herzlich willkommen zur Sprechprüfung A1. Ich bin Rachel, Ihre Prüferin. Das ist Josh, Ihr Partner. Die Prüfung hat drei Teile und dauert ungefähr fünfzehn Minuten. Es gibt keine Vorbereitungszeit.",
        },
        { sender: "partner", text: "Hallo! Schön, dich kennenzulernen." },
      ];
    case "TEIL1":
      return [
        {
          sender: "examiner",
          text: "Teil eins: Bitte stellen Sie sich vor. Benutzen Sie die Stichwörter. Zum Beispiel: „Als Erstes stelle ich mich vor. Mein Name ist …“",
        },
        {
          sender: "examiner",
          text: `Danach buchstabieren Sie bitte ${content.spell.map((s) => s.ask).join(" und ")}. Und nennen Sie bitte ${content.number.ask}.`,
        },
      ];
    case "TEIL2":
      return [
        {
          sender: "examiner",
          text: `Teil zwei: Wir sprechen über zwei Themen. Das erste Thema ist „${content.themes[0]!.name}“. Ziehen Sie eine Karte und stellen Sie Ihrem Partner eine Frage dazu. Er antwortet. Danach fragt er Sie.`,
        },
      ];
    case "TEIL3":
      return [
        {
          sender: "examiner",
          text: "Teil drei: Sie ziehen zwei Karten, eine pro Runde. Formulieren Sie zu jeder Karte eine Bitte. Ihr Partner reagiert darauf. Danach tauschen Sie.",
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

const NO_DRAW: Draw = { user: null, partner: null };

export default function A1ExamPage() {
  const [stage, setStage] = useState<A1Stage>("INTRO");
  const [examStarted, setExamStarted] = useState(false);
  const [timer, setTimer] = useState(PART_SECONDS);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [listening, setListening] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<ExamContent>(DEFAULT_CONTENT);
  const [showResult, setShowResult] = useState(false);

  // Teil 2: which theme (0 or 1) and which cards were drawn
  const [themeIndex, setThemeIndex] = useState(0);
  const [draw2, setDraw2] = useState<Draw>(NO_DRAW);

  // Teil 3: which round (0 or 1), the cards drawn now, and cards used in round 1
  const [round3, setRound3] = useState(0);
  const [draw3, setDraw3] = useState<Draw>(NO_DRAW);
  const [used3, setUsed3] = useState<number[]>([]);

  const stageRef = useRef<A1Stage>("INTRO");
  const contentRef = useRef<ExamContent>(DEFAULT_CONTENT);
  const messageIdRef = useRef(0);
  const speakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const goNextRef = useRef<() => void>(() => {});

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
    (next: A1Stage) => {
      stageRef.current = next;
      setStage(next);
      setListening(false);
      addMessage("system", `--- ${next} ---`);
      const lines = scriptFor(next, contentRef.current);
      for (const line of lines) addMessage(line.sender, line.text);
      const last = lines[lines.length - 1];
      if (last) flashSpeaker(last.sender);
      if (next === "RESULT") setShowResult(true);
    },
    [addMessage, flashSpeaker]
  );

  const goNext = useCallback(() => {
    const idx = STAGES.findIndex((s) => s.key === stageRef.current);
    const nxt = STAGES[idx + 1];
    if (nxt) enterStage(nxt.key);
  }, [enterStage]);

  goNextRef.current = goNext;

  // countdown for the current part; moves on by itself when time is up
  // (the greeting is not timed, you press the button to start Teil 1)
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

  function resetCards() {
    setThemeIndex(0);
    setDraw2(NO_DRAW);
    setRound3(0);
    setDraw3(NO_DRAW);
    setUsed3([]);
  }

  function startExam() {
    const fresh = makeContent();
    contentRef.current = fresh;
    setContent(fresh);
    setMessages([]);
    setShowResult(false);
    resetCards();
    setExamStarted(true);
    enterStage("INTRO");
  }

  function endExam() {
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    stageRef.current = "INTRO";
    setStage("INTRO");
    setExamStarted(false);
    setListening(false);
    setActiveSpeaker(null);
    setShowResult(false);
    setMessages([]);
    resetCards();
    setTimer(PART_SECONDS);
  }

  /* ----- Teil 2: draw a face-down card ----- */

  function drawTeil2(index: number) {
    if (!examStarted || stage !== "TEIL2" || draw2.user !== null) return;
    const theme = content.themes[themeIndex]!;
    const partnerIndex = pickOne(theme.cards.map((_, i) => i).filter((i) => i !== index));
    setDraw2({ user: index, partner: partnerIndex });
    addMessage("system", `--- Ihre Karte: ${theme.cards[index]} ---`);
    addMessage("partner", `Meine Karte ist „${theme.cards[partnerIndex]}“. Bitte stellen Sie zuerst Ihre Frage.`);
    flashSpeaker("partner");
  }

  function nextTheme() {
    const next = themeIndex + 1;
    const theme = content.themes[next];
    if (!theme || draw2.user === null) return;
    setThemeIndex(next);
    setDraw2(NO_DRAW);
    addMessage("system", `--- Thema ${next + 1} ---`);
    addMessage("examiner", `Das zweite Thema ist „${theme.name}“. Bitte ziehen Sie eine Karte.`);
    flashSpeaker("examiner");
  }

  /* ----- Teil 3: draw a face-down picture card ----- */

  function drawTeil3(index: number) {
    if (!examStarted || stage !== "TEIL3" || draw3.user !== null || used3.includes(index)) return;
    const free = content.pictures.map((_, i) => i).filter((i) => i !== index && !used3.includes(i));
    const partnerIndex = pickOne(free);
    const mine = content.pictures[index]!;
    setDraw3({ user: index, partner: partnerIndex });
    addMessage("system", `--- Ihre Karte: ${mine.name} ---`);
    addMessage("partner", `Ich höre zu. Bitte formulieren Sie Ihre Bitte zu „${mine.name}“.`);
    flashSpeaker("partner");
  }

  function nextRequest() {
    if (round3 >= 1 || draw3.user === null || draw3.partner === null) return;
    setUsed3((prev) => [...prev, draw3.user!, draw3.partner!]);
    setDraw3(NO_DRAW);
    setRound3(1);
    addMessage("system", "--- Bitte 2 von 2 ---");
    addMessage("examiner", "Bitte ziehen Sie Ihre zweite Karte.");
    flashSpeaker("examiner");
  }

  const micAllowed = examStarted && (stage === "TEIL1" || stage === "TEIL2" || stage === "TEIL3");
  const isLive = examStarted && stage !== "RESULT";

  let statusText = "Press Start Exam";
  if (examStarted) {
    if (stage === "INTRO") statusText = "Nur Zuhören";
    else if (stage === "RESULT") statusText = "Prüfung beendet";
    else statusText = listening ? "Sie sprechen... 🎤" : "Bereit. Bitte sprechen Sie.";
  }

  // the greeting is not timed: show the full exam length until Teil 1 starts
  let timerText = formatClock(timer);
  if (!examStarted || stage === "INTRO") timerText = formatClock(TOTAL_SECONDS);
  if (stage === "RESULT") timerText = formatClock(0);
  const timerLow = examStarted && stageInfo.seconds > 0 && timer > 0 && timer < 60;

  const personClass = (who: Speaker) => {
    const speaking = activeSpeaker === who || (who === "user" && listening);
    return `a1-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return listening ? "Spricht..." : micAllowed ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Beobachtet & bewertet";
  };

  const theme = content.themes[themeIndex]!;
  const canDraw2 = examStarted && stage === "TEIL2" && draw2.user === null;
  const showNextTheme = examStarted && stage === "TEIL2" && themeIndex === 0 && draw2.user !== null;
  const showNextRequest = examStarted && stage === "TEIL3" && round3 === 0 && draw3.user !== null;

  return (
    <div className="a1-shell">
      {/* HEADER */}
      <header className="a1-header">
        <div className="a1-brand">
          <div className="a1-brand-mark">A1</div>
          <div>
            <h1 className="a1-brand-title">German Practice Exam</h1>
            <p className="a1-brand-sub">Start Deutsch 1 · Sprechen</p>
          </div>
        </div>

        <div className="a1-header-right">
          <span className="a1-level-chip">CEFR A1</span>
          <span className="a1-live-chip">
            <span className={`a1-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`a1-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="a1-stepper" aria-label="Exam progress">
        <div className="a1-stepper-inner">
          {STAGES.map((s, i) => {
            const state = i === stageIndex ? "active" : examStarted && i < stageIndex ? "done" : "";
            return (
              <div key={s.key} className={`a1-step ${state}`}>
                <div className="a1-step-num">{state === "done" ? "✓" : i + 1}</div>
                <div className="a1-step-label">
                  <span>{s.label}</span>
                  <span className="a1-step-sub">{s.sub}</span>
                </div>
                {i < STAGES.length - 1 && <span className="a1-step-sep">/</span>}
              </div>
            );
          })}
        </div>
      </nav>

      <main className="a1-main">
        {/* LEFT: ROOM */}
        <section className="a1-panel a1-panel-pad">
          <div className="a1-panel-head">
            <h2 className="a1-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            <span className="a1-status-text">{statusText}</span>
          </div>

          <div className="a1-people">
            <div className={personClass("user")}>
              <div className="a1-avatar">ME</div>
              <p className="a1-person-name">Sie (Kandidat A)</p>
              <p className="a1-person-state">{personState("user")}</p>
            </div>

            <div className={personClass("partner")}>
              <div className="a1-avatar">B</div>
              <p className="a1-person-name">Josh (Kandidat B)</p>
              <p className="a1-person-state">{personState("partner")}</p>
            </div>

            <div className={personClass("examiner")}>
              <div className="a1-avatar">Prüfer</div>
              <p className="a1-person-name">Rachel (Prüferin)</p>
              <p className="a1-person-state">{personState("examiner")}</p>
            </div>
          </div>

          <div className={`a1-wave ${listening ? "live" : ""}`} aria-hidden="true">
            {Array.from({ length: 28 }).map((_, i) => (
              <div key={i} className="a1-wave-bar" style={{ animationDelay: `${(i % 7) * 0.09}s` }} />
            ))}
          </div>

          <div className="a1-controls">
            {!examStarted ? (
              <button type="button" className="a1-btn start full" onClick={startExam}>
                Start Exam
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`a1-btn mic ${listening ? "on" : ""}`}
                  disabled={!micAllowed}
                  onClick={() => setListening((v) => !v)}
                >
                  {listening ? "■ Stop" : "🎙 Sprechen"}
                </button>
                <button type="button" className="a1-btn next" disabled={stage === "RESULT"} onClick={goNext}>
                  {stage === "INTRO" ? "Teil 1 starten →" : "Next part →"}
                </button>
                <button type="button" className="a1-btn end full" onClick={endExam}>
                  End exam &#10005;
                </button>
              </>
            )}
          </div>
        </section>

        {/* MIDDLE: TASK CARDS */}
        <section className="a1-panel a1-panel-pad a1-cards">
          <div className="a1-panel-head" style={{ marginBottom: 0, borderBottom: "none", paddingBottom: 0 }}>
            <h2 className="a1-panel-title accent">Exam Topics</h2>
            <span className="a1-task-tag">A1</span>
          </div>

          {/* TEIL 1 */}
          <div className={`a1-task ${stage === "TEIL1" ? "active" : ""}`}>
            <div className="a1-task-head">
              <span className="a1-task-tag">Teil 1</span>
              {stage === "TEIL1" ? <span className="a1-task-live">AKTIV</span> : <span className="a1-task-points">max. 3 Punkte</span>}
            </div>
            <h3 className="a1-task-title">Sich vorstellen</h3>
            <p className="a1-task-text">
              Stellen Sie sich mit den Stichwörtern vor. Danach fragt die Prüferin nach Ihren eigenen Angaben: Sie
              buchstabieren und nennen eine Zahl.
            </p>
            <div className="a1-keywords">
              {TEIL1_KEYWORDS.map((k) => (
                <div key={k.word} className="a1-keyword">
                  {k.word}
                  <small>{k.hint}</small>
                </div>
              ))}
            </div>
            <div className="a1-challenge">
              <div className="a1-challenge-box">
                <span className="a1-challenge-label">Buchstabieren</span>
                <span className="a1-challenge-value small">{content.spell.map((s) => s.label).join(" + ")}</span>
              </div>
              <div className="a1-challenge-box">
                <span className="a1-challenge-label">Zahl nennen</span>
                <span className="a1-challenge-value small">{content.number.label}</span>
              </div>
            </div>
          </div>

          {/* TEIL 2 */}
          <div className={`a1-task ${stage === "TEIL2" ? "active" : ""}`}>
            <div className="a1-task-head">
              <span className="a1-task-tag">Teil 2</span>
              {stage === "TEIL2" ? <span className="a1-task-live">AKTIV</span> : <span className="a1-task-points">max. 6 Punkte</span>}
            </div>
            <h3 className="a1-task-title">
              Thema {themeIndex + 1} von 2: {theme.name}
            </h3>
            <p className="a1-task-text">
              Ziehen Sie eine verdeckte Karte. Stellen Sie Ihrem Partner eine Frage dazu. Er antwortet. Dann fragt er Sie.
            </p>
            <div className="a1-wordcards">
              {theme.cards.map((w, i) => {
                const isUser = draw2.user === i;
                const isPartner = draw2.partner === i;
                const cls = isUser ? "up" : isPartner ? "partner" : "down";
                return (
                  <button
                    key={w}
                    type="button"
                    className={`a1-wordcard a1-draw ${cls}`}
                    disabled={!canDraw2}
                    onClick={() => drawTeil2(i)}
                    aria-label={isUser || isPartner ? w : "Karte ziehen"}
                  >
                    {isUser || isPartner ? w : "?"}
                    {isUser && <span className="a1-draw-tag">Sie</span>}
                    {isPartner && <span className="a1-draw-tag">Josh</span>}
                  </button>
                );
              })}
            </div>
            {showNextTheme && (
              <button type="button" className="a1-next-btn" onClick={nextTheme}>
                Nächstes Thema &rarr;
              </button>
            )}
          </div>

          {/* TEIL 3 */}
          <div className={`a1-task ${stage === "TEIL3" ? "active" : ""}`}>
            <div className="a1-task-head">
              <span className="a1-task-tag">Teil 3</span>
              {stage === "TEIL3" ? <span className="a1-task-live">AKTIV</span> : <span className="a1-task-points">max. 6 Punkte</span>}
            </div>
            <h3 className="a1-task-title">Bitte {round3 + 1} von 2: Bitten formulieren</h3>
            <p className="a1-task-text">
              Ziehen Sie eine verdeckte Bildkarte. Formulieren Sie eine Bitte. Ihr Partner reagiert darauf. Dann tauschen Sie.
            </p>
            <div className="a1-picturecards">
              {content.pictures.map((p, i) => {
                const isUser = draw3.user === i;
                const isPartner = draw3.partner === i;
                const isUsed = used3.includes(i);
                const faceUp = isUser || isPartner || isUsed;
                const cls = isUsed ? "used" : isUser ? "up" : isPartner ? "partner" : "down";
                const canDraw = examStarted && stage === "TEIL3" && draw3.user === null && !isUsed;
                return (
                  <button
                    key={p.name}
                    type="button"
                    className={`a1-picturecard a1-draw ${cls}`}
                    disabled={!canDraw}
                    onClick={() => drawTeil3(i)}
                    aria-label={faceUp ? p.name : "Karte ziehen"}
                  >
                    {faceUp ? (
                      <>
                        <span className="a1-picture-emoji">{p.emoji}</span>
                        <span className="a1-picture-name">{p.name}</span>
                        {isUser && <span className="a1-draw-tag">Sie</span>}
                        {isPartner && <span className="a1-draw-tag">Josh</span>}
                      </>
                    ) : (
                      <span className="a1-picture-emoji">?</span>
                    )}
                  </button>
                );
              })}
            </div>
            {showNextRequest && (
              <button type="button" className="a1-next-btn" onClick={nextRequest}>
                Nächste Bitte &rarr;
              </button>
            )}
          </div>
        </section>

        {/* RIGHT: CONVERSATION */}
        <section className="a1-panel a1-convo">
          <div className="a1-convo-head">
            <h2 className="a1-panel-title">Live Conversation</h2>
            <span className="a1-rec">REC</span>
          </div>

          <div className="a1-convo-body">
            {messages.length === 0 ? (
              <div className="a1-empty">Start exam to begin...</div>
            ) : (
              messages.map((m) => {
                if (m.sender === "system") {
                  return (
                    <div key={m.id} className="a1-system-msg">
                      {m.text}
                    </div>
                  );
                }
                const who = m.sender === "user" ? "YOU" : m.sender === "examiner" ? "EXAMINER (Rachel)" : "PARTNER (Josh)";
                return (
                  <div key={m.id} className={`a1-msg ${m.sender === "user" ? "user" : ""}`}>
                    <span className="a1-msg-meta">
                      {who} &bull; {m.time}
                    </span>
                    <div className={`a1-bubble ${m.sender}`}>{m.text}</div>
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
        <div className="a1-backdrop">
          <div className="a1-modal">
            <h2 className="a1-modal-title">A1 Practice Exam Result</h2>
            <p className="a1-modal-sub">Sprechen &bull; AI Evaluation Estimate</p>

            <div className="a1-score-list">
              <div className="a1-score-row">
                <span>Teil 1 · Sich vorstellen</span>
                <strong>— / 3</strong>
              </div>
              <div className="a1-score-row">
                <span>Teil 2 · Fragen &amp; Antworten</span>
                <strong>— / 6</strong>
              </div>
              <div className="a1-score-row">
                <span>Teil 3 · Bitten &amp; Reagieren</span>
                <strong>— / 6</strong>
              </div>
              <div className="a1-score-row">
                <span>Gesamt</span>
                <strong>— / 15</strong>
              </div>
            </div>

            <p className="a1-modal-note">
              Scores will appear here once the AI examiner is connected. In the real exam, two examiners score each task
              (full points, half points or 0) and the scores are averaged. The 15 speaking points count as 25 of 100 total
              points, and 60 points are needed to pass.
            </p>

            <div className="a1-modal-actions">
              <button type="button" className="a1-btn next" onClick={() => setShowResult(false)}>
                Schließen
              </button>
              <Link href="/exam/Mode/Goethe/Stages" className="a1-btn start" style={{ textDecoration: "none", display: "inline-block" }}>
                Back to levels
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}