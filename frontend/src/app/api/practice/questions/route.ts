import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import { ensurePracticeSeeded } from "@/lib/seedPractice";
import { parseBoard, parseLevel, parseSkill } from "@/lib/practiceConfig";
import PracticeQuestion, { type PracticeTeil } from "@/models/PracticeQuestion";
import PracticeAttempt from "@/models/PracticeAttempt";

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

    await connectDB();
    await ensurePracticeSeeded();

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
    for (const att of attempts) {
      const qid = String(att.questionId);
      if (!latestAttemptByQid.has(qid)) {
        latestAttemptByQid.set(qid, {
          isCorrect: att.isCorrect,
          score: att.score,
          xpEarned: att.xpEarned,
          createdAt: att.createdAt,
        });
      }
    }

    const sanitizedQuestions = questions.map((q) => {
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
        questions: sanitizedQuestions,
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
