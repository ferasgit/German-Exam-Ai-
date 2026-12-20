"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
  PracticeTeil,
} from "@/models/PracticeQuestion";

type PerformanceCategory = "practice" | "activity" | "exam";
type SkillFilter = "all" | PracticeSkill;

interface SkillBreakdown {
  attempts: number;
  correctCount: number;
  accuracy: number;
}

interface PerformanceSummary {
  totalAttempts: number;
  overallAccuracy: number;
  totalXpEarned: number;
  currentStreak: number;
  totalMistakes: number;
  perSkill: Record<PracticeSkill, SkillBreakdown>;
}

interface PerformanceHistoryItem {
  id: string;
  createdAt: string;
  examBoard: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  questionTitle: string;
  explanation: string;
  isCorrect: boolean;
  score: number;
  xpEarned: number;
  userAnswer: unknown;
  feedback: string;
  mistakes: string[];
}

interface PerformanceApiResponse {
  category: PerformanceCategory;
  skill: SkillFilter;
  wired: boolean;
  placeholderMessage: string | null;
  summary: PerformanceSummary;
  counts: Record<PerformanceCategory, number>;
  history: PerformanceHistoryItem[];
}

const SKILL_FILTERS: { id: SkillFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "lesen", label: "Lesen" },
  { id: "hoeren", label: "Hören" },
  { id: "schreiben", label: "Schreiben" },
  { id: "sprechen", label: "Sprechen" },
];

const SKILL_DISPLAY_LABEL: Record<PracticeSkill, string> = {
  lesen: "Lesen",
  hoeren: "Hören",
  schreiben: "Schreiben",
  sprechen: "Sprechen",
};

function formatDateLabel(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatUserAnswerPreview(ans: unknown): string | null {
  if (ans === null || ans === undefined) return null;
  if (typeof ans === "boolean") return ans ? "Richtig (True)" : "Falsch (False)";
  if (typeof ans === "string") return ans;
  if (typeof ans === "object" && !Array.isArray(ans)) {
    const obj = ans as Record<string, unknown>;
    if (typeof obj.text === "string" && obj.text.trim()) {
      return obj.text.trim();
    }
    if (typeof obj.transcript === "string" && obj.transcript.trim()) {
      return obj.transcript.trim();
    }
    const entries = Object.entries(obj)
      .filter(([, v]) => typeof v === "string" && v.trim())
      .map(([k, v]) => `${k}: ${String(v)}`);
    if (entries.length > 0) return entries.join(" · ");
  }
  return null;
}

export default function StudentPerformancePage() {
  const router = useRouter();
  const [category, setCategory] = useState<PerformanceCategory>("practice");
  const [skillFilter, setSkillFilter] = useState<SkillFilter>("all");
  const [payload, setPayload] = useState<PerformanceApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    async function loadPerformance() {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          category,
          skill: skillFilter,
        });
        const res = await fetch(`/api/student/performance?${qs.toString()}`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          router.push("/login/student");
          return;
        }

        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || "Unable to load performance data.");
          return;
        }

        if (active) {
          setPayload(json as PerformanceApiResponse);
        }
      } catch {
        if (active) setError("Unable to reach performance service.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPerformance();
    return () => {
      active = false;
    };
  }, [category, skillFilter, router]);

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const summary = payload?.summary;
  const counts = payload?.counts ?? { practice: 0, activity: 0, exam: 0 };
  const history = payload?.history ?? [];

  const sectionTitle =
    category === "practice"
      ? skillFilter === "all"
        ? "Practice Attempt History"
        : `Practice · ${SKILL_DISPLAY_LABEL[skillFilter]}`
      : category === "activity"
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
              onClick={() => setCategory("practice")}
              className={`st-perf-nav-btn ${category === "practice" ? "active" : ""}`}
            >
              <span>Practice</span>
              <span className="st-perf-count">{counts.practice}</span>
            </button>

            <button
              type="button"
              onClick={() => setCategory("activity")}
              className={`st-perf-nav-btn ${category === "activity" ? "active" : ""}`}
            >
              <span>Activity</span>
              <span className="st-perf-count">{counts.activity}</span>
            </button>

            <button
              type="button"
              onClick={() => setCategory("exam")}
              className={`st-perf-nav-btn ${category === "exam" ? "active" : ""}`}
            >
              <span>Exam</span>
              <span className="st-perf-count">{counts.exam}</span>
            </button>
          </div>
        </div>

        {category === "practice" && (
          <>
            <div>
              <div className="st-perf-group-label">Practice Skills</div>
              <div className="st-skill-tags">
                {SKILL_FILTERS.map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setSkillFilter(sf.id)}
                    className={`st-skill-tag ${
                      skillFilter === sf.id ? "active" : ""
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
            </div>

            {summary && (
              <div className="st-perf-skill-breakdown">
                <div className="st-perf-group-label" style={{ padding: 0 }}>
                  Skill Breakdown
                </div>
                {(["lesen", "hoeren", "schreiben", "sprechen"] as const).map(
                  (sk) => {
                    const row = summary.perSkill[sk];
                    return (
                      <div key={sk} className="st-skill-stat-row">
                        <span className="st-skill-stat-name">
                          {SKILL_DISPLAY_LABEL[sk]} ({row.attempts})
                        </span>
                        <span className="st-skill-stat-val">
                          {row.attempts > 0 ? `${row.accuracy}%` : "—"}
                        </span>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </>
        )}
      </aside>

      {/* MAIN RIGHT PANEL */}
      <section className="st-perf-main">
        {/* Top Summary KPI Strip */}
        <div className="st-kpi-grid">
          <div className="st-kpi-box">
            <p className="st-kpi-label">Overall Accuracy</p>
            <p className="st-kpi-val gold">
              {loading && !summary ? "—" : `${summary?.overallAccuracy ?? 0}%`}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">Completed Drills</p>
            <p className="st-kpi-val">
              {loading && !summary ? "—" : summary?.totalAttempts ?? 0}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">Mistake Count</p>
            <p className="st-kpi-val">
              {loading && !summary ? "—" : summary?.totalMistakes ?? 0}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">XP Earned</p>
            <p className="st-kpi-val gold">
              {loading && !summary
                ? "—"
                : `+${(summary?.totalXpEarned ?? 0).toLocaleString()} XP`}
            </p>
          </div>
        </div>

        {/* Section Header */}
        <div className="st-perf-summary">
          <div>
            <span className="st-eyebrow">Live Mistake &amp; Attempt Log</span>
            <h1 className="st-page-title">{sectionTitle}</h1>
          </div>

          <div className="st-meta-chip">
            <span>{summary?.currentStreak ?? 0}d Streak</span>
            <span>·</span>
            <span>{history.length} Displayed</span>
          </div>
        </div>

        {error && (
          <div className="st-glass-card">
            <div className="st-mistake-wrong">{error}</div>
          </div>
        )}

        {loading ? (
          <div className="st-perf-list">
            <div className="st-perf-skeleton" />
            <div className="st-perf-skeleton" />
            <div className="st-perf-skeleton" />
          </div>
        ) : category !== "practice" ? (
          <div className="st-glass-card">
            <div className="st-empty-state">
              <p style={{ margin: 0, color: "#e4e4e7", fontWeight: 600 }}>
                {payload?.placeholderMessage ||
                  "History for this module is not synced yet."}
              </p>
              <Link
                href={
                  category === "activity"
                    ? "/students/Activity"
                    : "/exam/Mode"
                }
                className="st-empty-cta"
              >
                {category === "activity"
                  ? "Open Activity Space →"
                  : "Open Exam Simulator →"}
              </Link>
            </div>
          </div>
        ) : history.length === 0 ? (
          <div className="st-glass-card">
            <div className="st-empty-state">
              <p style={{ margin: 0, color: "#e4e4e7", fontWeight: 600 }}>
                {skillFilter === "all"
                  ? "No practice attempts yet — Start a drill in Practice Hub"
                  : `No ${SKILL_DISPLAY_LABEL[skillFilter]} attempts logged yet.`}
              </p>
              <Link href="/students/practice" className="st-empty-cta">
                Start a drill in Practice Hub &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <div className="st-perf-list">
            {history.map((item) => {
              const isExpanded = Boolean(expandedIds[item.id]);
              const retryHref = `/students/practice/${item.skill}/teil-${item.teil}?board=${item.examBoard}&level=${item.level}`;
              const answerPreview = formatUserAnswerPreview(item.userAnswer);

              return (
                <article key={item.id} className="st-perf-item">
                  <div className="st-perf-item-head">
                    <div>
                      <div className="st-perf-badges">
                        <span className="st-card-badge">
                          {item.examBoard.toUpperCase()} {item.level}
                        </span>
                        <span className="st-section-tag">
                          {SKILL_DISPLAY_LABEL[item.skill]} · Teil {item.teil}
                        </span>
                        <span className="st-perf-date">
                          {formatDateLabel(item.createdAt)}
                        </span>
                      </div>
                      <h2 className="st-perf-title">{item.questionTitle}</h2>
                    </div>

                    <div className="st-perf-score-wrap">
                      <div style={{ marginBottom: 6 }}>
                        {item.isCorrect ? (
                          <span className="st-clean-pill">✓ Correct</span>
                        ) : (
                          <span className="st-review-pill">✕ Needs Review</span>
                        )}
                      </div>
                      <div className="st-perf-score">{item.score}%</div>
                      <div className="st-perf-result">+{item.xpEarned} XP</div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="st-mistakes-list">
                      {answerPreview && (
                        <div className="st-mistake-row">
                          <div className="st-mistakes-label">Your Response</div>
                          <div style={{ color: "#e4e4e7" }}>{answerPreview}</div>
                        </div>
                      )}

                      {item.mistakes.length > 0 ? (
                        <>
                          <div className="st-mistakes-label">
                            Logged Mistakes ({item.mistakes.length})
                          </div>
                          {item.mistakes.map((m, idx) => (
                            <div key={idx} className="st-mistake-row">
                              <div className="st-mistake-wrong">• {m}</div>
                            </div>
                          ))}
                        </>
                      ) : (
                        <div className="st-clean-pill">
                          ✓ No mistakes logged on this attempt
                        </div>
                      )}

                      {(item.feedback || item.explanation) && (
                        <div className="st-mistake-row">
                          <div className="st-mistakes-label">Feedback</div>
                          <div style={{ color: "#d4d4d8", lineHeight: 1.55 }}>
                            {item.feedback || item.explanation}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="st-perf-item-actions">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.id)}
                      className="st-details-btn"
                    >
                      {isExpanded
                        ? "Hide Details ▲"
                        : item.mistakes.length > 0
                          ? `View Mistakes (${item.mistakes.length}) & Feedback ▼`
                          : "View Feedback ▼"}
                    </button>

                    <Link href={retryHref} className="st-retry-link">
                      Retry Teil &rarr;
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
