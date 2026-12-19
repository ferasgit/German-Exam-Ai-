"use client";

/**
 * B1 EXAM: Goethe-Zertifikat B1, speaking module (Sprechen), orange theme
 *
 * Official structure (goethe.de):
 *  - 15 minutes for a pair, AFTER 15 minutes of preparation (notes allowed,
 *    no dictionary, no phone, you must speak freely)
 *  - Einleitung (about 1 min, not graded)
 *  - Teil 1 (about 2-3 min): plan something together
 *  - Teil 2 (about 3-4 min per person): presentation with 5 slides, you choose
 *    Thema 1 or Thema 2
 *  - Teil 3 (about 1-2 min per person): feedback and a question to your
 *    partner's presentation, then you answer his question
 *  - Speaking = max. 100 points, graded on task fulfilment, interaction,
 *    coherence, vocabulary, structures and pronunciation. 60 points to pass.
 *
 * STATUS: live voice. Rachel (examiner) and Josh (partner) are real AI voices. The page uses the shared
 * hook _shared/useVoiceExam.ts and the B1 exam structure lives in backend/levels/b1.ts.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useVoiceExam, BAR_COUNT } from "../../../_shared/useVoiceExam";
import TeacherReport from "../../../_shared/TeacherReport";
import "./B1.css";

type B1Stage = "PREP" | "INTRO" | "TEIL1" | "TEIL2" | "TEIL3" | "TEIL2B" | "TEIL3B" | "RESULT";
type Speaker = "examiner" | "partner" | "user";
type Card = { title: string; intro?: string; items: string[]; prompts: string[] };

const PREP_SECONDS = 900; // 15 minutes of preparation
const TOTAL_SECONDS = 900; // 15 minutes of speaking for the pair

const STAGES: { key: B1Stage; label: string; sub: string; seconds: number }[] = [
  { key: "PREP", label: "Prep", sub: "Vorbereitung", seconds: PREP_SECONDS },
  { key: "INTRO", label: "Intro", sub: "Einleitung", seconds: 0 }, // not timed
  { key: "TEIL1", label: "Teil 1", sub: "Gemeinsam planen", seconds: 180 },
  { key: "TEIL2", label: "Teil 2", sub: "Präsentation", seconds: 240 },
  { key: "TEIL3", label: "Teil 3", sub: "Feedback an Sie", seconds: 120 },
  { key: "TEIL2B", label: "Teil 2", sub: "Josh präsentiert", seconds: 240 },
  { key: "TEIL3B", label: "Teil 3", sub: "Ihr Feedback", seconds: 120 },
  { key: "RESULT", label: "Ergebnis", sub: "Bewertung", seconds: 0 },
];

/* ---------- practice content (add more any time) ---------- */

// Preparation checklist
const PREP_ITEMS = [
  "Teil 1: Ideen für die Planung notieren",
  "Teil 2: Thema wählen, fünf Folien planen",
  "Teil 3: Fragen an den Partner überlegen",
  "Nur Notizen: kein Wörterbuch, kein Handy",
];

// Teil 1: planning tasks (the "…" is an open point you can fill yourself)
const TEIL1_CARDS: Card[] = [
  {
    title: "Besuch im Krankenhaus",
    intro: "Ein Klassenkamerad hatte einen Unfall und liegt im Krankenhaus. Sie möchten ihn zusammen besuchen.",
    items: ["Wann besuchen?", "Wie hinkommen?", "Was mitbringen?", "Wie kann man helfen?", "…"],
    prompts: [
      "Wollen wir am Samstag zu ihm gehen?",
      "Wie kommen wir am besten zum Krankenhaus?",
      "Ich schlage vor, wir bringen Blumen mit. Was meinst du?",
      "Wir könnten ihm auch die Hausaufgaben vorbeibringen.",
    ],
  },
  {
    title: "Abschiedsfest",
    intro: "Eine Kollegin verlässt die Firma. Sie planen zusammen ein kleines Abschiedsfest.",
    items: ["Wann und wo?", "Wen einladen?", "Essen und Trinken?", "Geschenk?", "…"],
    prompts: [
      "Ich denke, Freitag nach der Arbeit passt gut.",
      "Wir könnten im Büro feiern. Was hältst du davon?",
      "Wir sollten alle Kollegen einladen.",
      "Für das Geschenk können wir Geld sammeln.",
    ],
  },
  {
    title: "Klassenausflug",
    intro: "Ihre Klasse möchte am Wochenende einen Ausflug machen.",
    items: ["Ziel?", "Transport?", "Kosten?", "Programm?", "…"],
    prompts: [
      "Wie wäre es mit einem Ausflug in die Berge?",
      "Wir könnten einen Bus mieten. Ist das nicht zu teuer?",
      "Was meinst du, wie viel darf der Ausflug kosten?",
      "Wir können am Abend zusammen grillen.",
    ],
  },
];

// Teil 2: practice topics (you choose Thema 1 or Thema 2)
const TOPICS = ["Soziale Medien im Alltag", "Sport und Gesundheit", "Reisen und Urlaub", "Lernen mit dem Internet"];

// Teil 2: the five slides of the presentation
const SLIDES = [
  { word: "Folie 1", hint: "Thema vorstellen, Gliederung nennen" },
  { word: "Folie 2", hint: "Ihre eigene Situation / Erfahrung" },
  { word: "Folie 3", hint: "Situation im Heimatland, Beispiele" },
  { word: "Folie 4", hint: "Vor- und Nachteile, Meinung, Beispiele" },
  { word: "Folie 5", hint: "Schluss, zusammenfassen, danken" },
];

// Teil 3: feedback phrases
const FEEDBACK_ITEMS = [
  "Danke für die Präsentation.",
  "Das Thema war interessant, weil …",
  "Besonders gut hat mir … gefallen.",
  "Meine Frage: …",
];

type ExamContent = { t1: Card; topics: string[]; jtopic: string }; // jtopic = the topic Josh presents

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function makeContent(): ExamContent {
  const first = pickOne(TOPICS);
  const second = pickOne(TOPICS.filter((x) => x !== first));
  const rest = TOPICS.filter((x) => x !== first && x !== second);
  return { t1: pickOne(TEIL1_CARDS), topics: [first, second], jtopic: pickOne(rest.length ? rest : [second]) };
}

const DEFAULT_CONTENT: ExamContent = { t1: TEIL1_CARDS[0]!, topics: [TOPICS[0]!, TOPICS[1]!], jtopic: TOPICS[2]! };

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function B1ExamPage() {
  const [stage, setStage] = useState<B1Stage>("PREP");
  const [examStarted, setExamStarted] = useState(false);
  const [timer, setTimer] = useState(0);
  const [content, setContent] = useState<ExamContent>(DEFAULT_CONTENT);
  const [showResult, setShowResult] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  const stageRef = useRef<B1Stage>("PREP");
  const contentRef = useRef<ExamContent>(DEFAULT_CONTENT);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const goNextRef = useRef<() => void>(() => {});
  const enterStageRef = useRef<(s: B1Stage) => void>(() => {});
  const waveRef = useRef<HTMLDivElement | null>(null);

  const stageIndex = STAGES.findIndex((s) => s.key === stage);
  const stageInfo = STAGES[stageIndex]!;

  // live voice: microphone, backend websocket, AI voice, transcripts
  const voice = useVoiceExam({
    level: "B1",
    stageRef,
    nextStage: (s) => STAGES[STAGES.findIndex((x) => x.key === s) + 1]?.key ?? null,
    autoAdvanceStages: ["TEIL2B"], // PREP is timed by the page (15 minutes); Josh's presentation moves on when he is finished
    micOffStages: ["PREP", "TEIL2B", "RESULT"],
    onAdvance: (to) => enterStageRef.current(to as B1Stage),
    onResultReady: () => setShowResult(true),
  });
  const mic = voice.mic;
  const messages = voice.messages;
  const activeSpeaker = voice.activeSpeaker;

  // move to another part: the backend gets the new part and the AI speaks its opening line
  function enterStage(next: B1Stage) {
    stageRef.current = next;
    setStage(next);
    setPicked(null);
    voice.addMessage("system", `--- ${next} ---`);
    voice.changeStage(next, next === "TEIL2" ? { topic: null } : undefined); // keep the topic for Teil 3
  }

  function goNext() {
    const idx = STAGES.findIndex((s) => s.key === stageRef.current);
    const nxt = STAGES[idx + 1];
    if (nxt) enterStage(nxt.key);
  }

  enterStageRef.current = enterStage;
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
    setPicked(null);
    setExamStarted(true);
    stageRef.current = "PREP";
    setStage("PREP");
    void voice.start("PREP", { t1: fresh.t1, topics: fresh.topics, topic: null, jtopic: fresh.jtopic });
    voice.addMessage("system", "--- PREP ---");
  }

  function endExam() {
    voice.stop();
    stageRef.current = "PREP";
    setStage("PREP");
    setExamStarted(false);
    setShowResult(false);
    setPicked(null);
    setTimer(0);
  }

  // Teil 2: choose Thema 1 or Thema 2, then Rachel tells the student to start the presentation
  function pickTopic(i: number) {
    if (!examStarted || stage !== "TEIL2" || picked !== null || voice.isAiBusy) return;
    setPicked(i);
    voice.addMessage("system", `--- Sie haben Thema ${i + 1} gewählt: ${content.topics[i]} ---`);
    voice.sendContext({ topic: content.topics[i] }, { speak: true });
  }

  const micAllowed = examStarted && (stage === "TEIL1" || stage === "TEIL2" || stage === "TEIL3" || stage === "TEIL3B");
  const isLive = examStarted && stage !== "RESULT";

  let statusText = "Press Start Exam";
  if (examStarted) {
    if (stage === "PREP") statusText = "Vorbereitung: Notizen machen";
    else if (stage === "RESULT") statusText = voice.scores || showResult ? "Prüfung beendet" : "Auswertung läuft...";
    else if (mic.error === "denied") statusText = "Mikrofon blockiert: Schloss-Symbol anklicken und erlauben";
    else if (mic.error === "unavailable") statusText = "Kein Mikrofon gefunden";
    else if (voice.isAiBusy) statusText = voice.isSpeaking ? "Zuhören..." : "KI denkt nach...";
    else if (voice.muted) statusText = "Mikrofon stumm";
    else if (stage === "TEIL2B") statusText = voice.isSpeaking ? "Josh präsentiert... Zuhören" : "Josh bereitet sich vor...";
    else if (stage === "TEIL2" && picked === null) statusText = "Bitte wählen Sie ein Thema";
    else if (mic.speaking) statusText = "Sie sprechen... 🎤";
    else statusText = "Bereit. Bitte sprechen Sie.";
  }

  // preparation counts down, the greeting is not timed (it shows the 15 minutes of speaking)
  let timerText = formatClock(timer);
  if (!examStarted) timerText = formatClock(PREP_SECONDS);
  if (stage === "INTRO") timerText = formatClock(TOTAL_SECONDS);
  if (stage === "RESULT") timerText = formatClock(0);
  const timerLow = examStarted && stageInfo.seconds > 0 && timer > 0 && timer < 60;

  const personClass = (who: Speaker) => {
    const speaking = who === "user" ? mic.speaking : activeSpeaker === who;
    return `b1-person ${who === "examiner" ? "examiner" : ""} ${speaking ? `speaking-${who}` : ""}`;
  };

  const personState = (who: Speaker) => {
    if (who === "user") return mic.speaking ? "Spricht..." : mic.active ? "Bereit" : "Stumm (Zuhören)";
    if (activeSpeaker === who) return "Spricht...";
    return who === "partner" ? "Hört zu" : "Beobachtet & bewertet";
  };

  return (
    <div className="b1-shell">
      {/* HEADER */}
      <header className="b1-header">
        <div className="b1-brand">
          <div className="b1-brand-mark">B1</div>
          <div>
            <h1 className="b1-brand-title">German Practice Exam</h1>
            <p className="b1-brand-sub">Goethe-Zertifikat B1 · Sprechen</p>
          </div>
        </div>

        <div className="b1-header-right">
          <span className="b1-level-chip">CEFR B1</span>
          <span className="b1-live-chip">
            <span className={`b1-live-dot ${isLive ? "on" : ""}`} />
            {isLive ? "Live" : "Offline"}
          </span>
          <span className={`b1-timer ${timerLow ? "low" : ""}`}>{timerText}</span>
        </div>
      </header>

      {/* STEPPER */}
      <nav className="b1-stepper" aria-label="Exam progress">
        <div className="b1-stepper-inner">
          {STAGES.map((s, i) => {
            const state = i === stageIndex ? "active" : examStarted && i < stageIndex ? "done" : "";
            return (
              <div key={s.key} className={`b1-step ${state}`}>
                <div className="b1-step-num">{state === "done" ? "✓" : i + 1}</div>
                <div className="b1-step-label">
                  <span>{s.label}</span>
                  <span className="b1-step-sub">{s.sub}</span>
                </div>
                {i < STAGES.length - 1 && <span className="b1-step-sep">/</span>}
              </div>
            );
          })}
        </div>
      </nav>

      <main className="b1-main">
        {/* LEFT: ROOM */}
        <section className="b1-panel b1-panel-pad">
          <div className="b1-panel-head">
            <h2 className="b1-panel-title">Prüfungsraum &bull; Teilnehmer</h2>
            <span className="b1-status-text">{statusText}</span>
          </div>

          <div className="b1-people">
            <div className={personClass("user")}>
              <div className="b1-avatar">ME</div>
              <p className="b1-person-name">Sie (Kandidat A)</p>
              <p className="b1-person-state">{personState("user")}</p>
            </div>

            <div className={personClass("partner")}>
              <div className="b1-avatar">B</div>
              <p className="b1-person-name">Josh (Kandidat B)</p>
              <p className="b1-person-state">{personState("partner")}</p>
            </div>

            <div className={personClass("examiner")}>
              <div className="b1-avatar">Prüfer</div>
              <p className="b1-person-name">Rachel (Prüferin)</p>
              <p className="b1-person-state">{personState("examiner")}</p>
            </div>
          </div>

          <div ref={waveRef} className={`b1-wave ${mic.active ? "live" : ""}`} aria-hidden="true">
            {Array.from({ length: BAR_COUNT }).map((_, i) => (
              <div key={i} className="b1-wave-bar" />
            ))}
          </div>

          <div className="b1-controls">
            {!examStarted ? (
              <button type="button" className="b1-btn start full" onClick={startExam}>
                Start Exam
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`b1-btn mic ${mic.active ? "on" : ""}`}
                  disabled={!micAllowed}
                  onClick={() => (mic.active ? mic.stop() : mic.start())}
                >
                  {mic.active ? "🎙 Mikrofon an" : "🔇 Stumm"}
                </button>
                <button type="button" className="b1-btn next" disabled={stage === "RESULT" || voice.isAiBusy} onClick={goNext}>
                  {stage === "PREP" ? "Zur Einleitung →" : stage === "INTRO" ? "Teil 1 starten →" : "Next part →"}
                </button>
                <button type="button" className="b1-btn end full" onClick={endExam}>
                  End exam &#10005;
                </button>
              </>
            )}
          </div>
        </section>

        {/* MIDDLE: TASK CARDS */}
        <section className="b1-panel b1-panel-pad b1-cards">
          <div className="b1-panel-head" style={{ marginBottom: 0, borderBottom: "none", paddingBottom: 0 }}>
            <h2 className="b1-panel-title accent">Exam Topics</h2>
            <span className="b1-task-tag">B1</span>
          </div>

          {/* PREPARATION */}
          <div className={`b1-task ${stage === "PREP" ? "active" : ""}`}>
            <div className="b1-task-head">
              <span className="b1-task-tag">Prep</span>
              {stage === "PREP" ? <span className="b1-task-live">AKTIV</span> : <span className="b1-task-points">15 Min.</span>}
            </div>
            <h3 className="b1-task-title">Vorbereitung</h3>
            <p className="b1-task-text">
              Bereiten Sie sich allein vor. In der Prüfung sprechen Sie frei: lesen Sie Ihre Notizen nicht vor.
            </p>
            <div className="b1-keywords">
              {PREP_ITEMS.map((w) => (
                <div key={w} className="b1-keyword">
                  {w}
                </div>
              ))}
            </div>
          </div>

          {/* TEIL 1 */}
          <div className={`b1-task ${stage === "TEIL1" ? "active" : ""}`}>
            <div className="b1-task-head">
              <span className="b1-task-tag">Teil 1</span>
              {stage === "TEIL1" ? <span className="b1-task-live">AKTIV</span> : <span className="b1-task-points">≈ 2–3 Min.</span>}
            </div>
            <h3 className="b1-task-title">Gemeinsam planen: {content.t1.title}</h3>
            <p className="b1-task-text">{content.t1.intro}</p>
            <div className="b1-keywords">
              {content.t1.items.map((w) => (
                <div key={w} className="b1-keyword">
                  {w}
                </div>
              ))}
            </div>
          </div>

          {/* TEIL 2 */}
          <div className={`b1-task ${stage === "TEIL2" || stage === "TEIL2B" ? "active" : ""}`}>
            <div className="b1-task-head">
              <span className="b1-task-tag">Teil 2</span>
              {stage === "TEIL2" || stage === "TEIL2B" ? <span className="b1-task-live">AKTIV</span> : <span className="b1-task-points">≈ 3–4 Min. pro Person</span>}
            </div>
            <h3 className="b1-task-title">Präsentation: Thema 1 oder Thema 2</h3>
            <p className="b1-task-text">
              Wählen Sie ein Thema und halten Sie eine Präsentation mit fünf Folien. Sprechen Sie frei. Danach präsentiert Josh sein Thema: {content.jtopic}.
            </p>
            <div className="b1-wordcards">
              {content.topics.map((name, i) => {
                const cls = picked === i ? "up" : picked !== null ? "used" : "";
                return (
                  <button
                    key={name}
                    type="button"
                    className={`b1-wordcard b1-draw ${cls}`}
                    disabled={!(examStarted && stage === "TEIL2" && picked === null)}
                    onClick={() => pickTopic(i)}
                  >
                    {name}
                    <span className="b1-draw-tag">Thema {i + 1}</span>
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="b1-keywords">
                {SLIDES.map((s) => (
                  <div key={s.word} className="b1-keyword">
                    {s.word}
                    <small>{s.hint}</small>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* TEIL 3 */}
          <div className={`b1-task ${stage === "TEIL3" || stage === "TEIL3B" ? "active" : ""}`}>
            <div className="b1-task-head">
              <span className="b1-task-tag">Teil 3</span>
              {stage === "TEIL3" || stage === "TEIL3B" ? <span className="b1-task-live">AKTIV</span> : <span className="b1-task-points">≈ 1–2 Min. pro Person</span>}
            </div>
            <h3 className="b1-task-title">Feedback geben und Frage stellen</h3>
            <p className="b1-task-text">
              Nach Ihrer Präsentation geben Josh und die Prüferin Feedback und stellen Fragen, Sie antworten. Nach Joshs Präsentation geben Sie ihm Feedback und stellen eine Frage.
            </p>
            <div className="b1-keywords">
              {FEEDBACK_ITEMS.map((w) => (
                <div key={w} className="b1-keyword">
                  {w}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT: CONVERSATION */}
        <section className="b1-panel b1-convo">
          <div className="b1-convo-head">
            <h2 className="b1-panel-title">Live Conversation</h2>
            <span className="b1-rec">REC</span>
          </div>

          <div className="b1-convo-body">
            {messages.length === 0 ? (
              <div className="b1-empty">Start exam to begin...</div>
            ) : (
              messages.map((m) => {
                if (m.sender === "system") {
                  return (
                    <div key={m.id} className="b1-system-msg">
                      {m.text}
                    </div>
                  );
                }
                const who = m.sender === "user" ? "YOU" : m.sender === "examiner" ? "EXAMINER (Rachel)" : "PARTNER (Josh)";
                return (
                  <div key={m.id} className={`b1-msg ${m.sender === "user" ? "user" : ""}`}>
                    <span className="b1-msg-meta">
                      {who} &bull; {m.time}
                    </span>
                    <div className={`b1-bubble ${m.sender}`}>{m.text}</div>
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
        <div className="b1-backdrop">
          <div className="b1-modal">
            <h2 className="b1-modal-title">B1 Practice Exam Result</h2>
            <p className="b1-modal-sub">Sprechen &bull; Practice mode</p>

            {voice.scores && (
              <>
                <div className="b1-score-list">
                  {voice.scores.official ? (
                    <>
                      {voice.scores.official.parts.map((p) => (
                        <div key={p.key} className="b1-score-row">
                          <span>{p.label}</span>
                          <strong>
                            {p.points} / {p.max}
                          </strong>
                        </div>
                      ))}
                      <div className="b1-score-row">
                        <span>Sprechen gesamt</span>
                        <strong>
                          {voice.scores.official.total} / {voice.scores.official.max}
                          {voice.scores.official.total >= voice.scores.official.passMark ? " ✓ bestanden" : ""}
                        </strong>
                      </div>
                    </>
                  ) : (
                    <div className="b1-score-row">
                      <span>Gesamt</span>
                      <strong>{voice.scores.overall} / 40</strong>
                    </div>
                  )}
                </div>
                {voice.scores.report ? <TeacherReport scores={voice.scores} /> : <p className="b1-modal-note">{voice.scores.feedback}</p>}
              </>
            )}
            <div className="b1-score-list">
              <div className="b1-score-row">
                <span>Teil 1 · Gemeinsam planen</span>
                <strong>≈ 2–3 Min.</strong>
              </div>
              <div className="b1-score-row">
                <span>Teil 2 · Präsentation</span>
                <strong>≈ 3–4 Min.</strong>
              </div>
              <div className="b1-score-row">
                <span>Teil 3 · Feedback & Fragen</span>
                <strong>≈ 1–2 Min.</strong>
              </div>
              <div className="b1-score-row">
                <span>Sprechen gesamt</span>
                <strong>max. 100 Punkte</strong>
              </div>
            </div>

            <p className="b1-modal-note">
              The scores above are an AI estimate for practice. The split into criteria is close to, but not exactly, the
              real grading sheet. In the real exam two examiners grade the speaking part on task fulfilment, interaction,
              coherence, vocabulary, structures and pronunciation, the module is worth 100 points and 60 points are
              needed to pass. A task that is not fulfilled at all receives 0 points. The topics here are practice topics, not real
              exam topics.
            </p>

            <div className="b1-modal-actions">
              <button type="button" className="b1-btn next" onClick={() => setShowResult(false)}>
                Schließen
              </button>
              <Link href="/exam/Mode/Goethe/Stages" className="b1-btn start" style={{ textDecoration: "none", display: "inline-block" }}>
                Back to levels
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}