"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useVoiceExam, BAR_COUNT } from "../../../_shared/useVoiceExam";
import TeacherReport from "../../../_shared/TeacherReport";
import "./A2.css";

type A2Stage = "INTRO" | "TEIL1" | "TEIL2" | "TEIL3" | "RESULT";
type Speaker = "examiner" | "partner" | "user";
type Card = { title: string; intro?: string; items: string[]; prompts: string[] };

const TOTAL_SECONDS = 900; // 15 minutes for the pair

const STAGES: { key: A2Stage; label: string; sub: string; seconds: number }[] = [
  { key: "INTRO", label: "Intro", sub: "Einleitung", seconds: 0 }, // not timed
  { key: "TEIL1", label: "Teil 1", sub: "Fragen stellen", seconds: 180 },
  { key: "TEIL2", label: "Teil 2", sub: "Über sich sprechen", seconds: 360 }, // about 3 min per person, you and Josh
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

// t1 / t2 are your cards, t1j / t2j are Josh's cards (different topics), t3 is the planning task for both
type ExamContent = { t1: Card; t1j: Card; t2: Card; t2j: Card; t3: Card };

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function makeContent(): ExamContent {
  const t1 = pickOne(TEIL1_CARDS);
  const t2 = pickOne(TEIL2_CARDS);
  return {
    t1,
    t1j: pickOne(TEIL1_CARDS.filter((c) => c !== t1)),
    t2,
    t2j: pickOne(TEIL2_CARDS.filter((c) => c !== t2)),
    t3: pickOne(TEIL3_CARDS),
  };
}

const DEFAULT_CONTENT: ExamContent = { t1: TEIL1_CARDS[0]!, t1j: TEIL1_CARDS[1]!, t2: TEIL2_CARDS[0]!, t2j: TEIL2_CARDS[1]!, t3: TEIL3_CARDS[0]! };

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function A2ExamPage() {
  const [stage, setStage] = useState<A2Stage>("INTRO");
  const [examStarted, setExamStarted] = useState(false);
  const [timer, setTimer] = useState(0);
  const [content, setContent] = useState<ExamContent>(DEFAULT_CONTENT);
  const [showResult, setShowResult] = useState(false);

  const stageRef = useRef<A2Stage>("INTRO");
  const contentRef = useRef<ExamContent>(DEFAULT_CONTENT);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const goNextRef = useRef<() => void>(() => {});
  const enterStageRef = useRef<(s: A2Stage) => void>(() => {});
  const waveRef = useRef<HTMLDivElement | null>(null);

  const stageIndex = STAGES.findIndex((s) => s.key === stage);
  const stageInfo = STAGES[stageIndex]!;

  // live voice: microphone, backend websocket, AI voice, transcripts
  const voice = useVoiceExam({
    level: "A2",
    stageRef,
    nextStage: (s) => STAGES[STAGES.findIndex((x) => x.key === s) + 1]?.key ?? null,
    autoAdvanceStages: [],
    micOffStages: ["RESULT"],
    onAdvance: (to) => enterStageRef.current(to as A2Stage),
    onResultReady: () => setShowResult(true),
  });
  const mic = voice.mic;
  const messages = voice.messages;
  const activeSpeaker = voice.activeSpeaker;

  // move to another part: the backend gets the new part and the AI speaks its opening line
  function enterStage(next: A2Stage) {
    stageRef.current = next;
    setStage(next);
    voice.addMessage("system", `--- ${next} ---`);
    voice.changeStage(next);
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
    setExamStarted(true);
    stageRef.current = "INTRO";
    setStage("INTRO");
    void voice.start("INTRO", { t1: fresh.t1, t1j: fresh.t1j, t2: fresh.t2, t2j: fresh.t2j, t3: fresh.t3 });
    voice.addMessage("system", "--- INTRO ---");
  }

  function endExam() {
    voice.stop();
    stageRef.current = "INTRO";
    setStage("INTRO");
    setExamStarted(false);
    setShowResult(false);
    setTimer(0);
  }

  const micAllowed = examStarted && (stage === "TEIL1" || stage === "TEIL2" || stage === "TEIL3");
  const isLive = examStarted && stage !== "RESULT";

  let statusText = "Press Start Exam";
  if (examStarted) {
    if (stage === "RESULT") statusText = voice.scores || showResult ? "Prüfung beendet" : "Auswertung läuft...";
    else if (mic.error === "denied") statusText = "Mikrofon blockiert: Schloss-Symbol anklicken und erlauben";
    else if (mic.error === "unavailable") statusText = "Kein Mikrofon gefunden";
    else if (voice.isAiBusy) statusText = voice.isSpeaking ? "Zuhören..." : "KI denkt nach...";
    else if (voice.muted) statusText = "Mikrofon stumm";
    else if (mic.speaking) statusText = "Sie sprechen... 🎤";
    else statusText = "Bereit. Bitte sprechen Sie.";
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
                  onClick={() => (mic.active ? mic.stop() : mic.start())}
                >
                  {mic.active ? "🎙 Mikrofon an" : "🔇 Stumm"}
                </button>
                <button type="button" className="a2-btn next" disabled={stage === "RESULT" || voice.isAiBusy} onClick={goNext}>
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
              Stellen Sie Ihrem Partner mit den Stichwörtern vier Fragen. Josh stellt Ihnen ebenfalls vier Fragen.
            </p>
            <div className="a2-keywords">
              {content.t1.items.map((w) => (
                <div key={w} className="a2-keyword">
                  {w}
                </div>
              ))}
            </div>
          </div>

          {/* TEIL 2 */}
          <div className={`a2-task ${stage === "TEIL2" ? "active" : ""}`}>
            <div className="a2-task-head">
              <span className="a2-task-tag">Teil 2</span>
              {stage === "TEIL2" ? <span className="a2-task-live">AKTIV</span> : <span className="a2-task-points">≈ 3 Min. pro Person (6 Min.)</span>}
            </div>
            <h3 className="a2-task-title">Über sich sprechen: {content.t2.title}</h3>
            <p className="a2-task-text">
              Erzählen Sie mit den Stichwörtern etwas über sich. Danach stellt die Prüferin ein oder zwei Fragen. Dann erzählt Josh etwas über sich.
            </p>
            <div className="a2-keywords">
              {content.t2.items.map((w) => (
                <div key={w} className="a2-keyword">
                  {w}
                </div>
              ))}
            </div>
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

            {voice.scores && (
              <>
                <div className="a2-score-list">
                  {voice.scores.official ? (
                    <>
                      {voice.scores.official.parts.map((p) => (
                        <div key={p.key} className="a2-score-row">
                          <span>{p.label}</span>
                          <strong>
                            {p.points} / {p.max}
                          </strong>
                        </div>
                      ))}
                      <div className="a2-score-row">
                        <span>Sprechen gesamt</span>
                        <strong>
                          {voice.scores.official.total} / {voice.scores.official.max}
                        </strong>
                      </div>
                      <div className="a2-score-row">
                        <span>Mindestens nötig im Sprechen</span>
                        <strong>
                          {voice.scores.official.passMark} / {voice.scores.official.max}
                        </strong>
                      </div>
                    </>
                  ) : (
                    <div className="a2-score-row">
                      <span>Gesamt</span>
                      <strong>{voice.scores.overall} / 40</strong>
                    </div>
                  )}
                </div>
                {voice.scores.report ? <TeacherReport scores={voice.scores} /> : <p className="a2-modal-note">{voice.scores.feedback}</p>}
              </>
            )}

            <p className="a2-modal-note">
              The scores above are an AI estimate for practice. In the real exam two examiners score the speaking part
              separately and the scores are averaged. Teil 1, 2 and 3 are graded on task fulfilment and language, and
              pronunciation is graded once for the whole exam. The speaking part is worth 25 of 100 points. To pass you
              need 60 points in total, at least 45 in the written part and at least 15 in speaking. The cards here are
              practice cards, not real exam cards.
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