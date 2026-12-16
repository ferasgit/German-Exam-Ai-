import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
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

async function getExaminerContext() {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    const payload = verifyJwtPayload(cookie.value, secret);
    if (!payload) continue;

    const userId = payload.userId || payload.id || payload._id || payload.sub;
    if (!userId) continue;

    const user = (await User.findById(userId)
      .select("name email role instituteId")
      .lean()) as any;
    if (!user || !user.instituteId) continue;

    if (user.role === "examiner" || user.role === "teacher") {
      return {
        userId: String(user._id),
        instituteId: String(user.instituteId),
        name: user.name || "Teacher",
        email: user.email || "",
      };
    }
  }

  return null;
}

export async function GET() {
  try {
    await connectDB();
    const ctx = await getExaminerContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [institute, allBatches, allStudents] = await Promise.all([
      Institute.findById(ctx.instituteId).lean() as Promise<any>,
      Batch.find({ instituteId: ctx.instituteId }).sort({ createdAt: -1 }).lean() as Promise<any[]>,
      User.find({ instituteId: ctx.instituteId, role: "student" })
        .select("-passwordHash -password")
        .sort({ createdAt: -1 })
        .lean() as Promise<any[]>,
    ]);

    const studentIds = allStudents.map((s) => s._id);
    const activities = (await UserActivity.find({
      $or: [{ userId: { $in: studentIds } }, { studentId: { $in: studentIds } }],
    })
      .sort({ createdAt: -1 })
      .lean()) as any[];

    const xpByUser = new Map<string, number>();
    const lastActiveByUser = new Map<string, string>();
    const sessionsByUser = new Map<string, number>();

    for (const act of activities) {
      const uid = String(act.userId || act.studentId || "");
      if (!uid) continue;
      const xp = Number(act.xp ?? act.totalXp ?? act.points ?? 0);
      xpByUser.set(uid, (xpByUser.get(uid) || 0) + xp);
      sessionsByUser.set(uid, (sessionsByUser.get(uid) || 0) + 1);
      if (!lastActiveByUser.has(uid) && (act.createdAt || act.updatedAt)) {
        lastActiveByUser.set(uid, new Date(act.createdAt || act.updatedAt).toISOString());
      }
    }

    const batchMap = new Map<string, any>();
    for (const b of allBatches) {
      const code = b.code || b.inviteCode || "—";
      const inferredLevel = code.match(/^(A1|A2|B1|B2|C1)-/i)?.[1]?.toUpperCase();
      batchMap.set(String(b._id), {
        _id: String(b._id),
        name: b.name || "Untitled Batch",
        code,
        level: b.level || inferredLevel || "A1",
        maxCapacity: Number(b.maxCapacity ?? 30),
        ownerId: String(b.examinerId || b.teacherId || b.createdBy || ""),
        createdAt: b.createdAt,
      });
    }

    const myBatchList = Array.from(batchMap.values()).filter(
      (b) => b.ownerId === ctx.userId
    );
    const myBatchIds = new Set(myBatchList.map((b) => b._id));

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    // Build Institute-wide ranked student list
    const instituteRanked = allStudents
      .map((s) => {
        const sid = String(s._id);
        const bid = s.batchId ? String(s.batchId) : null;
        const batch = bid ? batchMap.get(bid) : null;
        const xp = Number(s.xp ?? xpByUser.get(sid) ?? 0);
        const lastActive =
          lastActiveByUser.get(sid) ||
          (s.lastActiveAt ? new Date(s.lastActiveAt).toISOString() : null);
        const isRecentlyActive =
          xp > 0 && (!lastActive || new Date(lastActive).getTime() >= sevenDaysAgo);

        return {
          _id: sid,
          name: s.name || "Unnamed Student",
          email: s.email || "",
          avatar: s.avatar || s.image || s.profileImage || null,
          xp,
          streak: Number(s.streak ?? 0),
          sessions: sessionsByUser.get(sid) || 0,
          lastActive,
          engagement: isRecentlyActive ? "active" : "inactive",
          batchId: bid,
          batchName: batch?.name || "Unassigned",
          batchCode: batch?.code || "—",
          batchLevel: batch?.level || "—",
          isMyStudent: Boolean(
            (bid && myBatchIds.has(bid)) ||
              String(s.examinerId || s.teacherId || "") === ctx.userId
          ),
        };
      })
      .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
      .map((s, idx) => ({ ...s, instituteRank: idx + 1 }));

    const myStudents = instituteRanked.filter((s) => s.isMyStudent);

    // Compute per-batch stats
    const formattedBatches = myBatchList.map((b) => {
      const bStudents = myStudents
        .filter((s) => s.batchId === b._id)
        .sort((a, b2) => b2.xp - a.xp);
      const batchXp = bStudents.reduce((sum, s) => sum + s.xp, 0);
      return {
        _id: b._id,
        name: b.name,
        code: b.code,
        level: b.level,
        maxCapacity: b.maxCapacity,
        studentCount: bStudents.length,
        batchXp,
        avgXp: bStudents.length ? Math.round(batchXp / bStudents.length) : 0,
        createdAt: b.createdAt,
      };
    });

    const myTotalXp = myStudents.reduce((sum, s) => sum + s.xp, 0);
    const activeStudents = myStudents.filter((s) => s.engagement === "active").length;

    return NextResponse.json({
      teacher: {
        name: ctx.name,
        email: ctx.email,
        instituteName: institute?.name || "Institute",
        instituteCode: institute?.code || institute?.instituteCode || "—",
      },
      stats: {
        batches: formattedBatches.length,
        students: myStudents.length,
        totalXp: myTotalXp,
        avgXp: myStudents.length ? Math.round(myTotalXp / myStudents.length) : 0,
        activeStudents,
        instituteStudents: instituteRanked.length,
      },
      batches: formattedBatches,
      students: myStudents,
      instituteLeaderboard: instituteRanked,
    });
  } catch (error) {
    console.error("Examiner dashboard GET error:", error);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const ctx = await getExaminerContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, level = "A1", maxCapacity = 30 } = await req.json();
    if (!name?.trim()) {
      return NextResponse.json({ error: "Batch name is required." }, { status: 400 });
    }

    const parsedCapacity = Number(maxCapacity);
    if (!Number.isFinite(parsedCapacity) || parsedCapacity < 1) {
      return NextResponse.json(
        { error: "Max capacity must be at least 1." },
        { status: 400 }
      );
    }

    const cleanLevel = String(level).toUpperCase();

    // Auto-generate a unique batch code (e.g. B2-4F9A)
    let cleanCode = "";
    for (let i = 0; i < 5; i++) {
      const candidate = `${cleanLevel}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const exists = await Batch.findOne({
        $or: [{ code: candidate }, { inviteCode: candidate }],
      });
      if (!exists) {
        cleanCode = candidate;
        break;
      }
    }

    if (!cleanCode) {
      return NextResponse.json({ error: "Could not generate batch code." }, { status: 500 });
    }

    await Batch.create({
      name: name.trim(),
      level: cleanLevel,
      maxCapacity: Math.floor(parsedCapacity),
      code: cleanCode,
      inviteCode: cleanCode,
      instituteId: ctx.instituteId,
      examinerId: ctx.userId,
      teacherId: ctx.userId,
      createdBy: ctx.userId,
    } as any);

    return NextResponse.json({ ok: true, code: cleanCode }, { status: 201 });
  } catch (error) {
    console.error("Create batch POST error:", error);
    return NextResponse.json({ error: "Failed to create batch" }, { status: 500 });
  }
}