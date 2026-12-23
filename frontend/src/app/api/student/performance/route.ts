import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import PracticeAttempt from "@/models/PracticeAttempt";
import ActivityAttempt, { type IActivityMistake } from "@/models/ActivityAttempt";
import PracticeQuestion, {
  type CefrLevel,
  type ExamBoard,
  type PracticeSkill,
  type PracticeTeil,
} from "@/models/PracticeQuestion";
import User from "@/models/User";
import UserActivity from "@/models/UserActivity";

type PerformanceCategory = "practice" | "activity" | "exam";
type SkillFilter = "all" | PracticeSkill;

const VALID_SKILLS: readonly PracticeSkill[] = [
  "lesen",
  "hoeren",
  "schreiben",
  "sprechen",
];

interface PopulatedQuestion {
  _id: unknown;
  title?: string;
  skill?: PracticeSkill;
  teil?: PracticeTeil;
  examBoard?: ExamBoard;
  level?: CefrLevel;
  explanation?: string;
}

function parseCategory(raw: string | null): PerformanceCategory {
  const lower = (raw || "").toLowerCase();
  if (lower === "activity") return "activity";
  if (lower === "exam") return "exam";
  return "practice";
}

function parseSkillFilter(raw: string | null): SkillFilter {
  const lower = (raw || "").toLowerCase();
  if (VALID_SKILLS.includes(lower as PracticeSkill)) {
    return lower as PracticeSkill;
  }
  return "all";
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const params = req.nextUrl.searchParams;
    const category = parseCategory(params.get("category"));
    const skillFilter = parseSkillFilter(params.get("skill"));
    const boardParam = (params.get("board") || "all").toLowerCase();
    const levelParam = (params.get("level") || "all").toUpperCase();
    const resultParam = (params.get("result") || "all").toLowerCase();
    const sortParam = (params.get("sort") || "newest").toLowerCase();

    await connectDB();
    // Ensure PracticeQuestion model is registered before populate
    void PracticeQuestion.modelName;

    const [student, allPracticeAttempts, allActivityAttempts, userActivities] =
      await Promise.all([
        User.findById(session.userId)
          .select("xp streak lastActiveAt")
          .lean(),
        PracticeAttempt.find({ studentId: session.userId })
          .populate<{ questionId: PopulatedQuestion | null }>({
            path: "questionId",
            model: PracticeQuestion,
            select: "title skill teil examBoard level explanation",
          })
          .sort({ createdAt: -1 })
          .lean(),
        ActivityAttempt.find({ studentId: session.userId })
          .sort({ createdAt: -1 })
          .lean(),
        UserActivity.find({ userId: session.userId })
          .select("xpEarned createdAt")
          .lean(),
      ]);

    // Compute per-skill breakdown and summary KPIs across all practice attempts
    const perSkill: Record<
      PracticeSkill,
      { attempts: number; correctCount: number; accuracy: number }
    > = {
      lesen: { attempts: 0, correctCount: 0, accuracy: 0 },
      hoeren: { attempts: 0, correctCount: 0, accuracy: 0 },
      schreiben: { attempts: 0, correctCount: 0, accuracy: 0 },
      sprechen: { attempts: 0, correctCount: 0, accuracy: 0 },
    };

    let totalCorrect = 0;
    let totalPracticeXp = 0;
    let totalMistakes = 0;

    const normalizedAttempts = allPracticeAttempts.map((att) => {
      const populated = att.questionId;
      const resolvedSkill = (populated?.skill || att.skill) as PracticeSkill;
      const resolvedTeil = (populated?.teil || att.teil) as PracticeTeil;
      const resolvedBoard = (populated?.examBoard || att.examBoard) as ExamBoard;
      const resolvedLevel = (populated?.level || att.level) as CefrLevel;
      const mistakes = Array.isArray(att.mistakes) ? att.mistakes : [];

      if (perSkill[resolvedSkill]) {
        perSkill[resolvedSkill].attempts += 1;
        if (att.isCorrect) {
          perSkill[resolvedSkill].correctCount += 1;
        }
      }

      if (att.isCorrect) totalCorrect += 1;
      totalPracticeXp += Number(att.xpEarned || 0);
      totalMistakes += mistakes.length;

      return {
        id: String(att._id),
        createdAt: att.createdAt ? new Date(att.createdAt).toISOString() : "",
        examBoard: resolvedBoard,
        level: resolvedLevel,
        skill: resolvedSkill,
        teil: resolvedTeil,
        questionTitle: populated?.title || `${resolvedSkill.toUpperCase()} · Teil ${resolvedTeil}`,
        explanation: populated?.explanation || "",
        isCorrect: Boolean(att.isCorrect),
        score: Number(att.score || 0),
        xpEarned: Number(att.xpEarned || 0),
        userAnswer: att.userAnswer,
        feedback: att.feedback || "",
        mistakes,
      };
    });

    for (const sk of VALID_SKILLS) {
      const bucket = perSkill[sk];
      bucket.accuracy =
        bucket.attempts > 0
          ? Math.round((bucket.correctCount / bucket.attempts) * 100)
          : 0;
    }

    const totalAttempts = normalizedAttempts.length;
    const overallAccuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    // Streak calculation consistent with /api/student/activity & /api/practice/submit
    const activityDays = new Set([
      ...allPracticeAttempts
        .filter((a) => a.createdAt)
        .map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
      ...allActivityAttempts
        .filter((a) => a.createdAt)
        .map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
      ...userActivities
        .filter((a) => a.createdAt)
        .map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
    ]);
    let computedStreak = 0;
    const cursor = new Date();
    if (!activityDays.has(cursor.toISOString().slice(0, 10))) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    while (activityDays.has(cursor.toISOString().slice(0, 10))) {
      computedStreak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    const currentStreak = Math.max(Number(student?.streak ?? 0), computedStreak);

    let history =
      category === "practice"
        ? skillFilter === "all"
          ? normalizedAttempts
          : normalizedAttempts.filter((item) => item.skill === skillFilter)
        : [];

    if (category === "practice") {
      if (boardParam === "goethe" || boardParam === "telc") {
        history = history.filter((item) => item.examBoard === boardParam);
      }
      if (["A1", "A2", "B1", "B2"].includes(levelParam)) {
        history = history.filter((item) => item.level === levelParam);
      }
      if (resultParam === "mistakes") {
        history = history.filter((item) => !item.isCorrect);
      } else if (resultParam === "correct") {
        history = history.filter((item) => item.isCorrect);
      }
      if (sortParam === "oldest") {
        history = [...history].reverse();
      }
    }

    const activityHistory = allActivityAttempts.map((att) => {
      const mistakes: IActivityMistake[] = Array.isArray(att.mistakes)
        ? att.mistakes
        : [];
      return {
        id: String(att._id),
        createdAt: att.createdAt ? new Date(att.createdAt).toISOString() : "",
        activityType: att.activityType,
        title:
          att.activityType === "grammar_sprint"
            ? "Grammar Sprint"
            : "Pair Match",
        weekKey: att.weekKey,
        score: Number(att.score || 0),
        totalQuestions: Number(att.totalQuestions || 0),
        accuracy: Number(att.accuracy || 0),
        bestStreak: Number(att.bestStreak || 0),
        xpAwarded: Number(att.xpAwarded || 0),
        isReplay: Boolean(att.isReplay),
        mistakes,
        meta: att.meta ?? null,
      };
    });

    const activityTotalSessions = activityHistory.length;
    const activityAverageAccuracy =
      activityTotalSessions > 0
        ? Math.round(
            activityHistory.reduce((sum, a) => sum + a.accuracy, 0) /
              activityTotalSessions
          )
        : 0;
    const activityTotalMistakes = activityHistory.reduce(
      (sum, a) => sum + a.mistakes.length,
      0
    );
    const activityTotalXp = activityHistory.reduce(
      (sum, a) => sum + a.xpAwarded,
      0
    );

    return NextResponse.json(
      {
        category,
        skill: skillFilter,
        wired: category === "practice" || category === "activity",
        placeholderMessage:
          category === "exam"
            ? "Full Exam Simulator session logs will sync here soon."
            : null,
        summary: {
          totalAttempts,
          overallAccuracy,
          totalXpEarned: totalPracticeXp,
          currentStreak,
          totalMistakes,
          perSkill,
        },
        activitySummary: {
          totalSessions: activityTotalSessions,
          averageAccuracy: activityAverageAccuracy,
          totalMistakes: activityTotalMistakes,
          totalXpEarned: activityTotalXp,
        },
        counts: {
          practice: totalAttempts,
          activity: activityTotalSessions,
          exam: 0,
        },
        history,
        activityHistory,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/student/performance error:", error);
    return NextResponse.json(
      { error: "Failed to load student performance." },
      { status: 500 }
    );
  }
}
