import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Institute from "@/models/Institute";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const examiner = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "examiner",
    });

    if (!examiner) {
      return NextResponse.json(
        { error: "Invalid teacher credentials." },
        { status: 401 }
      );
    }

    if (examiner.status !== "active") {
      return NextResponse.json(
        { error: "This teacher account is currently suspended." },
        { status: 403 }
      );
    }

    // Verify the teacher's institute is still active
    if (examiner.instituteId) {
      const institute = await Institute.findById(examiner.instituteId).lean();
      if (!institute || !institute.isActive) {
        return NextResponse.json(
          { error: "Your institute account is currently inactive." },
          { status: 403 }
        );
      }
    }

    const isMatch = await bcrypt.compare(password, examiner.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid teacher credentials." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: examiner._id.toString(),
      email: examiner.email,
      role: examiner.role,
      instituteId: examiner.instituteId ? examiner.instituteId.toString() : null,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: examiner._id,
        name: examiner.name,
        email: examiner.email,
        role: examiner.role,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Examiner Login Error:", error);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}