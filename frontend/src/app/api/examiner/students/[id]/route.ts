import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Batch from "@/models/Batch";
import UserActivity from "@/models/UserActivity";
import PracticeAttempt from "@/models/PracticeAttempt";
import ActivityAttempt, { type IActivityMistake } from "@/models/ActivityAttempt";
import PracticeQuestion, {
  type CefrLevel,
  type ExamBoard,
  type PracticeSkill,
  type PracticeTeil,
} from "@/models/PracticeQuestion";

const VALID_SKILLS: readonly PracticeSkill[] = [
  "lesen",
  "hoeren",
  "schreiben",
  "sprechen",
];

interface PopulatedPracticeQuestion {
  _id: unknown;
  title?: string;
  instruction?: string;
  passage?: string;
  audioText?: string;
  options?: string[];
  correctAnswer?: unknown;
  explanation?: string;
  skill?: PracticeSkill;
  teil?: PracticeTeil;
  examBoard?: ExamBoard;
  level?: CefrLevel;
}

interface LeanUserDoc {
  _id: mongoose.Types.ObjectId;
  name?: string;
  email?: string;
  avatar?: string;
  image?: string;
  profileImage?: string;
  status?: string;
  xp?: number;
  streak?: number;
  batchId?: mongoose.Types.ObjectId | string;
  instituteId?: mongoose.Types.ObjectId | string;
  role?: string;
  createdAt?: Date | string;
}

interface LeanBatchDoc {
  _id: mongoose.Types.ObjectId;
  name?: string;
  code?: string;
  inviteCode?: string;
  level?: string;
  examinerId?: mongoose.Types.ObjectId | string;
  teacherId?: mongoose.Types.ObjectId | string;
  createdBy?: mongoose.Types.ObjectId | string;
}

interface LeanActivityDoc {
  _id: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId | string;
  studentId?: mongoose.Types.ObjectId | string;
  type?: string;
  category?: string;
  title?: string;
  module?: string;
  examName?: string;
  level?: string;
  xp?: number;
  xpEarned?: number;
  totalXp?: number;
  points?: number;
  durationMinutes?: number;
  practiceMinutes?: number;
  score?: number;
  maxScore?: number;
  passed?: boolean;
  date?: Date | string;
  createdAt?: Date | string;
}

interface JwtPayloadRecord {
  userId?: string;
  id?: string;
  _id?: string;
  sub?: string;
  exp?: number;
}

function verifyJwtPayload(token: string, secret: string): JwtPayloadRecord | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${header}.${payload}`)
      .digest("base64url");

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as JwtPayloadRecord;
    if (decoded.exp && Date.now() >= decoded.exp * 1000) return null;
    return decoded;
  } catch {
    return null;
  }
}

async function getExaminerContext(): Promise<{
  userId: string;
  instituteId: string;
} | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    const payload = verifyJwtPayload(cookie.value, secret);
    if (!payload) continue;
    const userId = payload.userId || payload.id || payload._id || payload.sub;
    if (!userId) continue;

    const user = (await User.findById(userId)
      .select("_id instituteId role")
      .lean()) as LeanUserDoc | null;

    if (user?.instituteId && (user.role === "examiner" || user.role === "teacher")) {
      return {
        userId: String(user._id),
        instituteId: String(user.instituteId),
      };
    }
  }
  return null;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const ctx = await getExaminerContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
    }

    const [student, allStudents, batches] = await Promise.all([
      User.findOne({ _id: id, instituteId: ctx.instituteId, role: "student" })
        .select("-passwordHash -password")
        .lean() as Promise<LeanUserDoc | null>,
      User.find({ instituteId: ctx.instituteId, role: "student" })
        .select("_id name xp batchId")
        .lean() as Promise<LeanUserDoc[]>,
      Batch.find({ instituteId: ctx.instituteId }).lean() as Promise<LeanBatchDoc[]>,
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Ensure PracticeQuestion model is registered before populate
    void PracticeQuestion.modelName;

    const allStudentIds = allStudents.map((s) => s._id);
    const [
      allActivities,
      practiceXpAgg,
      activityXpAgg,
      studentPracticeAttempts,
      studentActivityAttempts,
    ] = await Promise.all([
      UserActivity.find({
        $or: [
          { userId: { $in: allStudentIds } },
          { studentId: { $in: allStudentIds } },
        ],
      })
        .sort({ createdAt: -1 })
        .lean() as Promise<LeanActivityDoc[]>,
      PracticeAttempt.aggregate([
        { $match: { studentId: { $in: allStudentIds } } },
        { $group: { _id: "$studentId", xp: { $sum: "$xpEarned" } } },
      ]) as Promise<{ _id: unknown; xp: number }[]>,
      ActivityAttempt.aggregate([
        { $match: { studentId: { $in: allStudentIds } } },
        { $group: { _id: "$studentId", xp: { $sum: "$xpAwarded" } } },
      ]) as Promise<{ _id: unknown; xp: number }[]>,
      PracticeAttempt.find({ studentId: student._id })
        .populate<{ questionId: PopulatedPracticeQuestion | null }>({
          path: "questionId",
          model: PracticeQuestion,
          select:
            "title instruction passage audioText options correctAnswer explanation skill teil examBoard level",
        })
        .sort({ createdAt: -1 })
        .lean(),
      ActivityAttempt.find({ studentId: student._id })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const xpByUser = new Map<string, number>();
    for (const act of allActivities) {
      const uid = String(act.userId || act.studentId || "");
      const xp = Number(act.xpEarned ?? act.xp ?? act.totalXp ?? act.points ?? 0);
      if (uid) xpByUser.set(uid, (xpByUser.get(uid) || 0) + xp);
    }

    const practiceXpByUser = new Map<string, number>();
    for (const row of practiceXpAgg) {
      if (row?._id) {
        practiceXpByUser.set(String(row._id), Number(row.xp || 0));
      }
    }

    const activityXpByUser = new Map<string, number>();
    for (const row of activityXpAgg) {
      if (row?._id) {
        activityXpByUser.set(String(row._id), Number(row.xp || 0));
      }
    }

    const rankedAll = allStudents
      .map((s) => {
        const sid = String(s._id);
        const derivedXp =
          (xpByUser.get(sid) || 0) +
          (practiceXpByUser.get(sid) || 0) +
          (activityXpByUser.get(sid) || 0);
        return {
          _id: sid,
          name: s.name || "",
          batchId: s.batchId ? String(s.batchId) : null,
          xp: Math.max(Number(s.xp ?? 0), derivedXp),
        };
      })
      .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));

    const instituteRank = rankedAll.findIndex((s) => s._id === id) + 1;
    const studentBatchId = student.batchId ? String(student.batchId) : null;
    const rankedBatch = studentBatchId
      ? rankedAll.filter((s) => s.batchId === studentBatchId)
      : [];
    const batchRank = studentBatchId
      ? rankedBatch.findIndex((s) => s._id === id) + 1
      : null;

    const batch = batches.find((b) => String(b._id) === studentBatchId);
    const batchCode = batch?.code || batch?.inviteCode || "—";
    const inferredLevel = batchCode.match(/^(A1|A2|B1|B2|C1)-/i)?.[1]?.toUpperCase();
    const batchLevel = batch?.level || inferredLevel || "—";

    // Filter this student's UserActivity rows into Activity vs Exams
    const myActivities = allActivities.filter(
      (a) => String(a.userId || a.studentId || "") === id
    );

    const practiceActivities = myActivities
      .filter((a) => !String(a.type || a.category || "").toLowerCase().includes("exam"))
      .slice(0, 50)
      .map((a) => ({
        _id: String(a._id),
        title: a.title || a.module || a.type || "Activity Session",
        xp: Number(a.xpEarned ?? a.xp ?? a.points ?? 0),
        durationMin: Number(a.durationMinutes ?? a.practiceMinutes ?? 0),
        date: a.createdAt || a.date || null,
      }));

    // Ready to merge a future ExamResult collection here later
    const examResults = myActivities
      .filter((a) => String(a.type || a.category || "").toLowerCase().includes("exam"))
      .slice(0, 50)
      .map((a) => ({
        _id: String(a._id),
        title: a.title || a.examName || "Mock Exam",
        level: a.level || batchLevel,
        score: Number(a.score ?? 0),
        maxScore: Number(a.maxScore ?? 100),
        status: a.passed === false ? "Needs Review" : "Passed",
        date: a.createdAt || a.date || null,
      }));

    // Compute live summary & populated history from PracticeAttempt
    const skillBreakdown: Record<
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
    let mistakeCount = 0;

    const practiceAttempts = studentPracticeAttempts.map((att) => {
      const populated = att.questionId;
      const resolvedSkill = (populated?.skill || att.skill) as PracticeSkill;
      const resolvedTeil = (populated?.teil || att.teil) as PracticeTeil;
      const resolvedBoard = (populated?.examBoard || att.examBoard) as ExamBoard;
      const resolvedLevel = (populated?.level || att.level) as CefrLevel;
      const mistakes = Array.isArray(att.mistakes) ? att.mistakes : [];

      if (skillBreakdown[resolvedSkill]) {
        skillBreakdown[resolvedSkill].attempts += 1;
        if (att.isCorrect) {
          skillBreakdown[resolvedSkill].correctCount += 1;
        }
      }

      if (att.isCorrect) totalCorrect += 1;
      totalPracticeXp += Number(att.xpEarned || 0);
      mistakeCount += mistakes.length;

      return {
        id: String(att._id),
        createdAt: att.createdAt ? new Date(att.createdAt).toISOString() : "",
        examBoard: resolvedBoard,
        level: resolvedLevel,
        skill: resolvedSkill,
        teil: resolvedTeil,
        questionTitle:
          populated?.title || `${resolvedSkill.toUpperCase()} · Teil ${resolvedTeil}`,
        prompt: populated?.instruction || "",
        passage: populated?.passage || "",
        audioText: populated?.audioText || "",
        options: Array.isArray(populated?.options) ? populated.options : [],
        explanation: populated?.explanation || "",
        userAnswer: att.userAnswer,
        correctAnswer:
          att.correctAnswer !== undefined
            ? att.correctAnswer
            : populated?.correctAnswer,
        isCorrect: Boolean(att.isCorrect),
        score: Number(att.score || 0),
        mistakes,
        feedback: att.feedback || "",
        xpEarned: Number(att.xpEarned || 0),
        isRetry: Boolean(att.isRetry),
      };
    });

    for (const sk of VALID_SKILLS) {
      const bucket = skillBreakdown[sk];
      bucket.accuracy =
        bucket.attempts > 0
          ? Math.round((bucket.correctCount / bucket.attempts) * 100)
          : 0;
    }

    const completedDrills = practiceAttempts.length;
    const overallAccuracy =
      completedDrills > 0
        ? Math.round((totalCorrect / completedDrills) * 100)
        : 0;

    const activityAttempts = studentActivityAttempts.map((att) => {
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

    const activityTotalXp = activityAttempts.reduce(
      (sum, a) => sum + a.xpAwarded,
      0
    );

    // Consistent streak computation across PracticeAttempt, ActivityAttempt & UserActivity
    const activityDays = new Set([
      ...studentPracticeAttempts
        .filter((a) => a.createdAt)
        .map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
      ...studentActivityAttempts
        .filter((a) => a.createdAt)
        .map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
      ...myActivities
        .filter((a): a is LeanActivityDoc & { createdAt: Date | string } =>
          Boolean(a.createdAt)
        )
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
    const streak = Math.max(Number(student.streak ?? 0), computedStreak);

    const derivedTotalXp =
      (xpByUser.get(id) || 0) + totalPracticeXp + activityTotalXp;
    const studentXp = Math.max(Number(student.xp ?? 0), derivedTotalXp);

    return NextResponse.json(
      {
        student: {
          _id: id,
          name: student.name || "Unnamed Student",
          email: student.email || "",
          avatar: student.avatar || student.image || student.profileImage || null,
          status: student.status || "active",
          xp: studentXp,
          streak,
          batchName: batch?.name || "Unassigned",
          batchCode,
          batchLevel,
          createdAt: student.createdAt,
        },
        ranks: {
          instituteRank,
          instituteTotal: rankedAll.length,
          batchRank,
          batchTotal: rankedBatch.length,
        },
        summary: {
          overallAccuracy,
          completedDrills,
          mistakeCount,
          totalXpEarned: totalPracticeXp,
          streak,
          skillBreakdown,
        },
        activitySummary: {
          totalSessions: activityAttempts.length,
          averageAccuracy:
            activityAttempts.length > 0
              ? Math.round(
                  activityAttempts.reduce((sum, a) => sum + a.accuracy, 0) /
                    activityAttempts.length
                )
              : 0,
          totalMistakes: activityAttempts.reduce(
            (sum, a) => sum + a.mistakes.length,
            0
          ),
          totalXpEarned: activityTotalXp,
        },
        counts: {
          practice: completedDrills,
          activity: activityAttempts.length + practiceActivities.length,
          exam: examResults.length,
        },
        practiceAttempts,
        activityAttempts,
        practiceActivities,
        examResults,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Student performance GET error:", error);
    return NextResponse.json({ error: "Failed to load student details" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const ctx = await getExaminerContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
    }

    const student = (await User.findOne({
      _id: id,
      instituteId: ctx.instituteId,
      role: "student",
    }).lean()) as LeanUserDoc | null;

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Verify this student belongs to one of this teacher's batches
    if (student.batchId) {
      const batch = (await Batch.findById(student.batchId).lean()) as LeanBatchDoc | null;
      const ownerId = String(
        batch?.examinerId || batch?.teacherId || batch?.createdBy || ""
      );
      if (batch && ownerId && ownerId !== ctx.userId) {
        return NextResponse.json(
          { error: "You can only remove students from your own batches." },
          { status: 403 }
        );
      }
    }

    await Promise.all([
      UserActivity.deleteMany({
        $or: [{ userId: student._id }, { studentId: student._id }],
      }),
      PracticeAttempt.deleteMany({ studentId: student._id }),
      ActivityAttempt.deleteMany({ studentId: student._id }),
      User.deleteOne({ _id: student._id }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete student error:", error);
    return NextResponse.json({ error: "Failed to remove student" }, { status: 500 });
  }
}