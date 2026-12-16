import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Batch from "@/models/Batch";
import Institute from "@/models/Institute";
import UserActivity from "@/models/UserActivity";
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

    const [student, activities] = await Promise.all([
      User.findById(session.userId)
        .select("name email targetLevel instituteId batchId")
        .lean(),
      UserActivity.find({ userId: session.userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const [institute, batch] = await Promise.all([
      student.instituteId
        ? Institute.findById(student.instituteId).select("name code").lean()
        : null,
      student.batchId
        ? Batch.findById(student.batchId).select("name").lean()
        : null,
    ]);

    const totalXp = activities.reduce((sum, a) => sum + (a.xpEarned || 0), 0);
    const completedCount = activities.length;

    return NextResponse.json({
      student: {
        name: student.name,
        email: student.email,
        targetLevel: student.targetLevel || "B1",
        instituteName: institute?.name || "Independent",
        batchName: batch?.name || "General",
      },
      stats: {
        totalXp,
        completedCount,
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