"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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

interface PracticeAttemptItem {
  id: string;
  createdAt: string;
  examBoard: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  questionTitle: string;
  prompt: string;
  passage: string;
  audioText: string;
  options: string[];
  explanation: string;
  userAnswer: unknown;
  correctAnswer: unknown;
  isCorrect: boolean;
  score: number;
  mistakes: string[];
  feedback: string;
  xpEarned: number;
  isRetry: boolean;
}

interface ActivityMistakeItem {
  questionId: string;
  sentence: string;
  userAnswer: string;
  correctAnswer: string;
  translation: string;
  topic: string;
}

interface ActivityAttemptItem {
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

type StudentDetailResponse = {
  student: {
    _id: string;
    name: string;
    email: string;
    avatar: string | null;
    status: string;
    xp: number;
    streak: number;
    batchName: string;
    batchCode: string;
    batchLevel: string;
  };
  ranks: {
    instituteRank: number;
    instituteTotal: number;
    batchRank: number | null;
    batchTotal: number;
  };
  summary: {
    overallAccuracy: number;
    completedDrills: number;
    mistakeCount: number;
    totalXpEarned: number;
    streak: number;
    skillBreakdown: Record<PracticeSkill, SkillBreakdown>;
  };
  activitySummary?: {
    totalSessions: number;
    averageAccuracy: number;
    totalMistakes: number;
    totalXpEarned: number;
  };
  counts: {
    practice: number;
    activity: number;
    exam: number;
  };
  practiceAttempts: PracticeAttemptItem[];
  activityAttempts: ActivityAttemptItem[];
  practiceActivities: {
    _id: string;
    title: string;
    xp: number;
    durationMin: number;
    date: string | null;
  }[];
  examResults: {
    _id: string;
    title: string;
    level: string;
    score: number;
    maxScore: number;
    status: string;
    date: string | null;
  }[];
};

export default function ExaminerStudentDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const studentId = params?.id ?? "";
  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [loadedId, setLoadedId] = useState<string>("");
  const [error, setError] = useState("");

  const [category, setCategory] = useState<PerformanceCategory>("practice");
  const [skillFilter, setSkillFilter] = useState<SkillFilter>("all");
  const [boardFilter, setBoardFilter] = useState<BoardFilter>("all");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    fetch(`/api/examiner/students/${studentId}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login/examiner");
          return;
        }
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(json.error || "Unable to load student");
        } else {
          setError("");
          setData(json as StudentDetailResponse);
        }
      })
      .catch(() => {
        if (active) setError("Unable to reach student performance service.");
      })
      .finally(() => {
        if (active) setLoadedId(studentId);
      });
    return () => {
      active = false;
    };
  }, [studentId, router]);

  const loading = Boolean(studentId) && loadedId !== studentId;

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function resetToolbarFilters() {
    setBoardFilter("all");
    setLevelFilter("all");
    setResultFilter("all");
    setSortOrder("newest");
  }

  const practiceAttempts = data?.practiceAttempts;
  const filteredAttempts = useMemo(() => {
    if (!practiceAttempts) return [];
    return filterAndSortAttempts(practiceAttempts, {
      skill: skillFilter,
      board: boardFilter,
      level: levelFilter,
      result: resultFilter,
      sort: sortOrder,
    });
  }, [
    practiceAttempts,
    skillFilter,
    boardFilter,
    levelFilter,
    resultFilter,
    sortOrder,
  ]);

  const hasActiveToolbarFilter =
    boardFilter !== "all" ||
    levelFilter !== "all" ||
    resultFilter !== "all" ||
    sortOrder !== "newest";

  const displayedCount =
    category === "practice"
      ? filteredAttempts.length
      : category === "activity"
        ? (data?.activityAttempts?.length ?? 0) +
          (data?.practiceActivities?.length ?? 0)
        : (data?.examResults.length ?? 0);

  const sectionTitle =
    category === "practice"
      ? skillFilter === "all"
        ? "Practice Attempt History"
        : `Practice · ${SKILL_DISPLAY_LABEL[skillFilter]}`
      : category === "activity"
        ? "Activity Log"
        : "Exam Results";

  const initials = (data?.student.name || "ST")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#060c0a] text-zinc-100 p-6 sm:p-8 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-40 right-[-10%] w-[520px] h-[520px] rounded-full bg-emerald-500/12 blur-[140px]" />

      <div className="max-w-6xl mx-auto relative z-10 space-y-6">
        <button
          type="button"
          onClick={() => router.push("/examiner")}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-emerald-300 transition"
        >
          <span>←</span>
          <span>Back to Teacher Console</span>
        </button>

        {loading && (
          <div className="py-16 text-center text-xs text-zinc-500">
            Loading student diagnostics...
          </div>
        )}

        {error && !loading && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* Top Student Profile Header Card */}
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md flex items-center justify-between gap-5 flex-wrap">
              <div className="flex items-center gap-4">
                {data.student.avatar ? (
                  <img
                    src={data.student.avatar}
                    alt={data.student.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-emerald-500/35"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold text-lg flex items-center justify-center">
                    {initials}
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-xl font-semibold text-white">
                      {data.student.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {data.student.batchLevel}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-zinc-400 mt-1">
                    {data.student.email} · {data.student.batchName} ({data.student.batchCode})
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 flex-wrap">
                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Institute Rank
                  </div>
                  <div className="text-lg font-mono font-semibold text-white">
                    #{data.ranks.instituteRank}
                    <span className="text-xs text-zinc-500 font-normal">
                      {" "}
                      / {data.ranks.instituteTotal}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Batch Rank
                  </div>
                  <div className="text-lg font-mono font-semibold text-white">
                    {data.ranks.batchRank ? `#${data.ranks.batchRank}` : "—"}
                    {data.ranks.batchTotal > 0 && (
                      <span className="text-xs text-zinc-500 font-normal">
                        {" "}
                        / {data.ranks.batchTotal}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right pl-4 border-l border-white/[0.08]">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Total XP
                  </div>
                  <div className="text-2xl font-mono font-semibold text-emerald-400">
                    {data.student.xp.toLocaleString()} XP
                  </div>
                </div>
              </div>
            </div>

            {/* Two-Column Layout matching Student Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
              {/* LEFT SIDEBAR */}
              <aside className="rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md p-4 space-y-4 lg:sticky lg:top-6">
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-zinc-500 px-1.5 mb-2">
                    Sections
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        { id: "practice", label: "Practice", count: data.counts.practice },
                        { id: "activity", label: "Activity", count: data.counts.activity },
                        { id: "exam", label: "Exam", count: data.counts.exam },
                      ] as const
                    ).map((sec) => {
                      const active = category === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => setCategory(sec.id)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold border transition ${
                            active
                              ? "bg-emerald-500/12 border-emerald-500/35 text-emerald-300"
                              : "bg-transparent border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                          }`}
                        >
                          <span>{sec.label}</span>
                          <span
                            className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                              active
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-white/[0.06] text-zinc-400"
                            }`}
                          >
                            {sec.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {category === "practice" && (
                  <>
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-zinc-500 px-1.5 mb-2">
                        Practice Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5 px-1">
                        {SKILL_FILTERS.map((sf) => {
                          const active = skillFilter === sf.id;
                          return (
                            <button
                              key={sf.id}
                              type="button"
                              onClick={() => setSkillFilter(sf.id)}
                              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition ${
                                active
                                  ? "bg-emerald-400 text-[#04140d] border-transparent font-bold"
                                  : "bg-black/40 border-white/[0.09] text-zinc-400 hover:text-zinc-100 hover:border-white/20"
                              }`}
                            >
                              {sf.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/[0.07] space-y-2">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                        Skill Breakdown
                      </div>
                      {(["lesen", "hoeren", "schreiben", "sprechen"] as const).map(
                        (sk) => {
                          const row = data.summary.skillBreakdown[sk];
                          return (
                            <div
                              key={sk}
                              className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/[0.05]"
                            >
                              <span className="text-zinc-400 font-semibold">
                                {SKILL_DISPLAY_LABEL[sk]} ({row.attempts})
                              </span>
                              <span className="font-mono font-bold text-emerald-400">
                                {row.attempts > 0 ? `${row.accuracy}%` : "—"}
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </>
                )}
              </aside>

              {/* MAIN CONTENT AREA */}
              <section className="space-y-4">
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                    <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                      {category === "activity"
                        ? "Avg Activity Accuracy"
                        : "Overall Accuracy"}
                    </div>
                    <div className="text-2xl font-mono font-semibold text-emerald-400 mt-1.5">
                      {category === "activity"
                        ? `${data.activitySummary?.averageAccuracy ?? 0}%`
                        : `${data.summary.overallAccuracy}%`}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                    <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                      {category === "activity"
                        ? "Activity Sessions"
                        : "Completed Drills"}
                    </div>
                    <div className="text-2xl font-mono font-semibold text-white mt-1.5">
                      {category === "activity"
                        ? data.activitySummary?.totalSessions ?? 0
                        : data.summary.completedDrills}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                    <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                      Mistake Count
                    </div>
                    <div className="text-2xl font-mono font-semibold text-white mt-1.5">
                      {category === "activity"
                        ? data.activitySummary?.totalMistakes ?? 0
                        : data.summary.mistakeCount}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                    <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                      XP Earned
                    </div>
                    <div className="text-2xl font-mono font-semibold text-emerald-400 mt-1.5">
                      +
                      {(category === "activity"
                        ? data.activitySummary?.totalXpEarned ?? 0
                        : data.summary.totalXpEarned
                      ).toLocaleString()}{" "}
                      XP
                    </div>
                  </div>
                </div>

                {/* Section Header */}
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                      Live Mistake &amp; Attempt Log
                    </div>
                    <h2 className="text-lg font-semibold text-white mt-0.5">
                      {sectionTitle}
                    </h2>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/[0.08] text-xs font-mono text-zinc-300">
                    <span>{data.summary.streak}d Streak</span>
                    <span className="text-zinc-600">·</span>
                    <span className="text-emerald-300">{displayedCount} Displayed</span>
                  </div>
                </div>

                {/* Filter & Sort Toolbar */}
                {category === "practice" && (
                  <div className="px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5 flex-wrap flex-1">
                      <label className="flex items-center gap-1.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Board
                        </span>
                        <select
                          aria-label="Exam Board Filter"
                          value={boardFilter}
                          onChange={(e) => setBoardFilter(e.target.value as BoardFilter)}
                          className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/[0.1] text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
                        >
                          {BOARD_FILTERS.map((opt) => (
                            <option key={opt.id} value={opt.id} className="bg-[#09120e]">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex items-center gap-1.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Level
                        </span>
                        <select
                          aria-label="CEFR Level Filter"
                          value={levelFilter}
                          onChange={(e) => setLevelFilter(e.target.value as LevelFilter)}
                          className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/[0.1] text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
                        >
                          {LEVEL_FILTERS.map((opt) => (
                            <option key={opt.id} value={opt.id} className="bg-[#09120e]">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex items-center gap-1.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Result
                        </span>
                        <select
                          aria-label="Result Filter"
                          value={resultFilter}
                          onChange={(e) => setResultFilter(e.target.value as ResultFilter)}
                          className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/[0.1] text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
                        >
                          {RESULT_FILTERS.map((opt) => (
                            <option key={opt.id} value={opt.id} className="bg-[#09120e]">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex items-center gap-1.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                          Sort
                        </span>
                        <select
                          aria-label="Sort Order"
                          value={sortOrder}
                          onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                          className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/[0.1] text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
                        >
                          {SORT_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id} className="bg-[#09120e]">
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
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/12 border border-emerald-500/35 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}

                {/* CONTENT BY ACTIVE SECTION */}
                {category === "practice" ? (
                  filteredAttempts.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-white/[0.03] border border-dashed border-white/[0.09] text-center space-y-3">
                      <p className="text-sm text-zinc-300 font-medium">
                        {data.practiceAttempts.length > 0
                          ? "No practice attempts match the selected filters."
                          : "No practice attempts logged for this student yet."}
                      </p>
                      {(hasActiveToolbarFilter || skillFilter !== "all") &&
                        data.practiceAttempts.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSkillFilter("all");
                              resetToolbarFilters();
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition"
                          >
                            Clear Filters
                          </button>
                        )}
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {filteredAttempts.map((item) => {
                        const isExpanded = Boolean(expandedIds[item.id]);
                        const studentAnswerText = formatAttemptAnswer(item.userAnswer);
                        const expectedAnswerText = formatAttemptAnswer(item.correctAnswer);

                        return (
                          <article
                            key={item.id}
                            className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-emerald-500/35 transition space-y-3.5"
                          >
                            <div className="flex items-start justify-between gap-4 flex-wrap">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                  <span className="px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                    {item.examBoard.toUpperCase()} {item.level}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white/[0.05] text-zinc-300 border border-white/[0.08]">
                                    {SKILL_DISPLAY_LABEL[item.skill]} · Teil {item.teil}
                                  </span>
                                  {item.isRetry && (
                                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/25">
                                      Retry
                                    </span>
                                  )}
                                  <span className="text-[11px] font-mono text-zinc-500">
                                    {formatPerformanceDate(item.createdAt)}
                                  </span>
                                </div>
                                <h3 className="text-base font-semibold text-white">
                                  {item.questionTitle}
                                </h3>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="mb-1.5">
                                  {item.isCorrect ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 border border-emerald-500/30 text-emerald-300">
                                      ✓ Correct
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/12 border border-rose-500/30 text-rose-300">
                                      ✕ Needs Review
                                    </span>
                                  )}
                                </div>
                                <div className="text-base font-mono font-bold text-emerald-400">
                                  {item.score}%
                                </div>
                                <div className="text-[11px] font-mono text-zinc-400">
                                  +{item.xpEarned} XP
                                </div>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="pt-3.5 border-t border-white/[0.07] space-y-2.5 text-xs">
                                {item.prompt && (
                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      Task Prompt
                                    </div>
                                    <div className="text-zinc-200 leading-relaxed whitespace-pre-wrap">
                                      {item.prompt}
                                    </div>
                                  </div>
                                )}

                                {item.passage && (
                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      Source Passage
                                    </div>
                                    <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                                      {item.passage}
                                    </div>
                                  </div>
                                )}

                                {item.audioText && (
                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      Audio Transcript
                                    </div>
                                    <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                                      {item.audioText}
                                    </div>
                                  </div>
                                )}

                                {item.options.length > 0 && (
                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      Options
                                    </div>
                                    <ul className="space-y-0.5 text-zinc-300">
                                      {item.options.map((opt, idx) => (
                                        <li key={idx}>{opt}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      Student Answer
                                    </div>
                                    <div
                                      className={
                                        item.isCorrect
                                          ? "text-emerald-300 leading-relaxed whitespace-pre-wrap"
                                          : "text-rose-300 leading-relaxed whitespace-pre-wrap"
                                      }
                                    >
                                      {studentAnswerText || "—"}
                                    </div>
                                  </div>

                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      Expected Answer
                                    </div>
                                    <div className="text-emerald-300 leading-relaxed whitespace-pre-wrap">
                                      {expectedAnswerText || "Rubric evaluated"}
                                    </div>
                                  </div>
                                </div>

                                {item.mistakes.length > 0 ? (
                                  <div className="p-3 rounded-xl bg-rose-500/[0.06] border border-rose-500/20 space-y-1.5">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-300">
                                      Logged Mistakes ({item.mistakes.length})
                                    </div>
                                    {item.mistakes.map((m, idx) => (
                                      <div key={idx} className="text-rose-200 leading-relaxed">
                                        • {m}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11.5px] font-semibold">
                                    ✓ No mistakes logged on this attempt
                                  </div>
                                )}

                                {(item.feedback || item.explanation) && (
                                  <div className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">
                                      AI Feedback &amp; Explanation
                                    </div>
                                    <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                                      {item.feedback || item.explanation}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => toggleExpanded(item.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50 border border-white/[0.09] text-xs font-semibold text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/35 transition"
                              >
                                {isExpanded
                                  ? "Hide Mistakes & Feedback ▲"
                                  : item.mistakes.length > 0
                                    ? `View Mistakes (${item.mistakes.length}) & Feedback ▼`
                                    : "View Mistakes & Feedback ▼"}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )
                ) : category === "activity" ? (
                  (data.activityAttempts?.length ?? 0) === 0 &&
                  data.practiceActivities.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-white/[0.03] border border-dashed border-white/[0.09] text-center text-xs text-zinc-500">
                      No activity sessions recorded yet
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {(data.activityAttempts ?? []).map((item) => {
                        const isExpanded = Boolean(expandedIds[item.id]);
                        const isPairMatch = item.activityType === "pair_match";
                        const levelCount = item.meta?.levelResults?.length ?? 5;
                        const totalMoves = item.meta?.totalMoves ?? 0;
                        const timeStr = formatDurationCompact(
                          item.meta?.totalTimeSeconds
                        );

                        return (
                          <article
                            key={item.id}
                            className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-emerald-500/35 transition space-y-3.5"
                          >
                            <div className="flex items-start justify-between gap-4 flex-wrap">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                  <span className="px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                    {item.title}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white/[0.05] text-zinc-300 border border-white/[0.08]">
                                    {item.weekKey}
                                  </span>
                                  {item.isReplay && (
                                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/25">
                                      Replay
                                    </span>
                                  )}
                                  <span className="text-[11px] font-mono text-zinc-500">
                                    {formatPerformanceDate(item.createdAt)}
                                  </span>
                                </div>
                                <h3 className="text-base font-semibold text-white">
                                  {isPairMatch
                                    ? `${levelCount}/5 Levels · Score ${item.score} · ${totalMoves} Moves · ${timeStr}`
                                    : `${item.score}/${item.totalQuestions} Correct · Best Streak ${item.bestStreak}`}
                                </h3>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="mb-1.5">
                                  {item.accuracy >= 70 ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 border border-emerald-500/30 text-emerald-300">
                                      {isPairMatch ? "✓ Strong Run" : "✓ Strong Sprint"}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/12 border border-rose-500/30 text-rose-300">
                                      ✕ Needs Review
                                    </span>
                                  )}
                                </div>
                                <div className="text-base font-mono font-bold text-emerald-400">
                                  {item.accuracy}%
                                </div>
                                <div className="text-[11px] font-mono text-zinc-400">
                                  {item.isReplay ? "+0 XP (Replay)" : `+${item.xpAwarded} XP`}
                                </div>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="pt-3.5 border-t border-white/[0.07] space-y-2.5 text-xs">
                                {item.mistakes.length > 0 ? (
                                  <div className="space-y-2">
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-300">
                                      {isPairMatch
                                        ? `Missed Words (${item.mistakes.length})`
                                        : `Logged Mistakes (${item.mistakes.length})`}
                                    </div>
                                    {item.mistakes.map((m, idx) => (
                                      <div
                                        key={`${m.questionId}-${idx}`}
                                        className="p-3 rounded-xl bg-black/45 border border-white/[0.06] space-y-1"
                                      >
                                        <div className="text-white font-semibold">
                                          {m.sentence}
                                        </div>
                                        <div className="flex flex-wrap gap-3">
                                          {!isPairMatch && (
                                            <span className="text-rose-300">
                                              Student: {m.userAnswer}
                                            </span>
                                          )}
                                          <span className="text-emerald-300 font-semibold">
                                            {isPairMatch
                                              ? `English: ${m.correctAnswer}`
                                              : `Correct: ${m.correctAnswer}`}
                                          </span>
                                        </div>
                                        <div className="text-zinc-400">
                                          {isPairMatch
                                            ? m.topic
                                            : `${m.topic} · ${m.translation}`}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11.5px] font-semibold">
                                    ✓ Perfect run — no mistakes logged
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => toggleExpanded(item.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50 border border-white/[0.09] text-xs font-semibold text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/35 transition"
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
                            </div>
                          </article>
                        );
                      })}

                      {data.practiceActivities.map((act) => (
                        <div
                          key={act._id}
                          className="px-4 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-medium text-white">
                              {act.title}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                              {act.date ? formatPerformanceDate(act.date) : "—"}
                              {act.durationMin > 0 ? ` · ${act.durationMin} min` : ""}
                            </div>
                          </div>
                          <span className="text-xs font-mono font-semibold text-emerald-400">
                            +{act.xp} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                ) : data.examResults.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white/[0.03] border border-dashed border-white/[0.09] text-center text-xs text-zinc-500">
                    No exam results recorded yet
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.examResults.map((ex) => (
                      <div
                        key={ex._id}
                        className="px-4 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-white">
                            {ex.title}
                          </div>
                          <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                            {ex.level} ·{" "}
                            {ex.date ? formatPerformanceDate(ex.date) : "—"}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-mono font-semibold text-emerald-400">
                            {ex.score}/{ex.maxScore}
                          </div>
                          <div className="text-[10px] text-zinc-400">{ex.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
