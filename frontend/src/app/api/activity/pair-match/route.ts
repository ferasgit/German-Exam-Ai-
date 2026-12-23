import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import {
  getCurrentWeekKey,
  getNextMondayResetIso,
  getWeekNumber,
} from "@/lib/weekKey";
import {
  PAIR_MATCH_LEVELS,
  PAIR_MATCH_TOTAL_PAIRS,
} from "@/lib/pairMatchConfig";
import ActivityAttempt from "@/models/ActivityAttempt";
import { Word } from "@/models/Word";

interface WordPoolDoc {
  _id: unknown;
  word: string;
  article?: "der" | "die" | "das" | null;
  english: string;
  level: string;
  category?: string;
  partOfSpeech: string;
}

export async function GET() {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const weekKey = getCurrentWeekKey();
    const resetsAt = getNextMondayResetIso();

    const [allWords, priorAttempts] = await Promise.all([
      Word.find()
        .sort({ createdAt: 1, _id: 1 })
        .select("_id word article english level category partOfSpeech")
        .lean() as Promise<WordPoolDoc[]>,
      ActivityAttempt.find({
        studentId: session.userId,
        activityType: "pair_match",
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    // Prefer concise words & short glosses so tiles stay clean and readable
    const conciseWords: WordPoolDoc[] = [];
    const seenWordKeys = new Set<string>();

    for (const w of allWords) {
      const key = String(w.word || "").trim().toLowerCase();
      if (!key || seenWordKeys.has(key)) continue;
      if (w.word.trim().length <= 20 && w.english.trim().length <= 28) {
        seenWordKeys.add(key);
        conciseWords.push(w);
      }
    }

    // Fallback top-up if fewer than 23 concise words exist
    if (conciseWords.length < PAIR_MATCH_TOTAL_PAIRS) {
      for (const w of allWords) {
        const key = String(w.word || "").trim().toLowerCase();
        if (!key || seenWordKeys.has(key)) continue;
        seenWordKeys.add(key);
        conciseWords.push(w);
      }
    }

    const pool = conciseWords;
    const selectedWords: WordPoolDoc[] = [];

    if (pool.length <= PAIR_MATCH_TOTAL_PAIRS) {
      selectedWords.push(...pool);
    } else {
      const totalBatches = Math.ceil(pool.length / PAIR_MATCH_TOTAL_PAIRS);
      const batchIndex = getWeekNumber(weekKey) % totalBatches;
      const start = batchIndex * PAIR_MATCH_TOTAL_PAIRS;
      const usedIds = new Set<string>();

      for (let i = 0; i < PAIR_MATCH_TOTAL_PAIRS; i += 1) {
        const candidate = pool[(start + i) % pool.length];
        const cid = String(candidate._id);
        if (!usedIds.has(cid)) {
          usedIds.add(cid);
          selectedWords.push(candidate);
        }
      }
    }

    let cursor = 0;
    const levels = PAIR_MATCH_LEVELS.map((spec) => {
      const slice = selectedWords.slice(cursor, cursor + spec.pairs);
      cursor += slice.length;
      return {
        level: spec.level,
        cols: spec.cols,
        rows: spec.rows,
        pairs: slice.length,
        targetMoves: spec.targetMoves,
        words: slice.map((w) => ({
          id: String(w._id),
          word: w.word,
          article: w.article ?? null,
          english: w.english,
          level: w.level,
          category: w.category || w.partOfSpeech,
        })),
      };
    }).filter((lvl) => lvl.pairs > 0);

    const weeklyCompleted = priorAttempts.some((a) => a.weekKey === weekKey);
    const highScore = priorAttempts.reduce(
      (max, a) => Math.max(max, Number(a.score ?? 0)),
      0
    );

    let bestTimeSeconds: number | null = null;
    for (const att of priorAttempts) {
      const totalTime = Number(att.meta?.totalTimeSeconds);
      if (Number.isFinite(totalTime) && totalTime > 0) {
        bestTimeSeconds =
          bestTimeSeconds === null
            ? totalTime
            : Math.min(bestTimeSeconds, totalTime);
      }
    }

    return NextResponse.json(
      {
        weekKey,
        resetsAt,
        weeklyCompleted,
        highScore,
        bestTimeSeconds,
        totalPairs: selectedWords.length,
        levels,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/activity/pair-match error:", error);
    return NextResponse.json(
      { error: "Failed to load weekly Pair Match challenge." },
      { status: 500 }
    );
  }
}
