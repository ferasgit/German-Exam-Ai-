import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import { ensurePracticeSeeded } from "@/lib/seedPractice";
import { parseBoard, parseLevel, parseSkill } from "@/lib/practiceConfig";
import PracticeQuestion, { type PracticeTeil } from "@/models/PracticeQuestion";
import PracticeAttempt from "@/models/PracticeAttempt";

type QuestionMode = "daily" | "mistakes" | "retry";

function parseMode(raw: string | null): QuestionMode {
  const lower = (raw || "").toLowerCase();
  if (lower === "mistakes") return "mistakes";
  if (lower === "retry") return "retry";
  return "daily";
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const params = req.nextUrl.searchParams;
    const board = parseBoard(params.get("board"));
    const level = parseLevel(params.get("level"), "B1");
    const skill = parseSkill(params.get("skill")) ?? "lesen";
    const rawTeil = Number(params.get("teil") || "1");
    const teil: PracticeTeil = rawTeil === 2 ? 2 : rawTeil === 3 ? 3 : 1;
    const mode = parseMode(params.get("mode"));

    await connectDB();
    await ensurePracticeSeeded();

    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const nextMidnight = new Date(startOfToday);
    nextMidnight.setDate(startOfToday.getDate() + 1);
    const nextRefreshAt = nextMidnight.toISOString();

    const questions = await PracticeQuestion.find({
      examBoard: board,
      level,
      skill,
      teil,
    })
      .sort({ order: 1 })
      .lean();

    const questionIds = questions.map((q) => q._id);
    const attempts = await PracticeAttempt.find({
      studentId: session.userId,
      questionId: { $in: questionIds },
    })
      .sort({ createdAt: -1 })
      .lean();

    const latestAttemptByQid = new Map<
      string,
      { isCorrect: boolean; score: number; xpEarned: number; createdAt: Date }
    >();
    const masteredQuestionIds = new Set<string>();
    const todayAttemptedIds = new Set<string>();
    const mistakeQuestionIds = new Set<string>();

    for (const att of attempts) {
      const qid = String(att.questionId);
      if (att.isCorrect) {
        masteredQuestionIds.add(qid);
      }
      if (att.createdAt && new Date(att.createdAt) >= startOfToday) {
        todayAttemptedIds.add(qid);
      }
      if (!latestAttemptByQid.has(qid)) {
        latestAttemptByQid.set(qid, {
          isCorrect: att.isCorrect,
          score: att.score,
          xpEarned: att.xpEarned,
          createdAt: att.createdAt,
        });
        if (!att.isCorrect) {
          mistakeQuestionIds.add(qid);
        }
      }
    }

    const dailyAvailable = questions.filter((q) => {
      const id = String(q._id);
      return !masteredQuestionIds.has(id) && !todayAttemptedIds.has(id);
    });

    let selectedQuestions = questions;
    let completedToday = false;
    let isRetrySession = false;

    if (mode === "daily") {
      if (questions.length > 0 && dailyAvailable.length === 0) {
        selectedQuestions = [];
        completedToday = true;
      } else {
        selectedQuestions = shuffleArray(dailyAvailable);
      }
    } else if (mode === "mistakes") {
      selectedQuestions = questions.filter((q) =>
        mistakeQuestionIds.has(String(q._id))
      );
      completedToday = false;
      isRetrySession = false;
    } else {
      // mode === "retry"
      const todaySet = questions.filter((q) =>
        todayAttemptedIds.has(String(q._id))
      );
      selectedQuestions = todaySet.length > 0 ? todaySet : questions;
      completedToday = false;
      isRetrySession = true;
    }

    const sanitizedQuestions = selectedQuestions.map((q) => {
      const id = String(q._id);
      return {
        id,
        examBoard: q.examBoard,
        level: q.level,
        skill: q.skill,
        teil: q.teil,
        questionType: q.questionType,
        maxAudioPlays: q.maxAudioPlays ?? null,
        title: q.title,
        instruction: q.instruction,
        passage: q.passage ?? null,
        audioText: q.audioText ?? null,
        audioUrl: q.audioUrl ?? null,
        formFields: q.formFields
          ? q.formFields.map((f) => ({ label: f.label, key: f.key }))
          : undefined,
        options: q.options ?? undefined,
        checklistPoints: q.checklistPoints ?? undefined,
        order: q.order,
        latestAttempt: latestAttemptByQid.get(id) ?? null,
      };
    });

    return NextResponse.json(
      {
        board,
        level,
        skill,
        teil,
        mode,
        questions: sanitizedQuestions,
        completedToday,
        nextRefreshAt,
        mistakeCount: mistakeQuestionIds.size,
        remainingUnseenCount: dailyAvailable.length,
        totalMasteredCount: masteredQuestionIds.size,
        totalQuestionsCount: questions.length,
        isRetrySession,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/practice/questions error:", error);
    return NextResponse.json(
      { error: "Failed to load practice questions." },
      { status: 500 }
    );
  }
}
