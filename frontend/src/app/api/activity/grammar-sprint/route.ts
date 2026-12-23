import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import {
  getCurrentWeekKey,
  getNextMondayResetIso,
  getWeekNumber,
} from "@/lib/weekKey";
import ActivityAttempt from "@/models/ActivityAttempt";
import GrammarQuestion from "@/models/GrammarQuestion";

const WEEKLY_BATCH_SIZE = 40;

export async function GET() {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const weekKey = getCurrentWeekKey();
    const resetsAt = getNextMondayResetIso();

    const [allQuestions, previousAttemptDoc] = await Promise.all([
      GrammarQuestion.find()
        .sort({ order: 1, _id: 1 })
        .select(
          "_id sentence options correctAnswer translation topic difficulty level explanation order"
        )
        .lean(),
      ActivityAttempt.findOne({
        studentId: session.userId,
        activityType: "grammar_sprint",
        weekKey,
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    let selected = allQuestions;
    if (allQuestions.length > WEEKLY_BATCH_SIZE) {
      const totalBatches = Math.ceil(allQuestions.length / WEEKLY_BATCH_SIZE);
      const batchIndex = getWeekNumber(weekKey) % totalBatches;
      const start = batchIndex * WEEKLY_BATCH_SIZE;
      selected = allQuestions.slice(start, start + WEEKLY_BATCH_SIZE);
      if (selected.length < WEEKLY_BATCH_SIZE) {
        selected = [
          ...selected,
          ...allQuestions.slice(0, WEEKLY_BATCH_SIZE - selected.length),
        ];
      }
    }

    const questions = selected.map((q) => ({
      id: String(q._id),
      sentence: q.sentence,
      options: q.options,
      correctAnswer: q.correctAnswer,
      translation: q.translation,
      topic: q.topic,
      difficulty: q.difficulty,
      level: q.level,
      explanation: q.explanation,
      order: q.order,
    }));

    const weeklyCompleted = Boolean(previousAttemptDoc);
    const previousAttempt = previousAttemptDoc
      ? {
          id: String(previousAttemptDoc._id),
          weekKey: previousAttemptDoc.weekKey,
          score: previousAttemptDoc.score,
          totalQuestions: previousAttemptDoc.totalQuestions,
          accuracy: previousAttemptDoc.accuracy,
          bestStreak: previousAttemptDoc.bestStreak,
          xpAwarded: previousAttemptDoc.xpAwarded,
          isReplay: previousAttemptDoc.isReplay,
          mistakes: previousAttemptDoc.mistakes ?? [],
          createdAt: previousAttemptDoc.createdAt
            ? new Date(previousAttemptDoc.createdAt).toISOString()
            : "",
        }
      : null;

    return NextResponse.json(
      {
        weekKey,
        resetsAt,
        weeklyCompleted,
        previousAttempt,
        questions,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/activity/grammar-sprint error:", error);
    return NextResponse.json(
      { error: "Failed to load weekly Grammar Sprint." },
      { status: 500 }
    );
  }
}
