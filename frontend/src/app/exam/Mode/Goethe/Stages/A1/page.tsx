"use client";

/**
 * A1 EXAM: Goethe-Zertifikat A1 "Start Deutsch 1", speaking module (Sprechen)
 *
 * Official structure (goethe.de):
 *  - about 15 minutes in total, each part about 5 minutes, NO preparation time
 *  - Teil 1 (max 3 points): introduce yourself with keywords, then spell
 *    one word about YOURSELF (name, town, street...) and say one number about
 *    yourself (phone, house number, postcode...)
 *  - Teil 2 (max 6 points): 2 themes. You draw a face-down card, ask your
 *    partner a question about it, the partner answers. Then the partner asks you.
 *  - Teil 3 (max 6 points): 2 rounds. You draw a face-down card, make a request,
 *    the partner reacts. Then the partner does the same.
 *  - 15 raw points, counted as 25 of 100 points in the full exam. 60 to pass.
 *  - Each task is scored full points, half points or 0 by two examiners.
 *
 * STATUS: live voice. Rachel (examiner) and Josh (partner) are real AI voices. The page uses the shared
 * hook _shared/useVoiceExam.ts (microphone, backend websocket, AI voice, transcripts, "AI thinking") and the
 * A1 exam structure lives in backend/levels/a1.ts.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useVoiceExam } from "../../../_shared/useVoiceExam";
import TeacherReport from "../../../_shared/TeacherReport";
import "./A1.css";

type A1Stage = "INTRO" | "TEIL1" | "TEIL2" | "TEIL3" | "RESULT";
type Speaker = "examiner" | "partner" | "user";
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
  spell: Target[]; // 1 word to spell
  number: Target; // 1 number to say
  themes: Theme[]; // 2 themes for Teil 2
  pictures: Picture[]; // 4 cards for Teil 3
};

const DEFAULT_CONTENT: ExamContent = {
  spell: SPELL_TARGETS.slice(0, 1),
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
    spell: shuffled(SPELL_TARGETS).slice(0, 1),
    number: pickOne(NUMBER_TARGETS),
    themes: shuffled(TEIL2_THEMES).slice(0, 2),
    pictures: shuffled(TEIL3_PICTURES).slice(0, 4),
  };
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// what the backend needs to know about this exam (it builds the AI prompts from it)
function examCtx(c: ExamContent) {
  return {
    spell: c.spell.map((t) => t.ask),
    number: c.number.ask,
    themes: c.themes.map((t) => t.name),
    pictures: c.pictures.map((p) => p.name),
    round: 0,
    card: null,
    pic: null,
  };
}

// sent together with every stage change: no card drawn yet, first round
const FRESH_ROUND = { round: 0, card: null, pic: null };

const NO_DRAW: Draw = { user: null, partner: null };

export default function A1ExamPage() {
  const [stage, setStage] = useState<A1Stage>("INTRO");
  const [examStarted, setExamStarted] = useState(false);
  const [timer, setTimer] = useState(PART_SECONDS);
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
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const goNextRef = useRef<() => void>(() => {});
  const enterStageRef = useRef<(s: A1Stage) => void>(() => {});
  const roundDoneRef = useRef<() => void>(() => {});

  // live voice: microphone, backend websocket, AI voice, transcripts
  const voice = useVoiceExam({
    level: "A1",
    stageRef,
    nextStage: (s) => STAGES[STAGES.findIndex((x) => x.key === s) + 1]?.key ?? null,
    autoAdvanceStages: ["INTRO"], // Rachel greets, then Teil 1 starts by itself
    micOffStages: ["INTRO", "RESULT"],
    onAdvance: (to) => enterStageRef.current(to as A1Stage),
    onRoundDone: () => roundDoneRef.current(),
    onResultReady: () => setShowResult(true),
  });
  const messages = voice.messages;
  const listening = voice.userSpeaking;
  const activeSpeaker = voice.activeSpeaker;

  const stageIndex = STAGES.findIndex((s) => s.key === stage);
  const stageInfo = STAGES[stageIndex]!;

  function resetCards() {
    setThemeIndex(0);
    setDraw2(NO_DRAW);
    setRound3(0);
    setDraw3(NO_DRAW);
    setUsed3([]);
  }

  // move to another part: the backend gets the new part and the AI speaks its opening line
  function enterStage(next: A1Stage) {
    stageRef.current = next;
    setStage(next);
    resetCards();
    voice.addMessage("system", `--- ${next} ---`);
    voice.changeStage(next, FRESH_ROUND);
  }

  function goNext() {
    const idx = STAGES.findIndex((s) => s.key === stageRef.current);
    const nxt = STAGES[idx + 1];
    if (nxt) enterStage(nxt.key);
  }

  enterStageRef.current = enterStage;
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

  // if the final scores never arrive (network problem), show the result window anyway
  useEffect(() => {
    if (!examStarted || stage !== "RESULT") return;
    const id = setTimeout(() => setShowResult(true), 30000);
    return () => clearTimeout(id);
  }, [examStarted, stage]);

  function startExam() {
    const fresh = makeContent();
    contentRef.current = fresh;
    setContent(fresh);
    setShowResult(false);
    resetCards();
    setExamStarted(true);
    stageRef.current = "INTRO";
    setStage("INTRO");
    void voice.start("INTRO", examCtx(fresh));
    voice.addMessage("system", "--- INTRO ---");
  }

  function endExam() {
    voice.stop();
    stageRef.current = "INTRO";
    setStage("INTRO");
    setExamStarted(false);
    setShowResult(false);
    resetCards();
    setTimer(PART_SECONDS);
  }

  /* ----- Teil 2: draw a face-down card ----- */

  function drawTeil2(index: number) {
    if (!examStarted || stage !== "TEIL2" || draw2.user !== null || voice.isAiBusy) return;
    const theme = content.themes[themeIndex]!;
    const partnerIndex = pickOne(theme.cards.map((_, i) => i).filter((i) => i !== index));
    setDraw2({ user: index, partner: partnerIndex });
    voice.addMessage("system", `--- Ihre Karte: ${theme.cards[index]} ---`);
    // Josh says his card and asks the student to start; the student's question and Josh's answers are live
    voice.sendContext({ card: { user: theme.cards[index], partner: theme.cards[partnerIndex] }, round: themeIndex }, { speak: true });
  }

  function nextTheme() {
    const next = themeIndex + 1;
    const theme = content.themes[next];
    if (!theme || draw2.user === null) return;
    setThemeIndex(next);
    setDraw2(NO_DRAW);
    voice.addMessage("system", `--- Thema ${next + 1} ---`);
    // Rachel announces the second theme
    voice.sendContext({ round: next, card: null }, { newRound: true, speak: true });
  }

  /* ----- Teil 3: draw a face-down picture card ----- */

  function drawTeil3(index: number) {
    if (!examStarted || stage !== "TEIL3" || draw3.user !== null || used3.includes(index) || voice.isAiBusy) return;
    const free = content.pictures.map((_, i) => i).filter((i) => i !== index && !used3.includes(i));
    const partnerIndex = pickOne(free);
    const mine = content.pictures[index]!;
    setDraw3({ user: index, partner: partnerIndex });
    voice.addMessage("system", `--- Ihre Karte: ${mine.name} ---`);
    // Josh listens; the student's request, Josh's reaction and Josh's own request are live
    voice.sendContext({ pic: { user: mine.name, partner: content.pictures[partnerIndex]!.name }, round: round3 }, { speak: true });
  }

  function nextRequest() {
    if (round3 >= 1 || draw3.user === null || draw3.partner === null) return;
    setUsed3((prev) => [...prev, draw3.user!, draw3.partner!]);
    setDraw3(NO_DRAW);
    setRound3(1);
    voice.addMessage("system", "--- Bitte 2 von 2 ---");
    // Rachel asks for the second card
    voice.sendContext({ round: 1, pic: null }, { newRound: true, speak: true });
  }

  // the backend says one round is finished (both asked and answered): start the next round by itself
  roundDoneRef.current = () => {
    if (stageRef.current === "TEIL2") nextTheme();
    else if (stageRef.current === "TEIL3") nextRequest();
  };

  const micAllowed = examStarted && (stage === "TEIL1" || stage === "TEIL2" || stage === "TEIL3");
  const isLive = examStarted && stage !== "RESULT";

  let statusText = "Press Start Exam";
  if (examStarted) {
    if (stage === "INTRO") statusText = voice.isAiBusy && !voice.isSpeaking ? "KI denkt nach..." : "Nur Zuhören";
    else if (stage === "RESULT") statusText = voice.scores || showResult ? "Prüfung beendet" : "Auswertung läuft...";
    else if (voice.isAiBusy) statusText = voice.isSpeaking ? "Zuhören..." : "KI denkt nach...";
    else if (voice.muted) statusText = "Mikrofon stumm";
    else if (stage === "TEIL2" && draw2.user === null) statusText = "Bitte ziehen Sie eine Karte";
    else if (stage === "TEIL3" && draw3.user === null) statusText = "Bitte ziehen Sie eine Karte";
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
  const canDraw2 = examStarted && stage === "TEIL2" && draw2.user === null && !voice.isAiBusy;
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
                  onClick={() => voice.setMicMuted(!voice.muted)}
                >
                  {voice.muted ? "🔇 Stumm" : "🎙 Mikrofon an"}
                </button>
                <button type="button" className="a1-btn next" disabled={stage === "RESULT" || voice.isAiBusy} onClick={goNext}>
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
                const canDraw = examStarted && stage === "TEIL3" && draw3.user === null && !isUsed && !voice.isAiBusy;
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

            {voice.scores ? (
              <>
                <div className="a1-score-list">
                  {voice.scores.official ? (
                    <>
                      {voice.scores.official.parts.map((p) => (
                        <div key={p.key} className="a1-score-row">
                          <span>{p.label}</span>
                          <strong>
                            {p.points} / {p.max}
                          </strong>
                        </div>
                      ))}
                      <div className="a1-score-row">
                        <span>Sprechen gesamt</span>
                        <strong>
                          {voice.scores.official.total} / {voice.scores.official.max}
                        </strong>
                      </div>
                      {voice.scores.official.scaled && (
                        <div className="a1-score-row">
                          <span>{voice.scores.official.scaled.label}</span>
                          <strong>
                            ≈ {voice.scores.official.scaled.value} / {voice.scores.official.scaled.max} von 100
                          </strong>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="a1-score-row">
                      <span>Gesamt</span>
                      <strong>{voice.scores.overall} / 40</strong>
                    </div>
                  )}
                </div>
                {voice.scores.report ? <TeacherReport scores={voice.scores} /> : <p className="a1-modal-note">{voice.scores.feedback}</p>}
              </>
            ) : (
              <p className="a1-modal-note">The AI examiner could not create a score this time. Please try the exam again.</p>
            )}
            <p className="a1-modal-note">
              This is an AI estimate for practice. In the real exam, two examiners score each task (full points, half
              points or 0) and the scores are averaged. Teil 1 is worth 3 points, Teil 2 and Teil 3 are worth 6 points
              each. The 15 speaking points count as 25 of 100 total points, and 60 points are needed to pass the
              whole exam.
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