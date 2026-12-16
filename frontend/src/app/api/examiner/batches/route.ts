import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { connectDB } from "@/lib/mongodb";
import Batch from "@/models/Batch";
import Institute from "@/models/Institute";
import User from "@/models/User";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

async function requireExaminer() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session || session.role !== "examiner" || !session.instituteId) {
    return null;
  }

  return session;
}

function generateInviteCode(batchName: string) {
  const cleanPrefix = batchName
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase() || "DE";
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${cleanPrefix}-${randomPart}`;
}

// GET /api/examiner/batches — Load teacher's batches & stats
export async function GET() {
  try {
    const examiner = await requireExaminer();
    if (!examiner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const [teacher, institute, batches] = await Promise.all([
      User.findById(examiner.userId).select("name email").lean(),
      Institute.findById(examiner.instituteId).select("name code").lean(),
      Batch.find({ examinerId: examiner.userId }).sort({ createdAt: -1 }).lean(),
    ]);

    const batchRows = await Promise.all(
      batches.map(async (b) => {
        const studentCount = await User.countDocuments({
          batchId: b._id,
          role: "student",
        });

        return {
          id: b._id.toString(),
          name: b.name,
          inviteCode: b.inviteCode,
          maxSeats: b.maxSeats,
          studentCount,
          isLocked: b.isLocked,
        };
      })
    );

    const totalStudents = batchRows.reduce((sum, b) => sum + b.studentCount, 0);

    return NextResponse.json({
      teacher: {
        name: teacher?.name || "Teacher",
        email: teacher?.email || examiner.email,
      },
      institute: {
        name: institute?.name || "Institute",
        code: institute?.code || "",
      },
      stats: {
        batchesCount: batchRows.length,
        totalStudents,
      },
      batches: batchRows,
    });
  } catch (error) {
    console.error("GET Examiner Batches Error:", error);
    return NextResponse.json(
      { error: "Failed to load batches." },
      { status: 500 }
    );
  }
}

// POST /api/examiner/batches — Create a new batch with unique invite code
export async function POST(req: Request) {
  try {
    const examiner = await requireExaminer();
    if (!examiner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, maxSeats } = await req.json();

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Batch name is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const inviteCode = generateInviteCode(name.trim());

    const batch = new Batch({
      name: name.trim(),
      instituteId: examiner.instituteId,
      examinerId: examiner.userId,
      inviteCode,
      maxSeats: Number(maxSeats) || 40,
      isLocked: false,
      requireApproval: false,
    });

    await batch.save();

    return NextResponse.json(
      {
        batch: {
          id: batch._id.toString(),
          name: batch.name,
          inviteCode: batch.inviteCode,
          maxSeats: batch.maxSeats,
          studentCount: 0,
          isLocked: batch.isLocked,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Examiner Batch Error:", error);
    return NextResponse.json(
      { error: "Failed to create batch." },
      { status: 500 }
    );
  }
}

// PATCH /api/examiner/batches — Lock or unlock a batch invite link
export async function PATCH(req: Request) {
  try {
    const examiner = await requireExaminer();
    if (!examiner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { batchId, isLocked } = await req.json();

    if (!batchId || typeof isLocked !== "boolean") {
      return NextResponse.json(
        { error: "batchId and isLocked are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const updated = await Batch.findOneAndUpdate(
      { _id: batchId, examinerId: examiner.userId },
      { isLocked },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      id: updated._id.toString(),
      isLocked: updated.isLocked,
    });
  } catch (error) {
    console.error("PATCH Examiner Batch Error:", error);
    return NextResponse.json(
      { error: "Failed to update batch status." },
      { status: 500 }
    );
  }
}