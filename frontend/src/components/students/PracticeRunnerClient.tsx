"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getSectionMetadata,
  parseBoard,
  parseLevel,
} from "@/lib/practiceConfig";
import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
  PracticeTeil,
} from "@/models/PracticeQuestion";
import { useStudentData } from "./StudentContext";
import AudioPlayerCard from "./practice/AudioPlayerCard";
import SpeechRecorderCard from "./practice/SpeechRecorderCard";
import "@/app/students/practice/practice.css";

interface PracticeQuestionItem {
  id: string;
  examBoard: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  questionType: string;
  maxAudioPlays: number | null;
  title: string;
  instruction: string;
  passage: string | null;
  audioText: string | null;
  audioUrl: string | null;
  formFields?: { label: string; key: string }[];
  options?: string[];
  checklistPoints?: string[];
  order: number;
  latestAttempt: {
    isCorrect: boolean;
    score: number;
    xpEarned: number;
    createdAt: string;
  } | null;
}

interface FieldEvaluationResult {
  key: string;
  label: string;
  userValue: string;
  expected: string;
  isMatch: boolean;
}

interface RubricResult {
  taskCompletion: number;
  grammar: number;
  vocabulary: number;
}

interface SubmitApiResponse {
  isCorrect: boolean;
  score: number;
  correctAnswer?: string | boolean;
  audioTranscript?: string;
  fieldResults?: FieldEvaluationResult[];
  rubric?: RubricResult;
  inlineMatches?: {
    message: string;
    offset: number;
    length: number;
    replacements: string[];
  }[];
  suggestedCorrection?: string;
  modelAnswer?: string;
  explanation: string;
  mistakes: string[];
  feedback: string;
  xpEarned: number;
  streak: number;
  totalXp: number;
}

interface SessionAttemptRecord {
  question: PracticeQuestionItem;
  result: SubmitApiResponse;
}

type QuestionMode = "daily" | "mistakes" | "retry";

interface QuestionsApiResponse {
  board: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  mode: QuestionMode;
  questions: PracticeQuestionItem[];
  completedToday: boolean;
  nextRefreshAt: string;
  mistakeCount: number;
  remainingUnseenCount: number;
  totalMasteredCount: number;
  totalQuestionsCount: number;
  isRetrySession: boolean;
}

const TARGET_WORDS_BY_LEVEL: Record<CefrLevel, number> = {
  A1: 25,
  A2: 45,
  B1: 80,
  B2: 120,
};

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatHms(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")}`;
}

function parseModeParam(raw: string | null): QuestionMode {
  const lower = (raw || "").toLowerCase();
  if (lower === "mistakes") return "mistakes";
  if (lower === "retry") return "retry";
  return "daily";
}

function normalizeChoicePrefix(value: string) {
  return value.trim().toLowerCase().match(/^([a-d])\)/)?.[1] ?? null;
}

export default function PracticeRunnerClient({
  skill,
  teil,
}: {
  skill: PracticeSkill;
  teil: PracticeTeil;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: studentData, refresh: refreshStudent } = useStudentData();

  const board = parseBoard(searchParams.get("board"));
  const fallbackLevel = parseLevel(studentData?.student.targetLevel, "B1");
  const level = searchParams.get("level")
    ? parseLevel(searchParams.get("level"), fallbackLevel)
    : fallbackLevel;

  const [mode, setMode] = useState<QuestionMode>(() =>
    parseModeParam(searchParams.get("mode"))
  );
  const [reloadNonce, setReloadNonce] = useState(0);

  const [allQuestions, setAllQuestions] = useState<PracticeQuestionItem[]>([]);
  const [queue, setQueue] = useState<PracticeQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Daily refresh & retry metadata
  const [completedToday, setCompletedToday] = useState(false);
  const [nextRefreshAt, setNextRefreshAt] = useState<string | null>(null);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [totalMasteredCount, setTotalMasteredCount] = useState(0);
  const [isRetrySession, setIsRetrySession] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Per-question interactive input state
  const [boolChoice, setBoolChoice] = useState<boolean | null>(null);
  const [optionChoice, setOptionChoice] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [writingText, setWritingText] = useState("");
  const [speakingTranscript, setSpeakingTranscript] = useState("");
  const [checkedPoints, setCheckedPoints] = useState<string[]>([]);

  // Submission & feedback state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<SubmitApiResponse | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  // Session summary tracking
  const [sessionRecords, setSessionRecords] = useState<SessionAttemptRecord[]>([]);
  const [showSummary, setShowSummary] = useState(false);

  // Optional exam countdown timer
  const initialSeconds = skill === "schreiben" ? 900 : 600;
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  function resetQuestionInputs() {
    setBoolChoice(null);
    setOptionChoice(null);
    setFormValues({});
    setWritingText("");
    setSpeakingTranscript("");
    setCheckedPoints([]);
    setSubmitError(null);
    setCurrentResult(null);
    setTranscriptOpen(false);
  }

  useEffect(() => {
    let active = true;
    async function loadQuestions() {
      setLoading(true);
      setLoadError(null);
      try {
        const qs = new URLSearchParams({
          board,
          level,
          skill,
          teil: String(teil),
          mode,
        });
        const res = await fetch(`/api/practice/questions?${qs.toString()}`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          router.push("/login/student");
          return;
        }

        const json = await res.json();
        if (!res.ok) {
          if (active) setLoadError(json.error || "Unable to load practice questions.");
          return;
        }

        if (active) {
          const payload = json as QuestionsApiResponse;
          const items = payload.questions || [];
          setAllQuestions(items);
          setQueue(items);
          setCurrentIndex(0);
          setSessionRecords([]);
          setShowSummary(false);
          setCompletedToday(Boolean(payload.completedToday));
          setNextRefreshAt(payload.nextRefreshAt || null);
          setMistakeCount(Number(payload.mistakeCount || 0));
          setTotalMasteredCount(Number(payload.totalMasteredCount || 0));
          setIsRetrySession(Boolean(payload.isRetrySession));
          resetQuestionInputs();
          setSecondsLeft(skill === "schreiben" ? 900 : 600);
        }
      } catch {
        if (active) setLoadError("Unable to connect to the practice service.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuestions();
    return () => {
      active = false;
    };
  }, [board, level, skill, teil, mode, reloadNonce, router]);

  useEffect(() => {
    if (!nextRefreshAt || (!completedToday && !showSummary)) {
      return;
    }
    const targetMs = new Date(nextRefreshAt).getTime();
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs) {
        window.clearInterval(id);
        setMode("daily");
        setReloadNonce((n) => n + 1);
      }
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [nextRefreshAt, completedToday, showSummary]);

  useEffect(() => {
    if (!timerEnabled || showSummary || loading || queue.length === 0) {
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [timerEnabled, showSummary, loading, queue.length]);

  const sectionMeta = getSectionMetadata(board, level, skill);
  const overviewHref = `/students/practice/${skill}?board=${board}&level=${level}`;
  const currentQuestion = queue[currentIndex] ?? null;

  const isFormTask = Boolean(currentQuestion?.formFields && currentQuestion.formFields.length > 0);
  const isGuidedTask = Boolean(
    !isFormTask &&
      currentQuestion &&
      (currentQuestion.skill === "schreiben" || currentQuestion.skill === "sprechen")
  );
  const isMultipleChoice = Boolean(
    currentQuestion?.options && currentQuestion.options.length > 0
  );
  const isTrueFalse = Boolean(
    currentQuestion && !isFormTask && !isGuidedTask && !isMultipleChoice
  );

  const canSubmit = useMemo(() => {
    if (!currentQuestion || submitting || currentResult) return false;
    if (isTrueFalse) return boolChoice !== null;
    if (isMultipleChoice) return Boolean(optionChoice);
    if (isFormTask && currentQuestion.formFields) {
      return currentQuestion.formFields.some(
        (f) => (formValues[f.key] || "").trim().length > 0
      );
    }
    if (currentQuestion.skill === "schreiben") {
      return writingText.trim().length > 0;
    }
    if (currentQuestion.skill === "sprechen") {
      return speakingTranscript.trim().length > 0;
    }
    return false;
  }, [
    currentQuestion,
    submitting,
    currentResult,
    isTrueFalse,
    isMultipleChoice,
    isFormTask,
    boolChoice,
    optionChoice,
    formValues,
    writingText,
    speakingTranscript,
  ]);

  async function handleSubmitAnswer() {
    if (!currentQuestion || !canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);

    let userAnswer: unknown;
    if (isTrueFalse) {
      userAnswer = boolChoice;
    } else if (isMultipleChoice) {
      userAnswer = optionChoice;
    } else if (isFormTask) {
      userAnswer = formValues;
    } else if (currentQuestion.skill === "schreiben") {
      userAnswer = { text: writingText, checkedPoints };
    } else {
      userAnswer = { transcript: speakingTranscript, checkedPoints };
    }

    try {
      const res = await fetch("/api/practice/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          userAnswer,
          isRetry: isRetrySession,
        }),
      });

      if (res.status === 401) {
        router.push("/login/student");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Failed to evaluate your answer.");
        return;
      }

      const result = data as SubmitApiResponse;
      setCurrentResult(result);
      setSessionRecords((prev) => [...prev, { question: currentQuestion, result }]);

      // Update live mistake counter for summary/completion actions
      const wasWrongBefore = currentQuestion.latestAttempt?.isCorrect === false;
      if (!result.isCorrect && !wasWrongBefore) {
        setMistakeCount((c) => c + 1);
      } else if (result.isCorrect && wasWrongBefore) {
        setMistakeCount((c) => Math.max(0, c - 1));
      }

      // Sync navbar XP/Streak and Next.js cache immediately
      await refreshStudent();
      router.refresh();
    } catch {
      setSubmitError("Could not reach the grading server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleNextQuestion() {
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((prev) => prev + 1);
      resetQuestionInputs();
    } else {
      setShowSummary(true);
    }
  }

  function launchMode(nextMode: QuestionMode) {
    setMode(nextMode);
    setReloadNonce((n) => n + 1);
  }

  function handleRetryAction() {
    if (mistakeCount > 0) {
      launchMode("mistakes");
      return;
    }
    const missed = sessionRecords
      .filter((r) => !r.result.isCorrect)
      .map((r) => r.question);
    if (missed.length > 0) {
      setQueue(missed);
      setCurrentIndex(0);
      setSessionRecords([]);
      setShowSummary(false);
      resetQuestionInputs();
      return;
    }
    if (allQuestions.length > 0) {
      launchMode("retry");
    }
  }

  const msUntilRefresh = nextRefreshAt
    ? Math.max(0, new Date(nextRefreshAt).getTime() - nowMs)
    : 0;

  function toggleChecklistPoint(pt: string) {
    if (currentResult) return;
    setCheckedPoints((prev) =>
      prev.includes(pt) ? prev.filter((item) => item !== pt) : [...prev, pt]
    );
  }

  // Summary calculations
  const totalAttempted = sessionRecords.length;
  const correctTotal = sessionRecords.filter((r) => r.result.isCorrect).length;
  const avgScore =
    totalAttempted > 0
      ? Math.round(
          sessionRecords.reduce((sum, r) => sum + r.result.score, 0) /
            totalAttempted
        )
      : 0;
  const accuracyPct =
    totalAttempted > 0 ? Math.round((correctTotal / totalAttempted) * 100) : 0;
  const sessionXp = sessionRecords.reduce((sum, r) => sum + r.result.xpEarned, 0);
  const sessionMistakes = sessionRecords.filter(
    (r) => !r.result.isCorrect || r.result.mistakes.length > 0
  );

  const maxTeilForSkill = sectionMeta.teile.length;
  const nextTeilHref =
    teil < maxTeilForSkill
      ? `/students/practice/${skill}/teil-${teil + 1}?board=${board}&level=${level}`
      : null;

  const progressPct =
    queue.length > 0
      ? Math.round(
          ((currentIndex + (currentResult || showSummary ? 1 : 0)) / queue.length) *
            100
        )
      : 0;

  const wordCount = writingText.trim().split(/\s+/).filter(Boolean).length;
  const minTargetWords = TARGET_WORDS_BY_LEVEL[level];

  function renderOptionCards(q: PracticeQuestionItem) {
    if (isTrueFalse) {
      return (
        <div className="pr-tf-grid">
          {([true, false] as const).map((val) => {
            const label = val ? "Richtig (True)" : "Falsch (False)";
            const isSelected = boolChoice === val;
            let stateClass = "";
            if (currentResult && typeof currentResult.correctAnswer === "boolean") {
              if (currentResult.correctAnswer === val) {
                stateClass = "correct";
              } else if (isSelected && currentResult.correctAnswer !== val) {
                stateClass = "wrong";
              }
            } else if (isSelected) {
              stateClass = "selected";
            }

            return (
              <button
                key={String(val)}
                type="button"
                disabled={Boolean(currentResult)}
                onClick={() => setBoolChoice(val)}
                className={`pr-choice-card ${stateClass}`}
              >
                <span>{label}</span>
                {currentResult && currentResult.correctAnswer === val && (
                  <span className="pr-choice-tag">Correct</span>
                )}
                {currentResult &&
                  isSelected &&
                  currentResult.correctAnswer !== val && (
                    <span className="pr-choice-tag">Your pick</span>
                  )}
              </button>
            );
          })}
        </div>
      );
    }

    if (isMultipleChoice && q.options) {
      const expectedStr =
        typeof currentResult?.correctAnswer === "string"
          ? currentResult.correctAnswer
          : null;

      return (
        <div className="pr-mc-list">
          {q.options.map((opt, idx) => {
            const isSelected = optionChoice === opt;
            const isExpected = Boolean(
              expectedStr &&
                (opt.trim().toLowerCase() === expectedStr.trim().toLowerCase() ||
                  (normalizeChoicePrefix(opt) &&
                    normalizeChoicePrefix(opt) === normalizeChoicePrefix(expectedStr)))
            );

            let stateClass = "";
            if (currentResult && expectedStr) {
              if (isExpected) {
                stateClass = "correct";
              } else if (isSelected && !isExpected) {
                stateClass = "wrong";
              }
            } else if (isSelected) {
              stateClass = "selected";
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={Boolean(currentResult)}
                onClick={() => setOptionChoice(opt)}
                className={`pr-choice-card ${stateClass}`}
              >
                <span>{opt}</span>
                {currentResult && isExpected && (
                  <span className="pr-choice-tag">Correct</span>
                )}
                {currentResult && isSelected && !isExpected && (
                  <span className="pr-choice-tag">Your pick</span>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    return null;
  }

  function renderFeedbackBlock() {
    if (!currentResult || !currentQuestion) return null;

    return (
      <div className={`pr-feedback-card ${currentResult.isCorrect ? "ok" : "err"}`}>
        <div className="pr-feedback-head">
          <h3 className="pr-feedback-title">
            {currentResult.isCorrect
              ? `✓ Correct · ${currentResult.score}%`
              : `✕ Needs Review · ${currentResult.score}%`}
          </h3>
          <span className="pr-xp-badge">+{currentResult.xpEarned} XP</span>
        </div>

        <p className="pr-about-desc" style={{ color: "#e4e4e7" }}>
          {currentResult.feedback || currentResult.explanation}
        </p>

        {currentResult.rubric && (
          <div className="pr-rubric-grid">
            <div className="pr-rubric-tile">
              <div className="pr-rubric-label">Task Completion</div>
              <div className="pr-rubric-val">
                {currentResult.rubric.taskCompletion}%
              </div>
            </div>
            <div className="pr-rubric-tile">
              <div className="pr-rubric-label">Grammar</div>
              <div className="pr-rubric-val">{currentResult.rubric.grammar}%</div>
            </div>
            <div className="pr-rubric-tile">
              <div className="pr-rubric-label">Vocabulary</div>
              <div className="pr-rubric-val">
                {currentResult.rubric.vocabulary}%
              </div>
            </div>
          </div>
        )}

        {currentResult.mistakes.length > 0 && (
          <div className="pr-mistakes-list">
            <div className="pr-mistakes-label">Logged Feedback &amp; Corrections</div>
            {currentResult.mistakes.map((m, idx) => (
              <div key={idx} className="pr-mistake-row">
                <span className="st-mistake-wrong">• {m}</span>
              </div>
            ))}
          </div>
        )}

        {currentResult.suggestedCorrection && (
          <div className="pr-correction-box">
            <strong>Suggested Correction:</strong>
            <div style={{ marginTop: 4 }}>{currentResult.suggestedCorrection}</div>
          </div>
        )}

        {currentResult.modelAnswer && (
          <div className="pr-correction-box">
            <strong>Model CEFR {level} Response:</strong>
            <div style={{ marginTop: 4 }}>{currentResult.modelAnswer}</div>
          </div>
        )}

        {currentQuestion.skill === "hoeren" &&
          (currentResult.audioTranscript || currentQuestion.audioText) && (
            <div className="pr-transcript-drawer">
              <button
                type="button"
                onClick={() => setTranscriptOpen((prev) => !prev)}
                className="pr-transcript-toggle"
              >
                <span>
                  {transcriptOpen
                    ? "Hide German Transcript"
                    : "Show German Transcript"}
                </span>
                <span>{transcriptOpen ? "▲" : "▼"}</span>
              </button>
              {transcriptOpen && (
                <div className="pr-transcript-body">
                  {currentResult.audioTranscript || currentQuestion.audioText}
                </div>
              )}
            </div>
          )}

        {currentResult.explanation &&
          currentResult.feedback !== currentResult.explanation && (
            <div className="pr-about-desc" style={{ fontSize: 12.5 }}>
              <strong>Explanation:</strong> {currentResult.explanation}
            </div>
          )}
      </div>
    );
  }

  return (
    <div className="pr-shell">
      {/* TOP BAR */}
      <div className="pr-runner-topbar">
        <div className="pr-runner-topbar-row">
          <div className="pr-sub-left">
            <Link href={overviewHref} className="pr-back-link">
              &larr; Back to {sectionMeta.germanTitle} Overview
            </Link>

            <div className="pr-title-divider" />

            <div className="pr-skill-title-wrap">
              <h1 className="pr-skill-title">
                {sectionMeta.germanTitle} · Teil {teil}
              </h1>
              <span className="pr-track-badge">
                {board.toUpperCase()} {level} · Teil {teil}
              </span>
            </div>
          </div>

          <div className="pr-runner-meta-right">
            {queue.length > 0 && !showSummary && (
              <span className="pr-stepper-pill">
                Question {currentIndex + 1} of {queue.length}
              </span>
            )}

            <button
              type="button"
              onClick={() => setTimerEnabled((prev) => !prev)}
              className={`pr-timer-btn ${timerEnabled ? "active" : ""} ${
                timerEnabled && secondsLeft <= 60 ? "low" : ""
              }`}
              title="Toggle exam countdown timer"
            >
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>
                {timerEnabled ? formatCountdown(secondsLeft) : "Timer Off"}
              </span>
            </button>
          </div>
        </div>

        <div className="pr-runner-progress-track">
          <div
            className="pr-runner-progress-fill"
            style={{ width: `${showSummary ? 100 : progressPct}%` }}
          />
        </div>
      </div>

      {loadError && (
        <div
          className="pr-runner-card"
          style={{ borderColor: "rgba(251, 113, 133, 0.35)", color: "#fda4af" }}
        >
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="pr-skeleton">
          Loading {board.toUpperCase()} {level} {sectionMeta.germanTitle} Teil{" "}
          {teil} runner...
        </div>
      ) : completedToday && queue.length === 0 ? (
        /* DAILY COMPLETION CARD WITH LIVE MIDNIGHT COUNTDOWN */
        <section className="pr-complete-card">
          <div>
            <span className="pr-eyebrow">
              Daily Set Complete · {board.toUpperCase()} {level}
            </span>
            <h2 className="pr-about-title" style={{ marginTop: 4 }}>
              {sectionMeta.germanTitle} · Teil {teil} Done for Today
            </h2>
            <p className="pr-about-desc" style={{ marginTop: 6 }}>
              You have completed all available unseen questions for today (
              {totalMasteredCount} mastered in this Teil).
            </p>
          </div>

          {nextRefreshAt && (
            <div className="pr-countdown-box">
              <div className="pr-countdown-label">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>Next fresh questions unlock in</span>
              </div>
              <span className="pr-countdown-clock">{formatHms(msUntilRefresh)}</span>
            </div>
          )}

          <div className="pr-actions-row">
            <div className="pr-sub-controls">
              {mistakeCount > 0 ? (
                <button
                  type="button"
                  onClick={() => launchMode("mistakes")}
                  className="pr-btn-primary"
                >
                  Retry Mistakes ({mistakeCount})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => launchMode("retry")}
                  className="pr-btn-primary"
                >
                  Retry Section (Practice Only)
                </button>
              )}

              {nextTeilHref && (
                <Link href={nextTeilHref} className="pr-btn-ghost">
                  Next Teil &rarr;
                </Link>
              )}
            </div>

            <Link href={overviewHref} className="pr-btn-ghost">
              &larr; Back to {sectionMeta.germanTitle} Overview
            </Link>
          </div>
        </section>
      ) : queue.length === 0 ? (
        <div className="pr-runner-card">
          <p className="pr-about-desc">
            {mode === "mistakes"
              ? "No outstanding mistakes to retry in this Teil!"
              : `No questions available for ${board.toUpperCase()} ${level} ${sectionMeta.germanTitle} Teil ${teil}.`}
          </p>
          <div className="pr-sub-controls">
            {mode !== "daily" && (
              <button
                type="button"
                onClick={() => launchMode("daily")}
                className="pr-btn-primary"
              >
                Back to Daily Set
              </button>
            )}
            <Link href={overviewHref} className="pr-btn-ghost">
              &larr; Back to {sectionMeta.germanTitle} Overview
            </Link>
          </div>
        </div>
      ) : showSummary ? (
        /* END-OF-SET SESSION SUMMARY SCREEN */
        <section className="pr-summary-card">
          <div>
            <span className="pr-eyebrow">
              {isRetrySession ? "Practice Retry Complete" : "Session Complete"} ·{" "}
              {board.toUpperCase()} {level}
            </span>
            <h2 className="pr-about-title" style={{ marginTop: 4 }}>
              {sectionMeta.germanTitle} · Teil {teil} Summary
            </h2>
          </div>

          <div className="pr-summary-kpis">
            <div className="pr-summary-kpi">
              <p className="pr-summary-kpi-label">Total Score</p>
              <p className="pr-summary-kpi-val blue">{avgScore}%</p>
            </div>
            <div className="pr-summary-kpi">
              <p className="pr-summary-kpi-label">Accuracy</p>
              <p className="pr-summary-kpi-val">
                {accuracyPct}% ({correctTotal}/{totalAttempted})
              </p>
            </div>
            <div className="pr-summary-kpi">
              <p className="pr-summary-kpi-label">
                {isRetrySession ? "Practice Mode" : "XP Earned"}
              </p>
              <p className="pr-summary-kpi-val gold">
                {isRetrySession ? "0 XP (Retry)" : `+${sessionXp} XP`}
              </p>
            </div>
          </div>

          {nextRefreshAt && (
            <div className="pr-countdown-box">
              <div className="pr-countdown-label">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>Next fresh questions unlock in</span>
              </div>
              <span className="pr-countdown-clock">{formatHms(msUntilRefresh)}</span>
            </div>
          )}

          <div className="pr-summary-mistakes">
            <div className="pr-mistakes-label">
              {sessionMistakes.length === 0
                ? "Mistakes in This Session (0)"
                : `Mistakes & Review Items (${sessionMistakes.length})`}
            </div>

            {sessionMistakes.length === 0 ? (
              <div className="pr-correction-box">
                Perfect run! Every question in this set passed cleanly.
              </div>
            ) : (
              sessionMistakes.map((rec) => (
                <div key={rec.question.id} className="pr-summary-mistake-item">
                  <strong>
                    Q{rec.question.order}: {rec.question.title} ({rec.result.score}%)
                  </strong>
                  {rec.result.mistakes.map((m, i) => (
                    <span key={i} className="st-mistake-wrong">
                      • {m}
                    </span>
                  ))}
                  <span style={{ color: "#a1a1aa", fontSize: 12 }}>
                    {rec.result.explanation}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="pr-actions-row">
            <div className="pr-sub-controls">
              <button
                type="button"
                onClick={handleRetryAction}
                className="pr-btn-primary"
              >
                {mistakeCount > 0
                  ? `Retry Mistakes (${mistakeCount})`
                  : "Retry Section (Practice Only)"}
              </button>

              {nextTeilHref && (
                <Link href={nextTeilHref} className="pr-btn-ghost">
                  Next Teil &rarr;
                </Link>
              )}
            </div>

            <Link href={overviewHref} className="pr-btn-ghost">
              &larr; Back to {sectionMeta.germanTitle} Overview
            </Link>
          </div>
        </section>
      ) : currentQuestion ? (
        /* ACTIVE QUESTION RUNNER BY SKILL */
        <>
          {currentQuestion.skill === "lesen" ? (
            /* 2. LESEN SPLIT DESKTOP LAYOUT */
            <div className="pr-split-layout">
              <section className="pr-passage-panel">
                <div>
                  <span className="pr-eyebrow">
                    Question {currentQuestion.order} · Reading Text
                  </span>
                  <h2 className="pr-runner-title" style={{ marginTop: 4 }}>
                    {currentQuestion.title}
                  </h2>
                </div>
                <div className="pr-passage-body">
                  {currentQuestion.passage || currentQuestion.instruction}
                </div>
              </section>

              <section className="pr-question-panel">
                <div>
                  <span className="pr-eyebrow">Task</span>
                  <div className="pr-runner-instruction" style={{ marginTop: 6 }}>
                    {currentQuestion.instruction}
                  </div>
                </div>

                {renderOptionCards(currentQuestion)}

                {submitError && <div className="pr-field-hint err">{submitError}</div>}
                {renderFeedbackBlock()}

                <div className="pr-actions-row">
                  {!currentResult ? (
                    <button
                      type="button"
                      disabled={!canSubmit}
                      onClick={handleSubmitAnswer}
                      className="pr-btn-primary"
                    >
                      {submitting ? "Checking..." : "Submit Answer"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="pr-btn-primary"
                    >
                      {currentIndex + 1 < queue.length
                        ? "Next Question →"
                        : "View Session Summary →"}
                    </button>
                  )}
                </div>
              </section>
            </div>
          ) : currentQuestion.skill === "hoeren" ? (
            /* 3. HÖREN LISTENING RUNNER */
            <section className="pr-single-panel">
              <div>
                <span className="pr-eyebrow">
                  Question {currentQuestion.order} · Listening
                </span>
                <h2 className="pr-runner-title" style={{ marginTop: 4 }}>
                  {currentQuestion.title}
                </h2>
              </div>

              <AudioPlayerCard
                key={currentQuestion.id}
                audioUrl={currentQuestion.audioUrl}
                audioText={currentQuestion.audioText}
                maxAudioPlays={currentQuestion.maxAudioPlays ?? 2}
                submitted={Boolean(currentResult)}
              />

              <div className="pr-runner-instruction">{currentQuestion.instruction}</div>

              {renderOptionCards(currentQuestion)}

              {submitError && <div className="pr-field-hint err">{submitError}</div>}
              {renderFeedbackBlock()}

              <div className="pr-actions-row">
                {!currentResult ? (
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmitAnswer}
                    className="pr-btn-primary"
                  >
                    {submitting ? "Checking..." : "Submit Answer"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="pr-btn-primary"
                  >
                    {currentIndex + 1 < queue.length
                      ? "Next Question →"
                      : "View Session Summary →"}
                  </button>
                )}
              </div>
            </section>
          ) : currentQuestion.skill === "schreiben" ? (
            /* 4. SCHREIBEN WRITING RUNNER */
            <section className="pr-single-panel">
              <div>
                <span className="pr-eyebrow">
                  Question {currentQuestion.order} · Writing
                </span>
                <h2 className="pr-runner-title" style={{ marginTop: 4 }}>
                  {currentQuestion.title}
                </h2>
              </div>

              {currentQuestion.passage && (
                <div className="pr-passage-body">{currentQuestion.passage}</div>
              )}

              <div className="pr-runner-instruction">{currentQuestion.instruction}</div>

              {isFormTask && currentQuestion.formFields ? (
                <div className="pr-form-grid">
                  {currentQuestion.formFields.map((field) => {
                    const fieldRes = currentResult?.fieldResults?.find(
                      (r) => r.key === field.key
                    );
                    const inputClass = fieldRes
                      ? fieldRes.isMatch
                        ? "pr-input match"
                        : "pr-input miss"
                      : "pr-input";

                    return (
                      <div key={field.key} className="pr-form-field">
                        <label htmlFor={`field-${field.key}`} className="pr-field-label">
                          {field.label}
                        </label>
                        <input
                          id={`field-${field.key}`}
                          type="text"
                          disabled={Boolean(currentResult)}
                          value={formValues[field.key] || ""}
                          onChange={(e) =>
                            setFormValues((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          placeholder={`Enter ${field.label}`}
                          className={inputClass}
                        />
                        {fieldRes && (
                          <span
                            className={`pr-field-hint ${
                              fieldRes.isMatch ? "ok" : "err"
                            }`}
                          >
                            {fieldRes.isMatch
                              ? "✓ Matched"
                              : `✕ Expected: ${fieldRes.expected}`}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  {currentQuestion.checklistPoints &&
                    currentQuestion.checklistPoints.length > 0 && (
                      <div className="pr-checklist">
                        <div className="pr-mistakes-label">
                          Leitpunkte Checklist (check off as you write)
                        </div>
                        {currentQuestion.checklistPoints.map((pt, idx) => (
                          <label key={idx} className="pr-check-row">
                            <input
                              type="checkbox"
                              disabled={Boolean(currentResult)}
                              checked={checkedPoints.includes(pt)}
                              onChange={() => toggleChecklistPoint(pt)}
                            />
                            <span>{pt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                  <div className="pr-form-field">
                    <div className="pr-editor-meta">
                      <span>German Response Editor</span>
                      <span>
                        <strong>{wordCount}</strong> words (target:{" "}
                        {minTargetWords}+ words)
                      </span>
                    </div>
                    <textarea
                      value={writingText}
                      disabled={Boolean(currentResult)}
                      onChange={(e) => setWritingText(e.target.value)}
                      placeholder="Schreiben Sie hier Ihre Antwort auf Deutsch..."
                      className="pr-textarea"
                    />
                  </div>
                </>
              )}

              {submitError && <div className="pr-field-hint err">{submitError}</div>}
              {renderFeedbackBlock()}

              <div className="pr-actions-row">
                {!currentResult ? (
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmitAnswer}
                    className="pr-btn-primary"
                  >
                    {submitting ? "Evaluating..." : "Submit Answer"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="pr-btn-primary"
                  >
                    {currentIndex + 1 < queue.length
                      ? "Next Question →"
                      : "View Session Summary →"}
                  </button>
                )}
              </div>
            </section>
          ) : (
            /* 5. SPRECHEN SPEAKING RUNNER */
            <section className="pr-single-panel">
              <div>
                <span className="pr-eyebrow">
                  Question {currentQuestion.order} · Speaking
                </span>
                <h2 className="pr-runner-title" style={{ marginTop: 4 }}>
                  {currentQuestion.title}
                </h2>
              </div>

              {currentQuestion.passage && (
                <div className="pr-passage-body">{currentQuestion.passage}</div>
              )}

              <div className="pr-runner-instruction">{currentQuestion.instruction}</div>

              {currentQuestion.checklistPoints &&
                currentQuestion.checklistPoints.length > 0 && (
                  <div className="pr-checklist">
                    <div className="pr-mistakes-label">
                      Prompt Bullet Points &amp; Hints
                    </div>
                    {currentQuestion.checklistPoints.map((pt, idx) => (
                      <label key={idx} className="pr-check-row">
                        <input
                          type="checkbox"
                          disabled={Boolean(currentResult)}
                          checked={checkedPoints.includes(pt)}
                          onChange={() => toggleChecklistPoint(pt)}
                        />
                        <span>{pt}</span>
                      </label>
                    ))}
                  </div>
                )}

              <SpeechRecorderCard
                key={currentQuestion.id}
                transcript={speakingTranscript}
                onChangeTranscript={setSpeakingTranscript}
                disabled={Boolean(currentResult)}
              />

              {submitError && <div className="pr-field-hint err">{submitError}</div>}
              {renderFeedbackBlock()}

              <div className="pr-actions-row">
                {!currentResult ? (
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmitAnswer}
                    className="pr-btn-primary"
                  >
                    {submitting ? "Evaluating Speech..." : "Submit Answer"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="pr-btn-primary"
                  >
                    {currentIndex + 1 < queue.length
                      ? "Next Question →"
                      : "View Session Summary →"}
                  </button>
                )}
              </div>
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
