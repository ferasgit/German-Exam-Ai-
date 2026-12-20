import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import PracticeQuestion, { type CefrLevel } from "@/models/PracticeQuestion";
import PracticeAttempt from "@/models/PracticeAttempt";
import User from "@/models/User";
import UserActivity from "@/models/UserActivity";

const LEVEL_XP: Record<CefrLevel, number> = {
  A1: 15,
  A2: 20,
  B1: 25,
  B2: 30,
};

function normalizeBooleanAnswer(val: unknown): boolean | null {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const clean = val.trim().toLowerCase();
    if (["true", "richtig", "wahr", "yes", "ja"].includes(clean)) return true;
    if (["false", "falsch", "no", "nein"].includes(clean)) return false;
  }
  return null;
}

function normalizeText(val: string) {
  return val.trim().replace(/\s+/g, " ").toLowerCase();
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      questionId?: unknown;
      userAnswer?: unknown;
    };

    const questionId = typeof body.questionId === "string" ? body.questionId : "";
    if (!mongoose.Types.ObjectId.isValid(questionId)) {
      return NextResponse.json({ error: "Invalid questionId." }, { status: 400 });
    }

    if (body.userAnswer === undefined || body.userAnswer === null) {
      return NextResponse.json({ error: "userAnswer is required." }, { status: 400 });
    }

    await connectDB();

    const [question, student, priorCorrectAttempt] = await Promise.all([
      PracticeQuestion.findById(questionId).lean(),
      User.findById(session.userId).select("xp streak lastActiveAt").lean(),
      PracticeAttempt.findOne({
        studentId: session.userId,
        questionId,
        isCorrect: true,
      })
        .select("_id")
        .lean(),
    ]);

    if (!question) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    let isCorrect = false;
    let score = 0;
    const mistakes: string[] = [];
    let feedback = question.explanation;

    if (typeof question.correctAnswer === "boolean") {
      const parsed = normalizeBooleanAnswer(body.userAnswer);
      if (parsed === null) {
        return NextResponse.json(
          { error: "Expected a boolean (Richtig/Falsch) answer." },
          { status: 400 }
        );
      }
      isCorrect = parsed === question.correctAnswer;
      score = isCorrect ? 100 : 0;
      if (!isCorrect) {
        mistakes.push(
          `Expected "${question.correctAnswer ? "Richtig" : "Falsch"}", answered "${
            parsed ? "Richtig" : "Falsch"
          }".`
        );
      }
    } else if (typeof question.correctAnswer === "string") {
      const submitted =
        typeof body.userAnswer === "string"
          ? body.userAnswer.trim()
          : String(body.userAnswer).trim();
      const expected = question.correctAnswer.trim();

      const normSubmitted = normalizeText(submitted);
      const normExpected = normalizeText(expected);
      const submittedPrefix = normSubmitted.match(/^([a-c])\)/)?.[1];
      const expectedPrefix = normExpected.match(/^([a-c])\)/)?.[1];

      isCorrect =
        normSubmitted === normExpected ||
        Boolean(submittedPrefix && expectedPrefix && submittedPrefix === expectedPrefix);
      score = isCorrect ? 100 : 0;

      if (!isCorrect) {
        mistakes.push(`Selected "${submitted || "—"}", expected "${expected}".`);
      }
    } else if (question.formFields && question.formFields.length > 0) {
      const submittedRecord =
        typeof body.userAnswer === "object" && !Array.isArray(body.userAnswer)
          ? (body.userAnswer as Record<string, unknown>)
          : {};

      let matched = 0;
      for (const field of question.formFields) {
        const rawVal = submittedRecord[field.key];
        const actual = typeof rawVal === "string" ? rawVal.trim() : "";
        const alternatives = field.expected
          .split("/")
          .map((alt) => normalizeText(alt));

        if (actual && alternatives.includes(normalizeText(actual))) {
          matched += 1;
        } else {
          mistakes.push(
            `${field.label}: entered "${actual || "—"}" (expected "${field.expected}").`
          );
        }
      }

      score = Math.round((matched / question.formFields.length) * 100);
      isCorrect = score >= 75;
      feedback = isCorrect
        ? `Great form accuracy (${matched}/${question.formFields.length} fields matched). ${question.explanation}`
        : `Matched ${matched}/${question.formFields.length} fields. Review the highlighted entries.`;
    } else {
      // Guided Writing / Speaking checklist tasks
      const points = question.checklistPoints ?? [];
      let text = "";
      let checkedCount = 0;

      if (typeof body.userAnswer === "string") {
        text = body.userAnswer.trim();
      } else if (Array.isArray(body.userAnswer)) {
        checkedCount = body.userAnswer.length;
      } else if (typeof body.userAnswer === "object") {
        const payload = body.userAnswer as {
          text?: unknown;
          checkedPoints?: unknown;
        };
        if (typeof payload.text === "string") {
          text = payload.text.trim();
        }
        if (Array.isArray(payload.checkedPoints)) {
          checkedCount = payload.checkedPoints.length;
        }
      }

      const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;
      if (points.length > 0 && checkedCount > 0) {
        score = Math.min(100, Math.round((checkedCount / points.length) * 100));
      } else if (wordCount > 0) {
        const targetWords = question.level === "A1" ? 25 : question.level === "A2" ? 40 : 75;
        score = Math.min(100, Math.max(40, Math.round((wordCount / targetWords) * 100)));
      } else {
        score = 0;
      }

      isCorrect = score >= 60;
      if (!isCorrect && points.length > 0) {
        mistakes.push("Ensure all required Leitpunkte / checklist points are covered.");
      }
      feedback = isCorrect
        ? `Response recorded (${score}%). ${question.explanation}`
        : `Needs more detail (${score}%). ${question.explanation}`;
    }

    const baseXp = LEVEL_XP[question.level] ?? 20;
    const xpEarned = isCorrect ? (priorCorrectAttempt ? 5 : baseXp) : 5;

    await PracticeAttempt.create({
      studentId: session.userId,
      questionId: question._id,
      examBoard: question.examBoard,
      level: question.level,
      skill: question.skill,
      teil: question.teil,
      userAnswer: body.userAnswer,
      isCorrect,
      score,
      mistakes: mistakes.length > 0 ? mistakes : undefined,
      feedback,
      xpEarned,
    });

    // Compute updated streak
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const yesterdayStr = new Date(now.getTime() - 86_400_000)
      .toISOString()
      .slice(0, 10);
    const lastActiveStr = student.lastActiveAt
      ? new Date(student.lastActiveAt).toISOString().slice(0, 10)
      : null;

    let nextStreak = Number(student.streak ?? 0);
    if (lastActiveStr === todayStr) {
      nextStreak = Math.max(nextStreak, 1);
    } else if (lastActiveStr === yesterdayStr) {
      nextStreak = nextStreak + 1;
    } else {
      nextStreak = 1;
    }

    // Initialize student.xp from prior activity if never persisted on User yet
    let currentXp = Number(student.xp ?? 0);
    if (typeof student.xp !== "number" || student.xp === 0) {
      const [priorActivities, priorPractice] = await Promise.all([
        UserActivity.find({ userId: session.userId }).select("xpEarned").lean(),
        PracticeAttempt.find({ studentId: session.userId })
          .select("xpEarned")
          .lean(),
      ]);
      const activitySum = priorActivities.reduce(
        (sum, a) => sum + Number(a.xpEarned ?? 0),
        0
      );
      const practiceSum = priorPractice.reduce(
        (sum, a) => sum + Number(a.xpEarned ?? 0),
        0
      );
      // priorPractice already includes the just-created PracticeAttempt
      currentXp = Math.max(currentXp + xpEarned, activitySum + practiceSum);
    } else {
      currentXp += xpEarned;
    }

    await User.findByIdAndUpdate(session.userId, {
      $set: {
        xp: currentXp,
        streak: nextStreak,
        lastActiveAt: now,
      },
    });

    return NextResponse.json({
      isCorrect,
      score,
      explanation: question.explanation,
      mistakes,
      feedback,
      xpEarned,
      streak: nextStreak,
      totalXp: currentXp,
    });
  } catch (error) {
    console.error("POST /api/practice/submit error:", error);
    return NextResponse.json(
      { error: "Failed to submit practice answer." },
      { status: 500 }
    );
  }
}
