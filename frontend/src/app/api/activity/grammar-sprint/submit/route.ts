import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import { getCurrentWeekKey, getNextMondayResetIso } from "@/lib/weekKey";
import ActivityAttempt, { type IActivityMistake } from "@/models/ActivityAttempt";
import GrammarQuestion from "@/models/GrammarQuestion";
import User from "@/models/User";
import UserFlashcard from "@/models/UserFlashcard";

const XP_CORRECT = 10;
const XP_INCORRECT = 1;

interface SubmittedAnswer {
  questionId?: unknown;
  selectedOption?: unknown;
}

interface FlashcardMistakeEntry extends IActivityMistake {
  level: string;
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      weekKey?: unknown;
      answers?: unknown;
    };

    if (!Array.isArray(body.answers) || body.answers.length === 0) {
      return NextResponse.json(
        { error: "answers array is required." },
        { status: 400 }
      );
    }

    const rawAnswers = body.answers as SubmittedAnswer[];
    const uniqueObjectIds: mongoose.Types.ObjectId[] = [];
    const seenIds = new Set<string>();

    for (const entry of rawAnswers) {
      const qid =
        typeof entry?.questionId === "string" ? entry.questionId.trim() : "";
      if (mongoose.Types.ObjectId.isValid(qid) && !seenIds.has(qid)) {
        seenIds.add(qid);
        uniqueObjectIds.push(new mongoose.Types.ObjectId(qid));
      }
    }

    if (uniqueObjectIds.length === 0) {
      return NextResponse.json(
        { error: "No valid questionIds provided." },
        { status: 400 }
      );
    }

    await connectDB();

    const weekKey = getCurrentWeekKey();
    const resetsAt = getNextMondayResetIso();

    const [questions, existingWeeklyAttempt, student] = await Promise.all([
      GrammarQuestion.find({ _id: { $in: uniqueObjectIds } }).lean(),
      ActivityAttempt.exists({
        studentId: session.userId,
        activityType: "grammar_sprint",
        weekKey,
      }),
      User.findById(session.userId).select("xp streak lastActiveAt").lean(),
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const questionMap = new Map(questions.map((q) => [String(q._id), q]));

    const gradedIds = new Set<string>();
    let score = 0;
    let totalQuestions = 0;
    let currentStreak = 0;
    let bestStreak = 0;
    const mistakeDetails: FlashcardMistakeEntry[] = [];

    for (const entry of rawAnswers) {
      const qid =
        typeof entry?.questionId === "string" ? entry.questionId.trim() : "";
      if (!qid || gradedIds.has(qid)) continue;
      const question = questionMap.get(qid);
      if (!question) continue;

      gradedIds.add(qid);
      totalQuestions += 1;

      const selectedOption =
        typeof entry?.selectedOption === "string"
          ? entry.selectedOption.trim()
          : "";

      if (selectedOption === question.correctAnswer) {
        score += 1;
        currentStreak += 1;
        if (currentStreak > bestStreak) {
          bestStreak = currentStreak;
        }
      } else {
        currentStreak = 0;
        mistakeDetails.push({
          questionId: qid,
          sentence: question.sentence,
          userAnswer: selectedOption || "(no answer)",
          correctAnswer: question.correctAnswer,
          translation: question.translation,
          topic: question.topic,
          level: question.level,
        });
      }
    }

    if (totalQuestions === 0) {
      return NextResponse.json(
        { error: "No matching grammar questions found to grade." },
        { status: 400 }
      );
    }

    const accuracy = Math.round((score / totalQuestions) * 100);
    const isReplay = Boolean(existingWeeklyAttempt);
    const incorrectCount = totalQuestions - score;
    const xpAwarded = isReplay
      ? 0
      : score * XP_CORRECT + incorrectCount * XP_INCORRECT;

    const storedMistakes: IActivityMistake[] = mistakeDetails.map((m) => ({
      questionId: m.questionId,
      sentence: m.sentence,
      userAnswer: m.userAnswer,
      correctAnswer: m.correctAnswer,
      translation: m.translation,
      topic: m.topic,
    }));

    const attempt = await ActivityAttempt.create({
      studentId: session.userId,
      activityType: "grammar_sprint",
      weekKey,
      score,
      totalQuestions,
      accuracy,
      bestStreak,
      xpAwarded,
      isReplay,
      mistakes: storedMistakes,
    });

    // Update student XP & streak cleanly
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
      nextStreak += 1;
    } else {
      nextStreak = 1;
    }

    const userUpdate: Record<string, unknown> = {
      $set: {
        streak: nextStreak,
        lastActiveAt: now,
      },
    };
    if (!isReplay && xpAwarded > 0) {
      userUpdate.$inc = { xp: xpAwarded };
    }
    await User.findByIdAndUpdate(session.userId, userUpdate);

    // Upsert all missed sentences into UserFlashcard for targeted review
    if (mistakeDetails.length > 0) {
      const studentObjId = new mongoose.Types.ObjectId(session.userId);
      await UserFlashcard.bulkWrite(
        mistakeDetails.map((m) => ({
          updateOne: {
            filter: {
              studentId: studentObjId,
              source: "grammar_sprint" as const,
              sourceRefId: m.questionId,
            },
            update: {
              $set: {
                front: m.sentence,
                back: m.correctAnswer,
                exampleDe: m.sentence.replace("___", m.correctAnswer),
                exampleEn: m.translation,
                topic: m.topic,
                level: m.level,
                mastered: false,
              },
              $inc: { mistakeCount: 1 },
            },
            upsert: true,
          },
        }))
      );
    }

    return NextResponse.json(
      {
        attemptId: String(attempt._id),
        weekKey,
        score,
        totalQuestions,
        accuracy,
        bestStreak,
        xpAwarded,
        isReplay,
        mistakes: storedMistakes,
        resetsAt,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("POST /api/activity/grammar-sprint/submit error:", error);
    return NextResponse.json(
      { error: "Failed to grade Grammar Sprint submission." },
      { status: 500 }
    );
  }
}
