import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import { ensurePracticeSeeded } from "@/lib/seedPractice";
import {
  getSectionMetadata,
  parseBoard,
  parseLevel,
  parseSkill,
} from "@/lib/practiceConfig";
import PracticeQuestion, { type CefrLevel } from "@/models/PracticeQuestion";
import PracticeAttempt from "@/models/PracticeAttempt";
import User from "@/models/User";

export async function GET(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    await ensurePracticeSeeded();

    const student = await User.findById(session.userId)
      .select("targetLevel")
      .lean();

    const rawTarget = student?.targetLevel;
    const studentTargetLevel: CefrLevel = parseLevel(rawTarget, "B1");

    const params = req.nextUrl.searchParams;
    const board = parseBoard(params.get("board"));
    const level = params.get("level")
      ? parseLevel(params.get("level"), studentTargetLevel)
      : studentTargetLevel;
    const skill = parseSkill(params.get("skill")) ?? "lesen";

    const sectionMeta = getSectionMetadata(board, level, skill);

    const [questions, attempts] = await Promise.all([
      PracticeQuestion.find({ examBoard: board, level, skill })
        .select("_id teil")
        .lean(),
      PracticeAttempt.find({
        studentId: session.userId,
        examBoard: board,
        level,
        skill,
      })
        .select("questionId teil isCorrect createdAt")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const questionIdsByTeil = new Map<number, Set<string>>();
    for (const q of questions) {
      const set = questionIdsByTeil.get(q.teil) || new Set<string>();
      set.add(String(q._id));
      questionIdsByTeil.set(q.teil, set);
    }

    // Track latest attempt per questionId inside each Teil
    const latestByTeilQuestion = new Map<number, Map<string, boolean>>();
    for (const att of attempts) {
      const qid = String(att.questionId);
      const validIds = questionIdsByTeil.get(att.teil);
      if (!validIds || !validIds.has(qid)) continue;

      const teilMap = latestByTeilQuestion.get(att.teil) || new Map<string, boolean>();
      if (!teilMap.has(qid)) {
        teilMap.set(qid, Boolean(att.isCorrect));
      }
      latestByTeilQuestion.set(att.teil, teilMap);
    }

    const teileWithStats = sectionMeta.teile.map((teilMeta) => {
      const totalQuestions = questionIdsByTeil.get(teilMeta.teil)?.size ?? 0;
      const latestMap = latestByTeilQuestion.get(teilMeta.teil) || new Map<string, boolean>();

      let correctCount = 0;
      let wrongCount = 0;
      for (const isCorrect of latestMap.values()) {
        if (isCorrect) correctCount += 1;
        else wrongCount += 1;
      }

      const completedCount = latestMap.size;
      const accuracyPercent =
        completedCount > 0 ? Math.round((correctCount / completedCount) * 100) : 0;
      const completionPercent =
        totalQuestions > 0
          ? Math.min(100, Math.round((completedCount / totalQuestions) * 100))
          : 0;

      return {
        ...teilMeta,
        correctCount,
        wrongCount,
        accuracyPercent,
        completedCount,
        totalQuestions,
        completionPercent,
      };
    });

    return NextResponse.json(
      {
        board,
        level,
        studentTargetLevel,
        skill,
        section: {
          skill: sectionMeta.skill,
          germanTitle: sectionMeta.germanTitle,
          englishTitle: sectionMeta.englishTitle,
          displayTitle: sectionMeta.displayTitle,
          description: sectionMeta.description,
          durationApprox: sectionMeta.durationApprox,
        },
        teile: teileWithStats,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/practice/overview error:", error);
    return NextResponse.json(
      { error: "Failed to load practice overview." },
      { status: 500 }
    );
  }
}
