import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Batch from "@/models/Batch";
import Institute from "@/models/Institute";
import UserActivity from "@/models/UserActivity";
import PracticeAttempt from "@/models/PracticeAttempt";
import ActivityAttempt from "@/models/ActivityAttempt";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

async function requireStudent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session || session.role !== "student") return null;

  return session;
}

// GET /api/student/activity — Load student profile, stats, and recent activities
export async function GET() {
  try {
    const session = await requireStudent();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const [studentDoc, activities, practiceAttempts, activityAttempts] =
      await Promise.all([
        User.findById(session.userId)
          .select("name email targetLevel instituteId batchId status xp streak lastActiveAt")
          .lean(),
        UserActivity.find({ userId: session.userId })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean(),
        PracticeAttempt.find({ studentId: session.userId })
          .select("xpEarned createdAt")
          .lean(),
        ActivityAttempt.find({ studentId: session.userId })
          .select("xpAwarded createdAt")
          .lean(),
      ]);

    if (!studentDoc) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const student = studentDoc as typeof studentDoc & {
      xp?: number;
      streak?: number;
      avatar?: string | null;
    };

    const [instituteDoc, batchDoc] = await Promise.all([
      student.instituteId
        ? Institute.findById(student.instituteId)
            .select("name code tokenBalance plan")
            .lean()
        : null,
      student.batchId
        ? Batch.findById(student.batchId)
            .select("name inviteCode level")
            .lean()
        : null,
    ]);

    // Compute streak from recent activity dates (consecutive days ending today or yesterday)
    const activityDays = new Set([
      ...activities
        .filter((a) => a.createdAt)
        .map((a) => new Date(a.createdAt).toISOString().slice(0, 10)),
      ...practiceAttempts
        .filter((p) => p.createdAt)
        .map((p) => new Date(p.createdAt).toISOString().slice(0, 10)),
      ...activityAttempts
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

    const ownActivityXp =
      activities.reduce(
        (sum, a) =>
          sum +
          Number(
            a.xpEarned ??
              (a as unknown as { xp?: number; totalXp?: number }).xp ??
              (a as unknown as { totalXp?: number }).totalXp ??
              0
          ),
        0
      ) +
      practiceAttempts.reduce((sum, p) => sum + Number(p.xpEarned ?? 0), 0) +
      activityAttempts.reduce((sum, a) => sum + Number(a.xpAwarded ?? 0), 0);

    let totalXp = Math.max(Number(student.xp ?? 0), ownActivityXp);
    const streak = Math.max(Number(student.streak ?? 0), computedStreak);
    const tokens = Number(instituteDoc?.tokenBalance ?? 0);

    let instituteRank = 1;
    let instituteTotal = 1;
    let batchRank: number | null = student.batchId ? 1 : null;
    let batchTotal = student.batchId ? 1 : 0;
    let batchLeaderboard: {
      id: string;
      name: string;
      xp: number;
      rank: number;
      isCurrentUser: boolean;
    }[] = [];
    let instituteLeaderboard: {
      id: string;
      name: string;
      batchName: string;
      xp: number;
      rank: number;
      isCurrentUser: boolean;
    }[] = [];

    if (student.instituteId) {
      const [instStudents, instBatches] = await Promise.all([
        User.find({ instituteId: student.instituteId, role: "student" })
          .select("_id name batchId xp")
          .lean(),
        Batch.find({ instituteId: student.instituteId })
          .select("_id name")
          .lean(),
      ]);

      const instStudentIds = instStudents.map((s) => s._id);
      const [instActivities, instPracticeAttempts, instActivityAttempts] =
        await Promise.all([
          UserActivity.find({ userId: { $in: instStudentIds } })
            .select("userId xpEarned")
            .lean(),
          PracticeAttempt.find({ studentId: { $in: instStudentIds } })
            .select("studentId xpEarned")
            .lean(),
          ActivityAttempt.find({ studentId: { $in: instStudentIds } })
            .select("studentId xpAwarded")
            .lean(),
        ]);

      const xpByUser = new Map<string, number>();
      for (const act of instActivities) {
        const uid = String(act.userId || "");
        if (!uid) continue;
        const val = Number(
          act.xpEarned ??
            (act as unknown as { xp?: number; totalXp?: number }).xp ??
            0
        );
        xpByUser.set(uid, (xpByUser.get(uid) || 0) + val);
      }
      for (const pat of instPracticeAttempts) {
        const uid = String(pat.studentId || "");
        if (!uid) continue;
        xpByUser.set(uid, (xpByUser.get(uid) || 0) + Number(pat.xpEarned ?? 0));
      }
      for (const aat of instActivityAttempts) {
        const uid = String(aat.studentId || "");
        if (!uid) continue;
        xpByUser.set(uid, (xpByUser.get(uid) || 0) + Number(aat.xpAwarded ?? 0));
      }

      const batchNameById = new Map<string, string>(
        instBatches.map((b) => [String(b._id), b.name || "Batch"])
      );

      const rankedInstitute = instStudents
        .map((s) => {
          const sid = String(s._id);
          const sExtra = s as typeof s & { xp?: number };
          const xp = Math.max(Number(sExtra.xp ?? 0), xpByUser.get(sid) ?? 0);
          const bid = s.batchId ? String(s.batchId) : null;
          return {
            id: sid,
            name: s.name || "Student",
            batchId: bid,
            batchName: bid ? batchNameById.get(bid) || "General" : "General",
            xp,
            isCurrentUser: sid === session.userId,
          };
        })
        .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));

      instituteTotal = Math.max(rankedInstitute.length, 1);
      const selfInstIdx = rankedInstitute.findIndex((s) => s.isCurrentUser);
      if (selfInstIdx >= 0) {
        instituteRank = selfInstIdx + 1;
        totalXp = rankedInstitute[selfInstIdx].xp;
      }

      instituteLeaderboard = rankedInstitute.slice(0, 10).map((s, idx) => ({
        id: s.id,
        name: s.name,
        batchName: s.batchName,
        xp: s.xp,
        rank: idx + 1,
        isCurrentUser: s.isCurrentUser,
      }));

      if (student.batchId) {
        const myBatchId = String(student.batchId);
        const rankedBatch = rankedInstitute.filter((s) => s.batchId === myBatchId);
        batchTotal = rankedBatch.length;
        const selfBatchIdx = rankedBatch.findIndex((s) => s.isCurrentUser);
        batchRank = selfBatchIdx >= 0 ? selfBatchIdx + 1 : null;
        batchLeaderboard = rankedBatch.slice(0, 10).map((s, idx) => ({
          id: s.id,
          name: s.name,
          xp: s.xp,
          rank: idx + 1,
          isCurrentUser: s.isCurrentUser,
        }));
      }
    }

    const completedCount = activities.length;

    return NextResponse.json({
      student: {
        id: session.userId,
        name: student.name,
        email: student.email,
        targetLevel: student.targetLevel || "B1",
        instituteName: instituteDoc?.name || "Independent",
        instituteCode: instituteDoc?.code || "—",
        batchName: batchDoc?.name || "General",
        batchCode: batchDoc?.inviteCode || "—",
        batchLevel: batchDoc?.level || student.targetLevel || "B1",
        status: student.status || "active",
        avatar: student.avatar || null,
      },
      stats: {
        totalXp,
        completedCount,
        streak,
        tokens,
        instituteRank,
        instituteTotal,
        batchRank,
        batchTotal,
      },
      leaderboards: {
        batch: batchLeaderboard,
        institute: instituteLeaderboard,
      },
      activities: activities.map((a) => ({
        id: a._id.toString(),
        type: a.type,
        title: a.title,
        score: a.score,
        maxScore: a.maxScore,
        xpEarned: a.xpEarned,
        createdAt: a.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET Student Activity Error:", error);
    return NextResponse.json(
      { error: "Failed to load student activity." },
      { status: 500 }
    );
  }
}

// POST /api/student/activity — Log a completed flashcard, mini-game, or speaking drill
export async function POST(req: Request) {
  try {
    const session = await requireStudent();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { type, title, score, maxScore, xpEarned, durationSeconds, metadata } =
      await req.json();

    if (!type || !title) {
      return NextResponse.json(
        { error: "Activity type and title are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const activity = new UserActivity({
      userId: session.userId,
      instituteId: session.instituteId || null,
      type,
      title: title.trim(),
      score: Number(score) || 0,
      maxScore: Number(maxScore) || 100,
      xpEarned: Number(xpEarned) || 10,
      durationSeconds: Number(durationSeconds) || 0,
      metadata: metadata || {},
    });

    await activity.save();

    return NextResponse.json(
      {
        activity: {
          id: activity._id.toString(),
          type: activity.type,
          title: activity.title,
          score: activity.score,
          maxScore: activity.maxScore,
          xpEarned: activity.xpEarned,
          createdAt: activity.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Student Activity Error:", error);
    return NextResponse.json(
      { error: "Failed to save activity." },
      { status: 500 }
    );
  }
}