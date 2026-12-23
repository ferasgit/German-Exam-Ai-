import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import {
  evaluateSpeakingSubmission,
  evaluateWritingSubmission,
  type InlineWritingMatch,
  type PracticeRubric,
} from "@/lib/practiceEvaluator";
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

interface FieldEvaluationResult {
  key: string;
  label: string;
  userValue: string;
  expected: string;
  isMatch: boolean;
}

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
      isRetry?: unknown;
    };

    const questionId = typeof body.questionId === "string" ? body.questionId : "";
    const isRetry = body.isRetry === true;
    if (!mongoose.Types.ObjectId.isValid(questionId)) {
      return NextResponse.json({ error: "Invalid questionId." }, { status: 400 });
    }

    if (body.userAnswer === undefined || body.userAnswer === null) {
      return NextResponse.json({ error: "userAnswer is required." }, { status: 400 });
    }

    await connectDB();

    const [question, student, priorAttempts] = await Promise.all([
      PracticeQuestion.findById(questionId).lean(),
      User.findById(session.userId).select("xp streak lastActiveAt").lean(),
      PracticeAttempt.find({
        studentId: session.userId,
        questionId,
      })
        .select("isCorrect")
        .lean(),
    ]);

    const priorCorrectAttempt = priorAttempts.some((a) => a.isCorrect);
    const priorAnyAttempt = priorAttempts.length > 0;

    if (!question) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    let isCorrect = false;
    let score = 0;
    let mistakes: string[] = [];
    let feedback = question.explanation;
    let fieldResults: FieldEvaluationResult[] | undefined;
    let rubric: PracticeRubric | undefined;
    let inlineMatches: InlineWritingMatch[] | undefined;
    let suggestedCorrection: string | undefined;
    let modelAnswer: string | undefined;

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
      const submittedPrefix = normSubmitted.match(/^([a-d])\)/)?.[1];
      const expectedPrefix = normExpected.match(/^([a-d])\)/)?.[1];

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
      fieldResults = [];
      for (const field of question.formFields) {
        const rawVal = submittedRecord[field.key];
        const actual = typeof rawVal === "string" ? rawVal.trim() : "";
        const alternatives = field.expected
          .split("/")
          .map((alt) => normalizeText(alt));

        const isMatch = Boolean(actual && alternatives.includes(normalizeText(actual)));
        fieldResults.push({
          key: field.key,
          label: field.label,
          userValue: actual,
          expected: field.expected,
          isMatch,
        });

        if (isMatch) {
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
      // Guided Writing (Schreiben Teil 2) or Speaking (Sprechen Teil 1-3)
      const points = question.checklistPoints ?? [];
      let text = "";
      let checkedPoints: string[] = [];

      if (typeof body.userAnswer === "string") {
        text = body.userAnswer.trim();
      } else if (Array.isArray(body.userAnswer)) {
        checkedPoints = body.userAnswer.filter(
          (item): item is string => typeof item === "string"
        );
      } else if (typeof body.userAnswer === "object") {
        const payload = body.userAnswer as {
          text?: unknown;
          transcript?: unknown;
          checkedPoints?: unknown;
        };
        if (typeof payload.transcript === "string") {
          text = payload.transcript.trim();
        } else if (typeof payload.text === "string") {
          text = payload.text.trim();
        }
        if (Array.isArray(payload.checkedPoints)) {
          checkedPoints = payload.checkedPoints.filter(
            (item): item is string => typeof item === "string"
          );
        }
      }

      if (question.skill === "sprechen") {
        const evalRes = await evaluateSpeakingSubmission({
          transcript: text,
          checkedPoints,
          checklistPoints: points,
          level: question.level,
          examBoard: question.examBoard,
          title: question.title,
          instruction: question.instruction,
          passage: question.passage,
          explanation: question.explanation,
        });
        score = evalRes.score;
        isCorrect = evalRes.isCorrect;
        rubric = evalRes.rubric;
        mistakes = evalRes.mistakes;
        feedback = evalRes.feedback;
        modelAnswer = evalRes.modelAnswer;
      } else {
        const evalRes = await evaluateWritingSubmission({
          text,
          checkedPoints,
          checklistPoints: points,
          level: question.level,
          examBoard: question.examBoard,
          title: question.title,
          instruction: question.instruction,
          passage: question.passage,
          explanation: question.explanation,
        });
        score = evalRes.score;
        isCorrect = evalRes.isCorrect;
        rubric = evalRes.rubric;
        mistakes = evalRes.mistakes;
        inlineMatches = evalRes.inlineMatches;
        suggestedCorrection = evalRes.suggestedCorrection;
        feedback = evalRes.feedback;
      }
    }

    const baseXp = LEVEL_XP[question.level] ?? 20;
    const xpEarned =
      priorCorrectAttempt || isRetry
        ? 0
        : isCorrect
          ? baseXp
          : priorAnyAttempt
            ? 0
            : 5;

    let correctAnswerSnapshot: unknown = question.correctAnswer;
    if (correctAnswerSnapshot === undefined) {
      if (question.formFields && question.formFields.length > 0) {
        correctAnswerSnapshot = Object.fromEntries(
          question.formFields.map((f) => [f.key, f.expected])
        );
      } else if (question.skill === "schreiben") {
        correctAnswerSnapshot = suggestedCorrection ?? question.explanation;
      } else if (question.skill === "sprechen") {
        correctAnswerSnapshot = modelAnswer ?? question.explanation;
      } else {
        correctAnswerSnapshot = question.explanation;
      }
    }

    await PracticeAttempt.create({
      studentId: session.userId,
      questionId: question._id,
      examBoard: question.examBoard,
      level: question.level,
      skill: question.skill,
      teil: question.teil,
      userAnswer: body.userAnswer,
      correctAnswer: correctAnswerSnapshot,
      isCorrect,
      score,
      mistakes: mistakes.length > 0 ? mistakes : undefined,
      feedback,
      xpEarned,
      isRetry,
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
      correctAnswer: question.correctAnswer,
      audioTranscript: question.audioText ?? undefined,
      fieldResults,
      rubric,
      inlineMatches,
      suggestedCorrection,
      modelAnswer,
      explanation: question.explanation,
      mistakes,
      feedback,
      xpEarned,
      isRetry,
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
