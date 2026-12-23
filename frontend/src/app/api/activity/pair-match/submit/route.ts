import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import { getCurrentWeekKey, getNextMondayResetIso } from "@/lib/weekKey";
import {
  PAIR_MATCH_LEVELS,
  computePairMatchLevelScore,
  type LevelScoreBreakdown,
} from "@/lib/pairMatchConfig";
import ActivityAttempt, { type IActivityMistake } from "@/models/ActivityAttempt";
import User from "@/models/User";
import UserFlashcard from "@/models/UserFlashcard";
import { Word } from "@/models/Word";

interface SubmittedLevelResult {
  level?: unknown;
  pairs?: unknown;
  moves?: unknown;
  elapsedSeconds?: unknown;
  timedOut?: unknown;
}

interface MissedWordDoc {
  _id: unknown;
  word: string;
  article?: "der" | "die" | "das" | null;
  english: string;
  level: string;
  category?: string;
  partOfSpeech?: string;
  exampleDe?: string;
  exampleEn?: string;
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      weekKey?: unknown;
      levelResults?: unknown;
      missedWordIds?: unknown;
    };

    if (!Array.isArray(body.levelResults) || body.levelResults.length === 0) {
      return NextResponse.json(
        { error: "levelResults array is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const weekKey = getCurrentWeekKey();
    const resetsAt = getNextMondayResetIso();

    const rawLevelResults = body.levelResults as SubmittedLevelResult[];
    const levelMap = new Map<number, SubmittedLevelResult>();
    for (const item of rawLevelResults) {
      const lvlNum = Number(item?.level);
      if (Number.isInteger(lvlNum) && lvlNum >= 1 && lvlNum <= 5) {
        levelMap.set(lvlNum, item);
      }
    }

    if (levelMap.size === 0) {
      return NextResponse.json(
        { error: "No valid levelResults provided." },
        { status: 400 }
      );
    }

    const gradedLevels: LevelScoreBreakdown[] = [];
    for (const spec of PAIR_MATCH_LEVELS) {
      const raw = levelMap.get(spec.level);
      if (!raw) continue;
      gradedLevels.push(
        computePairMatchLevelScore(spec, {
          pairs: Number(raw.pairs ?? spec.pairs),
          moves: Number(raw.moves ?? spec.pairs),
          elapsedSeconds: Number(raw.elapsedSeconds ?? 0),
          timedOut: Boolean(raw.timedOut),
        })
      );
    }

    const score = gradedLevels.reduce((sum, l) => sum + l.levelXp, 0);
    const totalPairs = gradedLevels.reduce((sum, l) => sum + l.pairs, 0);
    const totalMoves = gradedLevels.reduce((sum, l) => sum + l.moves, 0);
    const totalTimeSeconds = gradedLevels.reduce(
      (sum, l) => sum + l.elapsedSeconds,
      0
    );
    const accuracy =
      totalPairs > 0
        ? Math.min(
            100,
            Math.round((totalPairs / Math.max(totalPairs, totalMoves)) * 100)
          )
        : 0;

    // Validate unique missedWordIds
    const rawMissedIds = Array.isArray(body.missedWordIds)
      ? body.missedWordIds
      : [];
    const missedObjIds: mongoose.Types.ObjectId[] = [];
    const seenMissed = new Set<string>();
    for (const idVal of rawMissedIds) {
      const idStr = typeof idVal === "string" ? idVal.trim() : "";
      if (mongoose.Types.ObjectId.isValid(idStr) && !seenMissed.has(idStr)) {
        seenMissed.add(idStr);
        missedObjIds.push(new mongoose.Types.ObjectId(idStr));
      }
    }

    const [priorAttempts, missedWordDocs, student] = await Promise.all([
      ActivityAttempt.find({
        studentId: session.userId,
        activityType: "pair_match",
      })
        .select("weekKey score")
        .lean(),
      missedObjIds.length > 0
        ? (Word.find({ _id: { $in: missedObjIds } })
            .select(
              "_id word article english level category partOfSpeech exampleDe exampleEn"
            )
            .lean() as Promise<MissedWordDoc[]>)
        : Promise.resolve([] as MissedWordDoc[]),
      User.findById(session.userId).select("xp streak lastActiveAt").lean(),
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const isReplay = priorAttempts.some((a) => a.weekKey === weekKey);
    const previousHighScore = priorAttempts.reduce(
      (max, a) => Math.max(max, Number(a.score ?? 0)),
      0
    );
    const isNewHighScore = score > previousHighScore && score > 0;
    const highScore = Math.max(score, previousHighScore);
    const xpAwarded = isReplay ? 0 : score;

    const mistakes: IActivityMistake[] = missedWordDocs.map((w) => ({
      questionId: String(w._id),
      sentence: w.article ? `${w.article} ${w.word}` : w.word,
      userAnswer: "Mismatched pair",
      correctAnswer: w.english,
      translation: w.english,
      topic: w.category || w.partOfSpeech || "Vocabulary",
    }));

    const attempt = await ActivityAttempt.create({
      studentId: session.userId,
      activityType: "pair_match",
      weekKey,
      score,
      totalQuestions: totalPairs,
      accuracy,
      bestStreak: 0,
      xpAwarded,
      isReplay,
      mistakes,
      meta: {
        levelResults: gradedLevels,
        totalMoves,
        totalTimeSeconds,
        isNewHighScore,
      },
    });

    // Update User streak & XP (first completion of the week only)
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

    // Upsert all mismatched words into UserFlashcard for review
    if (missedWordDocs.length > 0) {
      const studentObjId = new mongoose.Types.ObjectId(session.userId);
      await UserFlashcard.bulkWrite(
        missedWordDocs.map((w) => ({
          updateOne: {
            filter: {
              studentId: studentObjId,
              source: "pair_match" as const,
              sourceRefId: String(w._id),
            },
            update: {
              $set: {
                front: w.article ? `${w.article} ${w.word}` : w.word,
                back: w.english,
                level: w.level,
                topic: w.category || w.partOfSpeech || "Vocabulary",
                exampleDe: w.exampleDe,
                exampleEn: w.exampleEn,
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
        totalPairs,
        totalMoves,
        totalTimeSeconds,
        accuracy,
        xpAwarded,
        isReplay,
        highScore,
        isNewHighScore,
        levelResults: gradedLevels,
        mistakes,
        resetsAt,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("POST /api/activity/pair-match/submit error:", error);
    return NextResponse.json(
      { error: "Failed to save Pair Match run." },
      { status: 500 }
    );
  }
}
