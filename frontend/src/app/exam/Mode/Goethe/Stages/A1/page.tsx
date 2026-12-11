"use client";

/**
 * A1 EXAM — Goethe-Zertifikat A1: Start Deutsch 1, speaking module (Sprechen)
 *
 * Real exam format (goethe.de):
 *  - about 15 minutes in total, no preparation time, up to 4 candidates, 2 examiners
 *  - Teil 1 (max 3 pts): introduce yourself with keywords, spell a word, say a number
 *  - Teil 2 (max 6 pts): draw a word card, ask a question about the theme, partner answers
 *  - Teil 3 (max 6 pts): draw a picture card, make a request, partner reacts
 *  - 15 raw points, weighted to 25 of 100 overall points. Pass mark is 60% overall.
 *
 * STATUS: UI only. The examiner lines below are scripted placeholders.
 * The mic button only changes the screen. The next step is to connect this page
 * to the backend websocket (same way as the B2 page) with A1 prompts.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./A1.css";

type A1Stage = "INTRO" | "TEIL1" | "TEIL2" | "TEIL3" | "RESULT";
type Speaker = "examiner" | "partner" | "user";
type ChatMessage = { id: number; sender: Speaker | "system"; text: string; time: string };

const STAGES: { key: A1Stage; label: string; sub: string; seconds: number }[] = [
  { key: "INTRO", label: "Intro", sub: "Begrüßung", seconds: 60 },
  { key: "TEIL1", label: "Teil 1", sub: "Sich vorstellen", seconds: 300 },
  { key: "TEIL2", label: "Teil 2", sub: "Fragen & Antworten", seconds: 300 },
  { key: "TEIL3", label: "Teil 3", sub: "Bitten", seconds: 300 },
  { key: "RESULT", label: "Ergebnis", sub: "Bewertung", seconds: 0 },
];

/* ---------- content pools (add more items any time) ---------- */

const TEIL1_KEYWORDS = [
  { word: "Name", hint: "Wie heißen Sie?" },
  { word: "Alter", hint: "Wie alt sind Sie?" },
  { word: "Land", hint: "Woher kommen Sie?" },
  { word: "Wohnort", hint: "Wo wohnen Sie?" },
  { word: "Sprachen", hint: "Welche Sprachen sprechen Sie?" },
  { word: "Beruf", hint: "Was sind Sie von Beruf?" },
  { word: "Hobby", hint: "Was machen Sie gern?" },
];

const SPELL_WORDS = ["Bahnhof", "Schule", "Familie", "Kaffee", "Straße", "Wasser", "Apfel", "Müller"];
const NUMBERS = ["17", "24", "38", "45", "52", "63", "79", "86", "93", "105"];

type Theme = { name: string; words: string[] };
const TEIL2_THEMES: Theme[] = [
  { name: "Essen und Trinken", words: ["Frühstück", "Obst", "Lieblingsessen", "Restaurant", "Wasser", "Preis"] },
  { name: "Wohnen", words: ["Wohnung", "Zimmer", "Miete", "Küche", "Nachbar", "Stadt"] },
  { name: "Freizeit", words: ["Sport", "Musik", "Wochenende", "Film", "Freunde", "Uhrzeit"] },
  { name: "Arbeit und Beruf", words: ["Arbeit", "Chef", "Kollege", "Uhrzeit", "Telefon", "Urlaub"] },
];

type Picture = { emoji: string; name: string; example: string };
const TEIL3_PICTURES: Picture[] = [
  { emoji: "🪟", name: "Fenster", example: "Machen Sie bitte das Fenster auf?" },
  { emoji: "🧂", name: "Salz", example: "Geben Sie mir bitte das Salz?" },
  { emoji: "📱", name: "Telefon", example: "Kann ich bitte Ihr Telefon benutzen?" },
  { emoji: "✏️", name: "Stift", example: "Leihen Sie mir bitte einen Stift?" },
  { emoji: "💧", name: "Wasser", example: "Bringen Sie mir bitte ein Glas Wasser?" },
  { emoji: "🚪", name: "Tür", example: "Können Sie bitte die Tür zumachen?" },
  { emoji: "📖", name: "Buch", example: "Zeigen Sie mir bitte das Buch?" },
  { emoji: "💡", name: "Licht", example: "Machen Sie bitte das Licht an?" },
];

type ExamContent = {
  spellWord: string;
  number: string;
  theme: Theme;
  pictures: Picture[];
};

const DEFAULT_CONTENT: ExamContent = {
  spellWord: SPELL_WORDS[0]!,
  number: NUMBERS[0]!,
  theme: TEIL2_THEMES[0]!,
  pictures: TEIL3_PICTURES.slice(0, 4),
};

function pickOne<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function shuffled<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

function makeContent(): ExamContent {
  return {
    spellWord: pickOne(SPELL_WORDS),
    number: pickOne(NUMBERS),
    theme: pickOne(TEIL2_THEMES),
    pictures: shuffled(TEIL3_PICTURES).slice(0, 4),
  };
}

/* ---------- scripted examiner lines (placeholder until the backend is connected) ---------- */

function scriptFor(stage: A1Stage, content: ExamContent): { sender: "examiner" | "partner"; text: string }[] {
  switch (stage) {
    case "INTRO":
      return [
        {
          sender: "examiner",
          text: "Guten Tag und herzlich willkommen zur Sprechprüfung A1. Ich bin Rachel, Ihre Prüferin. Das ist Josh, Ihr Partner. Die Prüfung hat drei Teile und dauert etwa fünfzehn Minuten.",
        },
        { sender: "partner", text: "Hallo! Schön, dich kennenzulernen." },
      ];
    case "TEIL1":
      return [
        {
          sender: "examiner",
          text: "Teil eins: Bitte stellen Sie sich vor. Benutzen Sie die Stichwörter auf Ihrer Karte. Danach buchstabieren Sie bitte das Wort und nennen die Zahl.",
        },
      ];
    case "TEIL2":
      return [
        {
          sender: "examiner",
          text: `Teil zwei: Das Thema ist "${content.theme.name}". Sie ziehen eine Wortkarte und stellen Ihrem Partner eine Frage. Er antwortet. Danach tauschen Sie.`,
        },
      ];
    case "TEIL3":
      return [
        {
          sender: "examiner",
          text: "Teil drei: Sie bekommen eine Bildkarte. Formulieren Sie eine Bitte an Ihren Partner. Er reagiert darauf.",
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

export default function A1ExamPage() {
  const [stage, setStage] = useState<A1Stage>("INTRO");
  const [examStarted, setExamStarted] = useState(false);
  const [timer, setTimer] = useState(STAGES[0]!.seconds);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [listening, setListening] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<Speaker | null>(null);
  const [content, setContent] = useState<ExamContent>(DEFAULT_CONTENT);
  const [showHints, setShowHints] = useState(false);
  const [showResult, setShowResult] = useState(false);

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
      setShowHints(false);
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

  function startExam() {
    const fresh = makeContent(); // new cards for every exam
    contentRef.current = fresh;
    setContent(fresh);
    setMessages([]);
    setShowResult(false);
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
    setTimer(STAGES[0]!.seconds);
  }

  const micAllowed = examStarted && (stage === "TEIL1" || stage === "TEIL2" || stage === "TEIL3");
  const isLive = examStarted && stage !== "RESULT";

  let statusText = "Press Start Exam";
  if (examStarted) {
    if (stage === "INTRO") statusText = "Nur Zuhören";
    else if (stage === "RESULT") statusText = "Prüfung beendet";
    else statusText = listening ? "Sie sprechen... 🎤" : "Bereit. Bitte sprechen Sie.";
  }

  const personClass = (who: Speaker) => {
    const speaking = activeSpeaker === who || (who === "user" && listening);
    return `a1-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return listening ? "Spricht..." : micAllowed ? "Bereit" : "Zuhören";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Beobachtet & bewertet";
  };

  const isActiveTeil = (k: A1Stage) => stage === k;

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
          <span className={`a1-timer ${examStarted && timer > 0 && timer < 60 ? "low" : ""}`}>{formatClock(timer)}</span>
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
                <button
                  type="button"
                  className="a1-btn next"
                  disabled={stage === "RESULT"}
                  onClick={goNext}
                >
                  Next part &rarr;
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
            <h2 className="a1-panel-title accent">Prüfungskarten</h2>
            <span className="a1-task-tag">A1</span>
          </div>

          {/* TEIL 1 */}
          <div className={`a1-task ${isActiveTeil("TEIL1") ? "active" : ""}`}>
            <div className="a1-task-head">
              <span className="a1-task-tag">Teil 1</span>
              {isActiveTeil("TEIL1") ? <span className="a1-task-live">AKTIV</span> : <span className="a1-task-points">max. 3 Punkte</span>}
            </div>
            <h3 className="a1-task-title">Sich vorstellen</h3>
            <p className="a1-task-text">
              Stellen Sie sich mit den Stichwörtern vor. Dann buchstabieren Sie ein Wort und nennen eine Zahl.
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
                <span className="a1-challenge-value">{content.spellWord}</span>
              </div>
              <div className="a1-challenge-box">
                <span className="a1-challenge-label">Zahl nennen</span>
                <span className="a1-challenge-value">{content.number}</span>
              </div>
            </div>
          </div>

          {/* TEIL 2 */}
          <div className={`a1-task ${isActiveTeil("TEIL2") ? "active" : ""}`}>
            <div className="a1-task-head">
              <span className="a1-task-tag">Teil 2</span>
              {isActiveTeil("TEIL2") ? <span className="a1-task-live">AKTIV</span> : <span className="a1-task-points">max. 6 Punkte</span>}
            </div>
            <h3 className="a1-task-title">Thema: {content.theme.name}</h3>
            <p className="a1-task-text">
              Ziehen Sie eine Wortkarte. Stellen Sie Ihrem Partner eine Frage dazu. Er antwortet. Dann tauschen Sie.
            </p>
            <div className="a1-wordcards">
              {content.theme.words.map((w) => (
                <div key={w} className="a1-wordcard">
                  {w}
                </div>
              ))}
            </div>
          </div>

          {/* TEIL 3 */}
          <div className={`a1-task ${isActiveTeil("TEIL3") ? "active" : ""}`}>
            <div className="a1-task-head">
              <span className="a1-task-tag">Teil 3</span>
              {isActiveTeil("TEIL3") ? <span className="a1-task-live">AKTIV</span> : <span className="a1-task-points">max. 6 Punkte</span>}
            </div>
            <h3 className="a1-task-title">Bitten formulieren</h3>
            <p className="a1-task-text">
              Ziehen Sie eine Bildkarte. Formulieren Sie eine Bitte. Ihr Partner reagiert darauf.
            </p>
            <div className="a1-picturecards">
              {content.pictures.map((p) => (
                <div key={p.name} className="a1-picturecard">
                  <span className="a1-picture-emoji">{p.emoji}</span>
                  <span className="a1-picture-name">{p.name}</span>
                  {showHints && <span className="a1-picture-hint">{p.example}</span>}
                </div>
              ))}
            </div>
            <button type="button" className="a1-link-btn" onClick={() => setShowHints((v) => !v)}>
              {showHints ? "Beispiele verbergen" : "Beispiele zeigen"}
            </button>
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
                <span>Teil 3 · Bitten</span>
                <strong>— / 6</strong>
              </div>
              <div className="a1-score-row">
                <span>Gesamt</span>
                <strong>— / 15</strong>
              </div>
            </div>

            <p className="a1-modal-note">
              Scores will appear here once the AI examiner is connected. In the real exam the 15 speaking points count as 25 of 100 total points, and 60 points are needed to pass.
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
