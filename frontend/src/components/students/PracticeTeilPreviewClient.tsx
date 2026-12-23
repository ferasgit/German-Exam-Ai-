"use client";

import { useEffect, useState } from "react";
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

export default function PracticeTeilPreviewClient({
  skill,
  teil,
}: {
  skill: PracticeSkill;
  teil: PracticeTeil;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: studentData } = useStudentData();

  const board = parseBoard(searchParams.get("board"));
  const fallbackLevel = parseLevel(studentData?.student.targetLevel, "B1");
  const level = searchParams.get("level")
    ? parseLevel(searchParams.get("level"), fallbackLevel)
    : fallbackLevel;

  const [questions, setQuestions] = useState<PracticeQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadQuestions() {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          board,
          level,
          skill,
          teil: String(teil),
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
          if (active) setError(json.error || "Unable to load questions.");
          return;
        }
        if (active) {
          setQuestions(json.questions || []);
        }
      } catch {
        if (active) setError("Unable to reach practice question service.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuestions();
    return () => {
      active = false;
    };
  }, [board, level, skill, teil, router]);

  const sectionMeta = getSectionMetadata(board, level, skill);
  const teilMeta = sectionMeta.teile.find((t) => t.teil === teil);
  const overviewHref = `/students/practice/${skill}?board=${board}&level=${level}`;

  return (
    <div className="pr-shell">
      <div className="pr-subheader">
        <div className="pr-sub-left">
          <Link href={overviewHref} className="pr-back-link">
            &larr; Back to Section Overview
          </Link>

          <div className="pr-title-divider" />

          <div className="pr-skill-title-wrap">
            <h1 className="pr-skill-title">
              {sectionMeta.germanTitle} · Teil {teil}
            </h1>
            <span className="pr-track-badge">
              {board.toUpperCase()} {level}
            </span>
          </div>
        </div>

        <div className="pr-sub-controls">
          {teilMeta && (
            <span className={`pr-type-pill ${teilMeta.badgeColor}`}>
              {teilMeta.questionTypeLabel}
            </span>
          )}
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

      {loading ? (
        <div className="pr-skeleton">
          Loading {board.toUpperCase()} {level} Teil {teil} questions from MongoDB...
        </div>
      ) : questions.length === 0 ? (
        <div className="pr-runner-card">
          <p className="pr-about-desc">
            No questions found for {board.toUpperCase()} {level} {sectionMeta.germanTitle} Teil {teil}.
          </p>
          <div>
            <Link href={overviewHref} className="pr-start-btn">
              &larr; Back to Section Overview
            </Link>
          </div>
        </div>
      ) : (
        <div className="pr-runner-list">
          {questions.map((q) => (
            <article key={q.id} className="pr-runner-card">
              <div className="pr-runner-card-head">
                <div>
                  <span className="pr-eyebrow">Question {q.order}</span>
                  <h2 className="pr-runner-title">{q.title}</h2>
                </div>

                {q.latestAttempt ? (
                  <span
                    className={`pr-type-pill ${
                      q.latestAttempt.isCorrect ? "emerald" : "amber"
                    }`}
                  >
                    {q.latestAttempt.isCorrect
                      ? `Completed · ${q.latestAttempt.score}%`
                      : `Attempted · ${q.latestAttempt.score}%`}
                  </span>
                ) : (
                  <span className="pr-type-pill blue">Ready to Practise</span>
                )}
              </div>

              {q.maxAudioPlays && (
                <div className="pr-duration-pill">
                  <span>
                    Audio Rule: Plays {q.maxAudioPlays}{" "}
                    {q.maxAudioPlays === 1 ? "time only" : "times"}
                  </span>
                </div>
              )}

              {q.passage && (
                <div className="pr-runner-passage">{q.passage}</div>
              )}

              {q.audioText && (
                <div className="pr-runner-passage">
                  <strong style={{ color: "#7dd3fc", display: "block", marginBottom: 6 }}>
                    Audio Transcript Preview:
                  </strong>
                  {q.audioText}
                </div>
              )}

              <div className="pr-runner-instruction">{q.instruction}</div>

              {q.options && q.options.length > 0 && (
                <div className="pr-preview-options">
                  {q.options.map((opt, idx) => (
                    <div key={idx} className="pr-preview-option">
                      {opt}
                    </div>
                  ))}
                </div>
              )}

              {q.formFields && q.formFields.length > 0 && (
                <div className="pr-preview-options">
                  {q.formFields.map((field) => (
                    <div key={field.key} className="pr-preview-option">
                      Form Field: <strong>{field.label}</strong>
                    </div>
                  ))}
                </div>
              )}

              {q.checklistPoints && q.checklistPoints.length > 0 && (
                <ul className="pr-rules-list">
                  {q.checklistPoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
