import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Institute from "@/models/Institute";
import User from "@/models/User";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session || session.role !== "admin") return null;

  return session;
}

// GET /api/admin/institutes — List all onboarded institutes
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const institutes = await Institute.find().sort({ createdAt: -1 }).lean();

    const rows = await Promise.all(
      institutes.map(async (inst) => {
        const director = await User.findOne({
          instituteId: inst._id,
          role: "director",
        })
          .select("email")
          .lean();

        const studentsCount = await User.countDocuments({
          instituteId: inst._id,
          role: "student",
        });

        return {
          id: inst._id.toString(),
          name: inst.name,
          code: inst.code,
          directorEmail: director?.email || "—",
          studentsCount,
          tokenBalance: inst.tokenBalance,
          status: inst.isActive ? "active" : "suspended",
        };
      })
    );

    return NextResponse.json({ institutes: rows });
  } catch (error) {
    console.error("GET Institutes Error:", error);
    return NextResponse.json(
      { error: "Failed to load institutes." },
      { status: 500 }
    );
  }
}

// POST /api/admin/institutes — Create Institute + Director account
export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      name,
      code,
      directorName,
      directorEmail,
      directorPassword,
      tokenBalance,
    } = await req.json();

    if (!name || !code || !directorName || !directorEmail || !directorPassword) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const normalizedCode = code.trim().toUpperCase();
    const normalizedEmail = directorEmail.trim().toLowerCase();

    const existingInst = await Institute.findOne({ code: normalizedCode });
    if (existingInst) {
      return NextResponse.json(
        { error: `Institute code "${normalizedCode}" is already taken.` },
        { status: 409 }
      );
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: `Email "${normalizedEmail}" is already registered.` },
        { status: 409 }
      );
    }

    // 1. Create Institute
    const institute = await Institute.create({
      name: name.trim(),
      code: normalizedCode,
      tokenBalance: Number(tokenBalance) || 500,
      isActive: true,
    });

    // 2. Create Director linked to this Institute
    const passwordHash = await bcrypt.hash(directorPassword, 12);
    await User.create({
      name: directorName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "director",
      instituteId: institute._id,
      status: "active",
    });

    return NextResponse.json(
      {
        institute: {
          id: institute._id.toString(),
          name: institute.name,
          code: institute.code,
          directorEmail: normalizedEmail,
          studentsCount: 0,
          tokenBalance: institute.tokenBalance,
          status: "active",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Institute Error:", error);
    return NextResponse.json(
      { error: "Failed to onboard institute." },
      { status: 500 }
    );
  }
}