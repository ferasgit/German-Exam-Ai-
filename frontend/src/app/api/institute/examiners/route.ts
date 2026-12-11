import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Institute from "@/models/Institute";
import Batch from "@/models/Batch";
import User from "@/models/User";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

async function requireDirector() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session || session.role !== "director" || !session.instituteId) {
    return null;
  }

  return session;
}

// GET /api/institute/examiners — Load institute stats & teachers list
export async function GET() {
  try {
    const director = await requireDirector();
    if (!director) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const [institute, examiners, studentsCount, batchesCount] =
      await Promise.all([
        Institute.findById(director.instituteId).lean(),
        User.find({ instituteId: director.instituteId, role: "examiner" })
          .select("name email status createdAt")
          .sort({ createdAt: -1 })
          .lean(),
        User.countDocuments({
          instituteId: director.instituteId,
          role: "student",
        }),
        Batch.countDocuments({ instituteId: director.instituteId }),
      ]);

    if (!institute) {
      return NextResponse.json(
        { error: "Institute not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      institute: {
        id: institute._id.toString(),
        name: institute.name,
        code: institute.code,
        tokenBalance: institute.tokenBalance,
        plan: institute.plan,
      },
      stats: {
        teachersCount: examiners.length,
        studentsCount,
        batchesCount,
      },
      examiners: examiners.map((ex) => ({
        id: ex._id.toString(),
        name: ex.name,
        email: ex.email,
        status: ex.status,
      })),
    });
  } catch (error) {
    console.error("GET Examiners Error:", error);
    return NextResponse.json(
      { error: "Failed to load institute data." },
      { status: 500 }
    );
  }
}

// POST /api/institute/examiners — Director adds a new Teacher/Examiner
export async function POST(req: Request) {
  try {
    const director = await requireDirector();
    if (!director) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, email, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await connectDB();

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: "This email is already registered." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const examiner = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "examiner",
      instituteId: director.instituteId,
      status: "active",
    });

    return NextResponse.json(
      {
        examiner: {
          id: examiner._id.toString(),
          name: examiner.name,
          email: examiner.email,
          status: examiner.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Examiner Error:", error);
    return NextResponse.json(
      { error: "Failed to create teacher account." },
      { status: 500 }
    );
  }
}