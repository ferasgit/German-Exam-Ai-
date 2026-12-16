import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Institute from "@/models/Institute";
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

async function getDirectorContext() {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    const payload = verifyJwtPayload(cookie.value, secret);
    if (!payload) continue;

    let instituteId = payload.instituteId ? String(payload.instituteId) : "";
    const userId = payload.userId || payload.id || payload._id || payload.sub;

    if (!instituteId && userId) {
      const user = (await User.findById(userId).select("instituteId role").lean()) as any;
      if (user?.instituteId) instituteId = String(user.instituteId);
    }

    if (instituteId) return { instituteId, userId: userId ? String(userId) : "" };
  }

  return null;
}

export async function GET() {
  try {
    await connectDB();
    const ctx = await getDirectorContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [institute, users, batches] = await Promise.all([
      Institute.findById(ctx.instituteId).lean() as Promise<any>,
      User.find({ instituteId: ctx.instituteId })
        .select("-passwordHash -password")
        .sort({ createdAt: -1 })
        .lean() as Promise<any[]>,
      Batch.find({ instituteId: ctx.instituteId })
        .sort({ createdAt: -1 })
        .lean() as Promise<any[]>,
    ]);

    if (!institute) {
      return NextResponse.json({ error: "Institute not found" }, { status: 404 });
    }

    const studentIds = users
      .filter((u) => u.role === "student")
      .map((u) => u._id);

    const activities = (await UserActivity.find({
      $or: [{ userId: { $in: studentIds } }, { studentId: { $in: studentIds } }],
    }).lean()) as any[];

    const xpByUser = new Map<string, number>();
    for (const act of activities) {
      const uid = String(act.userId || act.studentId || "");
      const xp = Number(act.xp ?? act.totalXp ?? act.points ?? 0);
      if (uid) xpByUser.set(uid, (xpByUser.get(uid) || 0) + xp);
    }

    const teacherUsers = users.filter(
      (u) => u.role === "examiner" || u.role === "teacher"
    );
    const teacherById = new Map<string, any>();
    for (const t of teacherUsers) {
      teacherById.set(String(t._id), t);
    }

    const batchById = new Map<string, any>();
    for (const b of batches) {
      batchById.set(String(b._id), {
        _id: String(b._id),
        name: b.name || "Unnamed Batch",
        level: b.level || "—",
        code: b.code || b.inviteCode || "—",
        teacherId: String(b.examinerId || b.teacherId || b.createdBy || ""),
      });
    }

    const formattedStudents = users
      .filter((u) => u.role === "student")
      .map((u) => {
        const uid = String(u._id);
        const batch = u.batchId ? batchById.get(String(u.batchId)) : null;
        const resolvedTeacherId =
          batch?.teacherId || String(u.examinerId || u.teacherId || "");
        const teacher = resolvedTeacherId ? teacherById.get(resolvedTeacherId) : null;
        const xp = Number(u.xp ?? xpByUser.get(uid) ?? 0);

        return {
          _id: uid,
          name: u.name || "Unnamed Student",
          email: u.email,
          status: u.status || "active",
          xp,
          batchId: batch?._id || null,
          batchName: batch?.name || "Unassigned",
          batchLevel: batch?.level || "—",
          teacherId: teacher ? String(teacher._id) : null,
          teacherName: teacher?.name || "Unassigned",
          teacherEmail: teacher?.email || "—",
          createdAt: u.createdAt,
        };
      });

    const formattedTeachers = teacherUsers.map((t) => {
      const tid = String(t._id);
      const teacherBatches = Array.from(batchById.values()).filter(
        (b) => b.teacherId === tid
      );
      const teacherBatchIds = new Set(teacherBatches.map((b) => b._id));

      const teacherStudents = formattedStudents.filter(
        (s) => s.teacherId === tid || (s.batchId && teacherBatchIds.has(s.batchId))
      );

      const teacherXp = teacherStudents.reduce((sum, s) => sum + s.xp, 0);

      const batchesWithStats = teacherBatches.map((b) => {
        const bStudents = teacherStudents.filter((s) => s.batchId === b._id);
        return {
          _id: b._id,
          name: b.name,
          level: b.level,
          studentCount: bStudents.length,
          batchXp: bStudents.reduce((sum, s) => sum + s.xp, 0),
        };
      });

      return {
        _id: tid,
        name: t.name || "Unnamed Teacher",
        email: t.email,
        status: t.status || "active",
        batchCount: teacherBatches.length,
        studentCount: teacherStudents.length,
        teacherXp,
        batches: batchesWithStats,
        students: teacherStudents.map((s) => ({
          _id: s._id,
          name: s.name,
          email: s.email,
          batchName: s.batchName,
          xp: s.xp,
        })),
      };
    });

    const totalXp = formattedStudents.reduce((sum, s) => sum + s.xp, 0);

    return NextResponse.json({
      institute: {
        _id: String(institute._id),
        name: institute.name || "Institute",
        code: institute.code || institute.instituteCode || "—",
        packageName: institute.package || institute.plan || "Starter",
        tokenBalance: Number(institute.tokenBalance ?? institute.tokens ?? 0),
        status: institute.status || "active",
      },
      stats: {
        tokens: Number(institute.tokenBalance ?? institute.tokens ?? 0),
        teachers: formattedTeachers.length,
        batches: batches.length,
        students: formattedStudents.length,
        totalXp,
      },
      teachers: formattedTeachers,
      students: formattedStudents,
    });
  } catch (error) {
    console.error("Institute dashboard GET error:", error);
    return NextResponse.json({ error: "Failed to load institute data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const ctx = await getDirectorContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, email, password } = await req.json();
    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json({ error: "All fields are required." }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "examiner",
      instituteId: ctx.instituteId,
      status: "active",
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Add teacher POST error:", error);
    return NextResponse.json({ error: "Failed to create teacher" }, { status: 500 });
  }
}