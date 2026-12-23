"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
  PracticeTeil,
} from "@/models/PracticeQuestion";
import {
  BOARD_FILTERS,
  LEVEL_FILTERS,
  RESULT_FILTERS,
  SKILL_DISPLAY_LABEL,
  SKILL_FILTERS,
  SORT_OPTIONS,
  filterAndSortAttempts,
  formatAttemptAnswer,
  formatDurationCompact,
  formatPerformanceDate,
  type ActivityAttemptMeta,
  type BoardFilter,
  type LevelFilter,
  type PerformanceCategory,
  type ResultFilter,
  type SkillFilter,
  type SortOrder,
} from "@/lib/performanceFilters";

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

interface ActivityMistakeItem {
  questionId: string;
  sentence: string;
  userAnswer: string;
  correctAnswer: string;
  translation: string;
  topic: string;
}

interface ActivityHistoryItem {
  id: string;
  createdAt: string;
  activityType: "grammar_sprint" | "pair_match";
  title: string;
  weekKey: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  bestStreak: number;
  xpAwarded: number;
  isReplay: boolean;
  mistakes: ActivityMistakeItem[];
  meta?: ActivityAttemptMeta | null;
}

interface ActivitySummary {
  totalSessions: number;
  averageAccuracy: number;
  totalMistakes: number;
  totalXpEarned: number;
}

interface PerformanceApiResponse {
  category: PerformanceCategory;
  skill: SkillFilter;
  wired: boolean;
  placeholderMessage: string | null;
  summary: PerformanceSummary;
  activitySummary?: ActivitySummary;
  counts: Record<PerformanceCategory, number>;
  history: PerformanceHistoryItem[];
  activityHistory?: ActivityHistoryItem[];
}

export default function StudentPerformancePage() {
  const router = useRouter();
  const [category, setCategory] = useState<PerformanceCategory>("practice");
  const [skillFilter, setSkillFilter] = useState<SkillFilter>("all");
  const [boardFilter, setBoardFilter] = useState<BoardFilter>("all");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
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

  function resetToolbarFilters() {
    setBoardFilter("all");
    setLevelFilter("all");
    setResultFilter("all");
    setSortOrder("newest");
  }

  const summary = payload?.summary;
  const activitySummary = payload?.activitySummary;
  const activityHistory = payload?.activityHistory ?? [];
  const counts = payload?.counts ?? { practice: 0, activity: 0, exam: 0 };

  const displayedHistory = useMemo(() => {
    const raw = payload?.history ?? [];
    if (category !== "practice") return raw;
    return filterAndSortAttempts(raw, {
      board: boardFilter,
      level: levelFilter,
      result: resultFilter,
      sort: sortOrder,
    });
  }, [payload?.history, category, boardFilter, levelFilter, resultFilter, sortOrder]);

  const displayedCount =
    category === "practice"
      ? displayedHistory.length
      : category === "activity"
        ? activityHistory.length
        : 0;

  const hasActiveToolbarFilter =
    boardFilter !== "all" ||
    levelFilter !== "all" ||
    resultFilter !== "all" ||
    sortOrder !== "newest";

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
            <p className="st-kpi-label">
              {category === "activity" ? "Avg Activity Accuracy" : "Overall Accuracy"}
            </p>
            <p className="st-kpi-val gold">
              {loading && !summary
                ? "—"
                : category === "activity"
                  ? `${activitySummary?.averageAccuracy ?? 0}%`
                  : `${summary?.overallAccuracy ?? 0}%`}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">
              {category === "activity" ? "Activity Sessions" : "Completed Drills"}
            </p>
            <p className="st-kpi-val">
              {loading && !summary
                ? "—"
                : category === "activity"
                  ? activitySummary?.totalSessions ?? 0
                  : summary?.totalAttempts ?? 0}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">Mistake Count</p>
            <p className="st-kpi-val">
              {loading && !summary
                ? "—"
                : category === "activity"
                  ? activitySummary?.totalMistakes ?? 0
                  : summary?.totalMistakes ?? 0}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">XP Earned</p>
            <p className="st-kpi-val gold">
              {loading && !summary
                ? "—"
                : category === "activity"
                  ? `+${(activitySummary?.totalXpEarned ?? 0).toLocaleString()} XP`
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
            <span>{displayedCount} Displayed</span>
          </div>
        </div>

        {/* Compact Filter & Sort Toolbar */}
        {category === "practice" && (
          <div className="st-perf-toolbar">
            <div className="st-perf-filter-row">
              <label className="st-perf-filter-group">
                <span className="st-perf-filter-label">Board</span>
                <select
                  aria-label="Exam Board Filter"
                  value={boardFilter}
                  onChange={(e) => setBoardFilter(e.target.value as BoardFilter)}
                  className="st-perf-select"
                >
                  {BOARD_FILTERS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="st-perf-filter-group">
                <span className="st-perf-filter-label">Level</span>
                <select
                  aria-label="CEFR Level Filter"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as LevelFilter)}
                  className="st-perf-select"
                >
                  {LEVEL_FILTERS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="st-perf-filter-group">
                <span className="st-perf-filter-label">Result</span>
                <select
                  aria-label="Result Filter"
                  value={resultFilter}
                  onChange={(e) => setResultFilter(e.target.value as ResultFilter)}
                  className="st-perf-select"
                >
                  {RESULT_FILTERS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="st-perf-filter-group">
                <span className="st-perf-filter-label">Sort</span>
                <select
                  aria-label="Sort Order"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                  className="st-perf-select"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {hasActiveToolbarFilter && (
              <button
                type="button"
                onClick={resetToolbarFilters}
                className="st-perf-reset-btn"
              >
                Reset
              </button>
            )}
          </div>
        )}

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
        ) : category === "exam" ? (
          <div className="st-glass-card">
            <div className="st-empty-state">
              <p style={{ margin: 0, color: "#e4e4e7", fontWeight: 600 }}>
                {payload?.placeholderMessage ||
                  "History for this module is not synced yet."}
              </p>
              <Link href="/exam/Mode" className="st-empty-cta">
                Open Exam Simulator &rarr;
              </Link>
            </div>
          </div>
        ) : category === "activity" ? (
          activityHistory.length === 0 ? (
            <div className="st-glass-card">
              <div className="st-empty-state">
                <p style={{ margin: 0, color: "#e4e4e7", fontWeight: 600 }}>
                  No Activity attempts logged yet — Play Weekly Grammar Sprint in Activity Space
                </p>
                <Link href="/students/Activity" className="st-empty-cta">
                  Open Activity Space &rarr;
                </Link>
              </div>
            </div>
          ) : (
            <div className="st-perf-list">
              {activityHistory.map((item) => {
                const isExpanded = Boolean(expandedIds[item.id]);
                const isPairMatch = item.activityType === "pair_match";
                const levelCount = item.meta?.levelResults?.length ?? 5;
                const totalMoves = item.meta?.totalMoves ?? 0;
                const timeStr = formatDurationCompact(
                  item.meta?.totalTimeSeconds
                );

                return (
                  <article key={item.id} className="st-perf-item">
                    <div className="st-perf-item-head">
                      <div>
                        <div className="st-perf-badges">
                          <span className="st-card-badge">{item.title}</span>
                          <span className="st-section-tag">{item.weekKey}</span>
                          {item.isReplay && (
                            <span className="st-section-tag">Replay</span>
                          )}
                          <span className="st-perf-date">
                            {formatPerformanceDate(item.createdAt)}
                          </span>
                        </div>
                        <h2 className="st-perf-title">
                          {isPairMatch
                            ? `${levelCount}/5 Levels · Score ${item.score} · ${totalMoves} Moves · ${timeStr}`
                            : `${item.score}/${item.totalQuestions} Correct · Best Streak ${item.bestStreak}`}
                        </h2>
                      </div>

                      <div className="st-perf-score-wrap">
                        <div style={{ marginBottom: 6 }}>
                          {item.accuracy >= 70 ? (
                            <span className="st-clean-pill">
                              {isPairMatch ? "✓ Strong Run" : "✓ Strong Sprint"}
                            </span>
                          ) : (
                            <span className="st-review-pill">✕ Needs Review</span>
                          )}
                        </div>
                        <div className="st-perf-score">{item.accuracy}%</div>
                        <div className="st-perf-result">
                          {item.isReplay ? "+0 XP (Replay)" : `+${item.xpAwarded} XP`}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="st-mistakes-list">
                        {item.mistakes.length > 0 ? (
                          <>
                            <div className="st-mistakes-label">
                              {isPairMatch
                                ? `Missed Words (${item.mistakes.length})`
                                : `Logged Mistakes (${item.mistakes.length})`}
                            </div>
                            {item.mistakes.map((m, idx) => (
                              <div key={`${m.questionId}-${idx}`} className="st-mistake-row">
                                <div style={{ color: "#f4f4f5", fontWeight: 600 }}>
                                  {m.sentence}
                                </div>
                                {!isPairMatch && (
                                  <div className="st-mistake-wrong">
                                    You: {m.userAnswer}
                                  </div>
                                )}
                                <div className="st-mistake-fix">
                                  {isPairMatch ? `English: ${m.correctAnswer}` : `Correct: ${m.correctAnswer}`}
                                </div>
                                <div className="st-mistake-note">
                                  {isPairMatch ? m.topic : `${m.topic} · ${m.translation}`}
                                </div>
                              </div>
                            ))}
                          </>
                        ) : (
                          <div className="st-clean-pill">
                            ✓ Perfect run — no mistakes logged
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
                          ? isPairMatch
                            ? "Hide Missed Words ▲"
                            : "Hide Mistakes ▲"
                          : item.mistakes.length > 0
                            ? isPairMatch
                              ? `View Missed Words (${item.mistakes.length}) ▼`
                              : `View Mistakes (${item.mistakes.length}) ▼`
                            : "View Details ▼"}
                      </button>

                      <Link
                        href={
                          isPairMatch
                            ? "/students/Activity/pair-match"
                            : "/students/Activity"
                        }
                        className="st-retry-link"
                      >
                        {isPairMatch ? "Open Pair Match →" : "Open Activity Space →"}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : displayedHistory.length === 0 ? (
          <div className="st-glass-card">
            <div className="st-empty-state">
              <p style={{ margin: 0, color: "#e4e4e7", fontWeight: 600 }}>
                {(payload?.history?.length ?? 0) > 0 && hasActiveToolbarFilter
                  ? "No attempts match the selected board, level, or result filters."
                  : skillFilter === "all"
                    ? "No practice attempts yet — Start a drill in Practice Hub"
                    : `No ${SKILL_DISPLAY_LABEL[skillFilter]} attempts logged yet.`}
              </p>
              {(payload?.history?.length ?? 0) > 0 && hasActiveToolbarFilter ? (
                <button
                  type="button"
                  onClick={resetToolbarFilters}
                  className="st-empty-cta"
                  style={{ border: "none", cursor: "pointer" }}
                >
                  Clear Filters
                </button>
              ) : (
                <Link href="/students/practice" className="st-empty-cta">
                  Start a drill in Practice Hub &rarr;
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="st-perf-list">
            {displayedHistory.map((item) => {
              const isExpanded = Boolean(expandedIds[item.id]);
              const retryHref = `/students/practice/${item.skill}/teil-${item.teil}?board=${item.examBoard}&level=${item.level}`;
              const answerPreview = formatAttemptAnswer(item.userAnswer);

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
                          {formatPerformanceDate(item.createdAt)}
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
