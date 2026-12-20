"use client";

import { useMemo, useState } from "react";

export type PerformanceSection = "practice" | "activity" | "exam";

export type PracticeSkill =
  | "All"
  | "Reading"
  | "Writing"
  | "Listening"
  | "Speech"
  | "Debate";

export interface LoggedMistake {
  id: string;
  original: string;
  correction: string;
  note: string;
}

export interface PerformanceEntry {
  id: string;
  section: PerformanceSection;
  skill?: Exclude<PracticeSkill, "All">;
  level: "A1" | "A2" | "B1" | "B2";
  title: string;
  date: string;
  scoreLabel: string;
  resultLabel: string;
  duration: string;
  mistakes: LoggedMistake[];
}

const PRACTICE_SKILLS: PracticeSkill[] = [
  "All",
  "Reading",
  "Writing",
  "Listening",
  "Speech",
  "Debate",
];

// Structured prototype records ready to be replaced by MongoDB practice_attempts / user_activities
const PROTOTYPE_HISTORY: PerformanceEntry[] = [
  {
    id: "prac-read-1",
    section: "practice",
    skill: "Reading",
    level: "B1",
    title: "Öffentliche Verkehrsmittel in der Stadt",
    date: "2026-12-19",
    scoreLabel: "92%",
    resultLabel: "46 / 50 words matched · +35 XP",
    duration: "6 min",
    mistakes: [
      {
        id: "m-r1",
        original: "Luftverschmutzung pronounced as Luftverschmutz",
        correction: "Luft·ver·schmut·zung",
        note: "Compound noun ending (-ung) was clipped during fast reading.",
      },
      {
        id: "m-r2",
        original: "bezahlbar read as bezahlber",
        correction: "be·zahl·bar",
        note: "Keep the final vowel open on -bar adjectives.",
      },
    ],
  },
  {
    id: "prac-write-1",
    section: "practice",
    skill: "Writing",
    level: "B1",
    title: "Request Letter — Schichtwechsel im Krankenhaus",
    date: "2026-12-18",
    scoreLabel: "86%",
    resultLabel: "LanguageTool Check · +40 XP",
    duration: "14 min",
    mistakes: [
      {
        id: "m-w1",
        original: "Ich möchte bitten für einen freien Tag.",
        correction: "Ich möchte um einen freien Tag bitten.",
        note: "The verb 'bitten' pairs with the preposition 'um' + Akkusativ.",
      },
      {
        id: "m-w2",
        original: "Weil ich habe einen Termin beim Arzt.",
        correction: "Weil ich einen Termin beim Arzt habe.",
        note: "Subordinate clause with 'weil' moves the conjugated verb to the end.",
      },
    ],
  },
  {
    id: "prac-listen-1",
    section: "practice",
    skill: "Listening",
    level: "A2",
    title: "At the Train Station — Gleisdurchsage",
    date: "2026-12-17",
    scoreLabel: "95%",
    resultLabel: "Exact comprehension · +30 XP",
    duration: "5 min",
    mistakes: [],
  },
  {
    id: "prac-speech-1",
    section: "practice",
    skill: "Speech",
    level: "B2",
    title: "Pflegealltag — Übergabe auf Station 4",
    date: "2026-12-16",
    scoreLabel: "84%",
    resultLabel: "Fluency 8.5 / 10 · +45 XP",
    duration: "9 min",
    mistakes: [
      {
        id: "m-s1",
        original: "Der Patient hat über Schmerzen geklagt seit heute.",
        correction: "Der Patient klagt seit heute über Schmerzen.",
        note: "Use Präsens + 'seit' for an ongoing symptom starting in the past.",
      },
    ],
  },
  {
    id: "prac-debate-1",
    section: "practice",
    skill: "Debate",
    level: "B2",
    title: "Sollten soziale Medien für Jugendliche begrenzt werden?",
    date: "2026-12-15",
    scoreLabel: "81%",
    resultLabel: "Argumentation 8.0 / 10 · +50 XP",
    duration: "11 min",
    mistakes: [
      {
        id: "m-d1",
        original: "Ich bin dagegen, aber es ist gut auch für Lernen.",
        correction: "Einerseits birgt es Risiken, andererseits bietet es Lernchancen.",
        note: "Use B2 connectors (einerseits ... andererseits) instead of repeating 'aber'.",
      },
    ],
  },
  {
    id: "act-1",
    section: "activity",
    level: "B1",
    title: "Article Sprint — 15 Noun Streak",
    date: "2026-12-19",
    scoreLabel: "13 / 15",
    resultLabel: "87% Accuracy · +65 XP",
    duration: "4 min",
    mistakes: [
      {
        id: "m-a1",
        original: "der Krankenhaus",
        correction: "das Krankenhaus",
        note: "Compound nouns take the gender of the final word (das Haus).",
      },
      {
        id: "m-a2",
        original: "die Beruf",
        correction: "der Beruf",
        note: "Masculine noun: der Beruf (plural: die Berufe).",
      },
    ],
  },
  {
    id: "act-2",
    section: "activity",
    level: "B1",
    title: "Flashcards — Nursing & Hospital Deck",
    date: "2026-12-18",
    scoreLabel: "20 / 20",
    resultLabel: "Mastered Deck · +40 XP",
    duration: "7 min",
    mistakes: [],
  },
  {
    id: "act-3",
    section: "activity",
    level: "A2",
    title: "Dictionary Lookup & Recall Quiz",
    date: "2026-12-16",
    scoreLabel: "90%",
    resultLabel: "9 / 10 Recalled · +25 XP",
    duration: "5 min",
    mistakes: [
      {
        id: "m-a3",
        original: "die Verantwortung = opportunity",
        correction: "die Verantwortung = responsibility",
        note: "Opportunity translates to 'die Gelegenheit' or 'die Chance'.",
      },
    ],
  },
  {
    id: "exam-1",
    section: "exam",
    level: "B2",
    title: "Goethe B2 Speaking Simulator — AI Examiner Rachel",
    date: "2026-12-18",
    scoreLabel: "34 / 40",
    resultLabel: "Passed · Pronunciation 8.5 · Grammar 8.5",
    duration: "16 min",
    mistakes: [
      {
        id: "m-e1",
        original: "Ich arbeite in der Krankenhaus.",
        correction: "Ich arbeite in dem (im) Krankenhaus.",
        note: "Dative singular of neutral noun 'das Krankenhaus' requires 'dem' (im).",
      },
      {
        id: "m-e2",
        original: "Wir müssen eine Lösung finden.",
        correction: "Wir sollten einen tragfähigen Kompromiss erarbeiten.",
        note: "B2 lexical upgrade recommended for Part 3 negotiation.",
      },
    ],
  },
  {
    id: "exam-2",
    section: "exam",
    level: "B1",
    title: "telc B1·B2 Pflege Speaking Mock",
    date: "2026-12-12",
    scoreLabel: "31 / 40",
    resultLabel: "Passed · Fluency 8.0 · Vocabulary 7.5",
    duration: "15 min",
    mistakes: [
      {
        id: "m-e3",
        original: "Nachdem ich habe gemessen den Blutdruck...",
        correction: "Nachdem ich den Blutdruck gemessen hatte...",
        note: "Use Plusquamperfekt after 'nachdem' with past narrative.",
      },
    ],
  },
];

export default function StudentPerformancePage() {
  const [section, setSection] = useState<PerformanceSection>("practice");
  const [skillFilter, setSkillFilter] = useState<PracticeSkill>("All");

  const sectionCounts = useMemo(
    () => ({
      practice: PROTOTYPE_HISTORY.filter((e) => e.section === "practice").length,
      activity: PROTOTYPE_HISTORY.filter((e) => e.section === "activity").length,
      exam: PROTOTYPE_HISTORY.filter((e) => e.section === "exam").length,
    }),
    []
  );

  const visibleEntries = useMemo(() => {
    return PROTOTYPE_HISTORY.filter((entry) => {
      if (entry.section !== section) return false;
      if (section === "practice" && skillFilter !== "All") {
        return entry.skill === skillFilter;
      }
      return true;
    });
  }, [section, skillFilter]);

  const totalMistakes = useMemo(
    () => visibleEntries.reduce((sum, item) => sum + item.mistakes.length, 0),
    [visibleEntries]
  );

  const sectionLabel =
    section === "practice"
      ? skillFilter === "All"
        ? "Practice History"
        : `Practice · ${skillFilter}`
      : section === "activity"
        ? "Activity History"
        : "Exam Simulator History";

  return (
    <div className="st-perf-layout">
      {/* LEFT SIDE PANEL */}
      <aside className="st-perf-sidebar">
        <div>
          <div className="st-perf-group-label">Sections</div>
          <div className="st-perf-nav">
            <button
              type="button"
              onClick={() => setSection("practice")}
              className={`st-perf-nav-btn ${section === "practice" ? "active" : ""}`}
            >
              <span>Practice</span>
              <span className="st-perf-count">{sectionCounts.practice}</span>
            </button>

            <button
              type="button"
              onClick={() => setSection("activity")}
              className={`st-perf-nav-btn ${section === "activity" ? "active" : ""}`}
            >
              <span>Activity</span>
              <span className="st-perf-count">{sectionCounts.activity}</span>
            </button>

            <button
              type="button"
              onClick={() => setSection("exam")}
              className={`st-perf-nav-btn ${section === "exam" ? "active" : ""}`}
            >
              <span>Exam</span>
              <span className="st-perf-count">{sectionCounts.exam}</span>
            </button>
          </div>
        </div>

        {section === "practice" && (
          <div>
            <div className="st-perf-group-label">Practice Skills</div>
            <div className="st-skill-tags">
              {PRACTICE_SKILLS.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => setSkillFilter(skill)}
                  className={`st-skill-tag ${skillFilter === skill ? "active" : ""}`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* MAIN RIGHT PANEL */}
      <section className="st-perf-main">
        <div className="st-perf-summary">
          <div>
            <span className="st-eyebrow">Performance Log</span>
            <h1 className="st-page-title">{sectionLabel}</h1>
          </div>

          <div className="st-meta-chip">
            <span>{visibleEntries.length} Sessions</span>
            <span>·</span>
            <span>{totalMistakes} Logged Mistakes</span>
          </div>
        </div>

        {visibleEntries.length === 0 ? (
          <div className="st-glass-card">
            <div className="st-empty-state">
              No sessions logged for this filter yet.
            </div>
          </div>
        ) : (
          <div className="st-perf-list">
            {visibleEntries.map((item) => (
              <article key={item.id} className="st-perf-item">
                <div className="st-perf-item-head">
                  <div>
                    <div className="st-perf-badges">
                      <span className="st-card-badge">{item.level}</span>
                      {item.skill && (
                        <span className="st-section-tag">{item.skill}</span>
                      )}
                      <span className="st-perf-date">
                        {item.date} · {item.duration}
                      </span>
                    </div>
                    <h2 className="st-perf-title">{item.title}</h2>
                  </div>

                  <div className="st-perf-score-wrap">
                    <div className="st-perf-score">{item.scoreLabel}</div>
                    <div className="st-perf-result">{item.resultLabel}</div>
                  </div>
                </div>

                {item.mistakes.length === 0 ? (
                  <div className="st-clean-pill">
                    ✓ No mistakes logged in this session
                  </div>
                ) : (
                  <div className="st-mistakes-list">
                    <div className="st-mistakes-label">
                      Logged Mistakes ({item.mistakes.length})
                    </div>
                    {item.mistakes.map((m) => (
                      <div key={m.id} className="st-mistake-row">
                        <div className="st-mistake-wrong">
                          ✕ {m.original}
                        </div>
                        <div className="st-mistake-fix">
                          → {m.correction}
                        </div>
                        <div className="st-mistake-note">{m.note}</div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
