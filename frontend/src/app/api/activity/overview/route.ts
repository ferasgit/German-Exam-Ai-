import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import { getCurrentWeekKey, getNextMondayResetIso } from "@/lib/weekKey";
import ActivityAttempt from "@/models/ActivityAttempt";
import GrammarQuestion from "@/models/GrammarQuestion";
import UserFlashcard from "@/models/UserFlashcard";

export async function GET() {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const weekKey = getCurrentWeekKey();
    const resetsAt = getNextMondayResetIso();

    const [attempts, flashcards, totalGrammarCount] = await Promise.all([
      ActivityAttempt.find({ studentId: session.userId })
        .sort({ createdAt: -1 })
        .lean(),
      UserFlashcard.find({ studentId: session.userId })
        .select("source mastered")
        .lean(),
      GrammarQuestion.countDocuments(),
    ]);

    const weeklySprintAttempt = attempts.find(
      (att) => att.activityType === "grammar_sprint" && att.weekKey === weekKey
    );

    const pairMatchAttempts = attempts.filter(
      (att) => att.activityType === "pair_match"
    );
    const weeklyPairMatchCompleted = pairMatchAttempts.some(
      (att) => att.weekKey === weekKey
    );
    const pairMatchHighScore = pairMatchAttempts.reduce(
      (max, att) => Math.max(max, Number(att.score ?? 0)),
      0
    );

    const weeklySprintCompleted = Boolean(weeklySprintAttempt);
    const weeklySprintScore = weeklySprintAttempt?.score ?? 0;
    const weeklySprintTotal =
      weeklySprintAttempt?.totalQuestions ??
      Math.min(40, totalGrammarCount || 40);
    const weeklySprintAccuracy = weeklySprintAttempt
      ? Number(weeklySprintAttempt.accuracy ?? 0)
      : null;

    const cardsMastered = flashcards.filter((c) => c.mastered).length;
    const unmasteredFlashcards = flashcards.filter((c) => !c.mastered).length;
    const savedWordsCount = flashcards.filter(
      (c) => c.source === "dictionary"
    ).length;

    const activityXp = attempts.reduce(
      (sum, att) => sum + Number(att.xpAwarded ?? 0),
      0
    );

    return NextResponse.json(
      {
        weekKey,
        resetsAt,
        weeklySprintCompleted,
        weeklySprintScore,
        weeklySprintTotal,
        weeklySprintAccuracy,
        weeklyPairMatchCompleted,
        pairMatchHighScore,
        cardsMastered,
        unmasteredFlashcards,
        savedWordsCount,
        activityXp,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/activity/overview error:", error);
    return NextResponse.json(
      { error: "Failed to load activity overview." },
      { status: 500 }
    );
  }
}
