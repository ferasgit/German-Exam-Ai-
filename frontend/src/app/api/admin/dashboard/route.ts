import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Institute from "@/models/Institute";
import User from "@/models/User";
import Batch from "@/models/Batch";
import { Word } from "@/models/Word";
import UserActivity from "@/models/UserActivity";

export async function GET() {
  try {
    const start = Date.now();
    await connectDB();
    const dbLatencyMs = Date.now() - start;

    const [institutes, users, batches, activities, wordCount] = await Promise.all([
      Institute.find().sort({ createdAt: -1 }).lean(),
      User.find().select("-passwordHash -password").sort({ createdAt: -1 }).lean(),
      Batch.find().lean(),
      UserActivity.find().lean(),
      Word.countDocuments().catch(() => 0),
    ]);

    const xpByUser = new Map<string, number>();
    for (const act of activities as any[]) {
      const uid = String(act.userId || act.studentId || "");
      const xp = Number(act.xp ?? act.totalXp ?? act.points ?? 0);
      if (uid) xpByUser.set(uid, (xpByUser.get(uid) || 0) + xp);
    }

    const formattedInstitutes = (institutes as any[]).map((inst) => {
      const id = String(inst._id);
      const instUsers = (users as any[]).filter(
        (u) => String(u.instituteId || "") === id
      );

      const students = instUsers
        .filter((u) => u.role === "student")
        .map((u) => ({
          _id: String(u._id),
          name: u.name || "Unnamed",
          email: u.email,
          xp: Number(u.xp ?? xpByUser.get(String(u._id)) ?? 0),
          status: u.status || "active",
        }));

      const teachers = instUsers
        .filter((u) => u.role === "examiner" || u.role === "teacher")
        .map((u) => ({
          _id: String(u._id),
          name: u.name || "Unnamed",
          email: u.email,
          status: u.status || "active",
        }));

      const director = instUsers.find((u) => u.role === "institute" || u.role === "director");
      const instBatches = (batches as any[]).filter(
        (b) => String(b.instituteId || "") === id
      );

      const totalXp = students.reduce((sum, s) => sum + s.xp, 0);

      return {
        _id: id,
        name: inst.name || "Untitled Institute",
        code: inst.code || inst.instituteCode || "—",
        directorEmail: inst.directorEmail || director?.email || "—",
        packageName: inst.package || inst.plan || "Starter",
        availableTokens: Number(inst.tokens ?? inst.tokenBalance ?? 0),
        usedTokens: Number(inst.usedTokens ?? 0),
        status: inst.status || "active",
        studentCount: students.length,
        teacherCount: teachers.length,
        batchCount: instBatches.length,
        totalXp,
        students,
        teachers,
        createdAt: inst.createdAt,
      };
    });

    const admins = (users as any[])
      .filter((u) => u.role === "admin" || u.role === "superadmin")
      .map((a) => ({
        _id: String(a._id),
        name: a.name || "Admin",
        email: a.email,
        role: a.role,
        createdAt: a.createdAt,
      }));

    const totalStudents = (users as any[]).filter((u) => u.role === "student").length;
    const totalTeachers = (users as any[]).filter(
      (u) => u.role === "examiner" || u.role === "teacher"
    ).length;
    const totalTokens = formattedInstitutes.reduce((s, i) => s + i.availableTokens, 0);
    const platformXp = formattedInstitutes.reduce((s, i) => s + i.totalXp, 0);

    return NextResponse.json({
      stats: {
        institutes: formattedInstitutes.length,
        students: totalStudents,
        teachers: totalTeachers,
        tokens: totalTokens,
        platformXp,
        wordCount,
        dbLatencyMs,
      },
      institutes: formattedInstitutes,
      admins,
    });
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json({ error: "Failed to load console data" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await connectDB();
    const { instituteId, addTokens, status, packageName } = await req.json();

    if (!instituteId || !mongoose.Types.ObjectId.isValid(instituteId)) {
      return NextResponse.json({ error: "Invalid instituteId" }, { status: 400 });
    }

    const update: any = {};
    if (status) update.$set = { ...update.$set, status };
    if (packageName) update.$set = { ...update.$set, package: packageName };
    if (typeof addTokens === "number" && addTokens !== 0) {
      update.$inc = { tokenBalance: addTokens };
    }

    await Institute.findByIdAndUpdate(instituteId, update);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Dashboard PATCH error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}