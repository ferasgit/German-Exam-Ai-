import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Batch from "@/models/Batch";
import UserActivity from "@/models/UserActivity";

function verifyJwtPayload(token: string, secret: string): Record<string, any> | null {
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

    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (decoded.exp && Date.now() >= decoded.exp * 1000) return null;
    return decoded;
  } catch {
    return null;
  }
}

async function getExaminerInstituteId() {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    const payload = verifyJwtPayload(cookie.value, secret);
    if (!payload) continue;
    const userId = payload.userId || payload.id || payload._id || payload.sub;
    if (!userId) continue;

    const user = (await User.findById(userId).select("instituteId role").lean()) as any;
    if (user?.instituteId && (user.role === "examiner" || user.role === "teacher")) {
      return String(user.instituteId);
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
    const instituteId = await getExaminerInstituteId();
    if (!instituteId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
    }

    const [student, allStudents, batches] = await Promise.all([
      User.findOne({ _id: id, instituteId, role: "student" })
        .select("-passwordHash -password")
        .lean() as Promise<any>,
      User.find({ instituteId, role: "student" })
        .select("_id name xp batchId")
        .lean() as Promise<any[]>,
      Batch.find({ instituteId }).lean() as Promise<any[]>,
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const allStudentIds = allStudents.map((s) => s._id);
    const allActivities = (await UserActivity.find({
      $or: [{ userId: { $in: allStudentIds } }, { studentId: { $in: allStudentIds } }],
    })
      .sort({ createdAt: -1 })
      .lean()) as any[];

    const xpByUser = new Map<string, number>();
    for (const act of allActivities) {
      const uid = String(act.userId || act.studentId || "");
      const xp = Number(act.xp ?? act.totalXp ?? act.points ?? 0);
      if (uid) xpByUser.set(uid, (xpByUser.get(uid) || 0) + xp);
    }

    const rankedAll = allStudents
      .map((s) => ({
        _id: String(s._id),
        name: s.name || "",
        batchId: s.batchId ? String(s.batchId) : null,
        xp: Number(s.xp ?? xpByUser.get(String(s._id)) ?? 0),
      }))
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

    // Filter this student's activities into Practice vs Exams
    const myActivities = allActivities.filter(
      (a) => String(a.userId || a.studentId || "") === id
    );

    const practiceActivities = myActivities
      .filter((a) => !String(a.type || a.category || "").toLowerCase().includes("exam"))
      .slice(0, 20)
      .map((a) => ({
        _id: String(a._id),
        title: a.title || a.module || a.type || "Practice Session",
        xp: Number(a.xp ?? a.points ?? 0),
        durationMin: Number(a.durationMinutes ?? a.practiceMinutes ?? 0),
        date: a.createdAt || a.date || null,
      }));

    // Ready to also merge a future ExamResult collection here later
    const examResults = myActivities
      .filter((a) => String(a.type || a.category || "").toLowerCase().includes("exam"))
      .slice(0, 20)
      .map((a) => ({
        _id: String(a._id),
        title: a.title || a.examName || "Mock Exam",
        level: a.level || batch?.level || "—",
        score: Number(a.score ?? 0),
        maxScore: Number(a.maxScore ?? 100),
        status: a.passed === false ? "Needs Review" : "Passed",
        date: a.createdAt || a.date || null,
      }));

    const studentXp = Number(student.xp ?? xpByUser.get(id) ?? 0);

    return NextResponse.json({
      student: {
        _id: id,
        name: student.name || "Unnamed Student",
        email: student.email || "",
        avatar: student.avatar || student.image || student.profileImage || null,
        status: student.status || "active",
        xp: studentXp,
        streak: Number(student.streak ?? 0),
        batchName: batch?.name || "Unassigned",
        batchCode: batch?.code || batch?.inviteCode || "—",
        batchLevel: batch?.level || "—",
        createdAt: student.createdAt,
      },
      ranks: {
        instituteRank,
        instituteTotal: rankedAll.length,
        batchRank,
        batchTotal: rankedBatch.length,
      },
      practiceActivities,
      examResults,
    });
  } catch (error) {
    console.error("Student performance GET error:", error);
    return NextResponse.json({ error: "Failed to load student details" }, { status: 500 });
  }
}