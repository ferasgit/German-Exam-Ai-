"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SKILL_SWITCHER_META,
  VALID_BOARDS,
  VALID_LEVELS,
  getSectionMetadata,
  parseBoard,
  parseLevel,
  type TeilMeta,
} from "@/lib/practiceConfig";
import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
} from "@/models/PracticeQuestion";
import { useStudentData } from "./StudentContext";
import "@/app/students/practice/practice.css";

interface TeilOverviewItem extends TeilMeta {
  correctCount: number;
  wrongCount: number;
  accuracyPercent: number;
  completedCount: number;
  totalQuestions: number;
  completionPercent: number;
  completedToday?: boolean;
  mistakeCount?: number;
  remainingTodayCount?: number;
}

interface OverviewApiResponse {
  board: ExamBoard;
  level: CefrLevel;
  studentTargetLevel: CefrLevel;
  skill: PracticeSkill;
  nextRefreshAt?: string;
  section: {
    skill: PracticeSkill;
    germanTitle: string;
    englishTitle: string;
    displayTitle: string;
    description: string;
    durationApprox: string;
  };
  teile: TeilOverviewItem[];
}

function SkillIcon({ skill }: { skill: PracticeSkill }) {
  switch (skill) {
    case "hoeren":
      return (
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
          />
        </svg>
      );
    case "lesen":
      return (
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
          />
        </svg>
      );
    case "schreiben":
      return (
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
          />
        </svg>
      );
    case "sprechen":
      return (
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
          />
        </svg>
      );
  }
}

export default function PracticeOverviewClient({
  skill,
}: {
  skill: PracticeSkill;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: studentData } = useStudentData();

  const urlBoardParam = searchParams.get("board");
  const urlLevelParam = searchParams.get("level");

  const activeBoard: ExamBoard = parseBoard(urlBoardParam);
  const studentFallbackLevel = parseLevel(studentData?.student.targetLevel, "B1");

  const [overview, setOverview] = useState<OverviewApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [switchOpen, setSwitchOpen] = useState(false);

  const switchRef = useRef<HTMLDivElement>(null);

  const resolvedLevel: CefrLevel = urlLevelParam
    ? parseLevel(urlLevelParam, studentFallbackLevel)
    : overview?.level ?? studentFallbackLevel;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (switchRef.current && !switchRef.current.contains(e.target as Node)) {
        setSwitchOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setSwitchOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          board: activeBoard,
          skill,
        });
        if (urlLevelParam) {
          qs.set("level", parseLevel(urlLevelParam, studentFallbackLevel));
        }

        const res = await fetch(`/api/practice/overview?${qs.toString()}`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          router.push("/login/student");
          return;
        }

        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || "Unable to load practice section.");
          return;
        }

        if (active) {
          setOverview(json as OverviewApiResponse);
        }
      } catch {
        if (active) setError("Unable to connect to the practice service.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOverview();
    return () => {
      active = false;
    };
  }, [activeBoard, urlLevelParam, skill, router, studentFallbackLevel]);

  function updateSelection(nextBoard: ExamBoard, nextLevel: CefrLevel) {
    const qs = new URLSearchParams({
      board: nextBoard,
      level: nextLevel,
    });
    router.replace(`/students/practice/${skill}?${qs.toString()}`, {
      scroll: false,
    });
  }

  const fallbackMeta = getSectionMetadata(activeBoard, resolvedLevel, skill);
  const section = overview?.section ?? fallbackMeta;
  const teile: TeilOverviewItem[] =
    overview?.teile ??
    fallbackMeta.teile.map((t) => ({
      ...t,
      correctCount: 0,
      wrongCount: 0,
      accuracyPercent: 0,
      completedCount: 0,
      totalQuestions: 0,
      completionPercent: 0,
    }));

  const trackTag = `${activeBoard.toUpperCase()} ${resolvedLevel}`;

  return (
    <div className="pr-shell">
      {/* a) COMPACT SUB-HEADER BAR */}
      <div className="pr-subheader">
        <div className="pr-sub-left">
          <Link href="/students" className="pr-back-link">
            &larr; Back to Hub
          </Link>

          <div className="pr-title-divider" />

          <div className="pr-skill-title-wrap">
            <h1 className="pr-skill-title">{section.displayTitle}</h1>
            <span className="pr-track-badge">{trackTag}</span>
          </div>
        </div>

        <div className="pr-sub-controls">
          {/* Exam Board Toggle */}
          <div className="pr-segmented" role="group" aria-label="Exam board">
            {VALID_BOARDS.map((board) => (
              <button
                key={board}
                type="button"
                onClick={() => updateSelection(board, resolvedLevel)}
                className={`pr-seg-btn ${activeBoard === board ? "active" : ""}`}
              >
                {board === "goethe" ? "Goethe" : "telc"}
              </button>
            ))}
          </div>

          {/* CEFR Level Pills */}
          <div className="pr-segmented" role="group" aria-label="CEFR level">
            {VALID_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => updateSelection(activeBoard, lvl)}
                className={`pr-seg-btn ${resolvedLevel === lvl ? "active" : ""}`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* b) Switch Section Popover Trigger */}
          <div className="pr-switch-wrap" ref={switchRef}>
            <button
              type="button"
              onClick={() => setSwitchOpen((prev) => !prev)}
              className={`pr-switch-btn ${switchOpen ? "open" : ""}`}
            >
              <span>Switch Section</span>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {switchOpen && (
              <div className="pr-switch-popover">
                <div className="pr-popover-top">
                  <span className="pr-popover-label">Practice Modules</span>
                  <span className="pr-popover-track">{trackTag}</span>
                </div>

                <div className="pr-popover-list">
                  {SKILL_SWITCHER_META.map((item) => {
                    const isCurrent = item.skill === skill;
                    const qs = new URLSearchParams({
                      board: activeBoard,
                      level: resolvedLevel,
                    });
                    return (
                      <Link
                        key={item.skill}
                        href={`/students/practice/${item.skill}?${qs.toString()}`}
                        onClick={() => setSwitchOpen(false)}
                        className={`pr-popover-row ${isCurrent ? "active" : ""}`}
                      >
                        <div className="pr-popover-row-left">
                          <div className={`pr-skill-icon ${item.accent}`}>
                            <SkillIcon skill={item.skill} />
                          </div>
                          <div>
                            <div className="pr-popover-name">{item.germanTitle}</div>
                            <div className="pr-popover-sub">{item.englishTitle}</div>
                          </div>
                        </div>

                        <span
                          className={`pr-popover-status ${isCurrent ? "current" : ""}`}
                        >
                          {isCurrent ? "Currently active" : "Go to overview"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          className="pr-runner-card"
          style={{ borderColor: "rgba(251, 113, 133, 0.35)", color: "#fda4af" }}
        >
          {error}
        </div>
      )}

      {/* c) MAIN 2-COLUMN CEFR LAYOUT */}
      <div className="pr-two-col">
        {/* Left Column: About the Section */}
        <section className="pr-about-card">
          <div className="pr-about-head">
            <span className="pr-eyebrow">CEFR Overview · {trackTag}</span>
            <h2 className="pr-about-title">About the Section</h2>
            <p className="pr-about-desc">{section.description}</p>
            <div className="pr-duration-pill">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>Total duration: {section.durationApprox}</span>
            </div>
          </div>

          <div className="pr-breakdown-list">
            {teile.map((teil) => (
              <div key={teil.teil} className="pr-breakdown-item">
                <div className="pr-breakdown-top">
                  <div>
                    <span className="pr-breakdown-title">{teil.title}</span>
                    <span className="pr-breakdown-sub">· {teil.subtitle}</span>
                  </div>
                  <span className={`pr-type-pill ${teil.badgeColor}`}>
                    {teil.questionTypeLabel}
                  </span>
                </div>

                <ul className="pr-rules-list">
                  {teil.rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: Interactive Teil Cards */}
        <section className="pr-teil-stack">
          {loading && !overview ? (
            <div className="pr-skeleton">
              Loading {trackTag} {section.germanTitle} exercises...
            </div>
          ) : (
            teile.map((teil) => {
              const startHref = `/students/practice/${skill}/teil-${teil.teil}?board=${activeBoard}&level=${resolvedLevel}`;
              const questionNoun =
                teil.totalQuestions === 1 ? "question" : "questions";

              return (
                <article key={teil.teil} className="pr-teil-card">
                  <div className="pr-teil-top">
                    <div className="pr-teil-head-left">
                      <div className="pr-teil-icon">T{teil.teil}</div>
                      <div>
                        <h3 className="pr-teil-title">
                          {teil.title} · {teil.subtitle}
                        </h3>
                        <p className="pr-teil-goal">{teil.goal}</p>
                      </div>
                    </div>

                    <div className="pr-teil-actions-col">
                      {teil.completedToday && (
                        <span className="pr-done-badge">
                          Done Today · Refreshes at 12:00 AM
                        </span>
                      )}
                      <Link href={startHref} className="pr-start-btn">
                        {teil.completedToday ? "Review →" : "Start →"}
                      </Link>
                    </div>
                  </div>

                  <div className="pr-teil-stats-row">
                    <div className="pr-stat-chips">
                      <span className="pr-stat-correct">
                        ✓ {teil.correctCount} Correct
                      </span>
                      <span className="pr-stat-wrong">
                        ✕ {teil.wrongCount} Wrong
                      </span>
                      <span className="pr-stat-accuracy">
                        ◎ {teil.accuracyPercent}% Accuracy
                      </span>
                    </div>

                    <span className="pr-questions-count">
                      {teil.totalQuestions} {questionNoun} to practise
                    </span>
                  </div>

                  <div className="pr-progress-wrap">
                    <div className="pr-progress-head">
                      <span>
                        Completion ({teil.completedCount}/{teil.totalQuestions})
                      </span>
                      <span className="pr-progress-pct">
                        {teil.completionPercent}%
                      </span>
                    </div>
                    <div className="pr-progress-track">
                      <div
                        className="pr-progress-fill"
                        style={{ width: `${teil.completionPercent}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}
