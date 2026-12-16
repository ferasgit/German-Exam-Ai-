import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Batch from "@/models/Batch";
import User from "@/models/User";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { name, email, password, inviteCode, targetLevel } = await req.json();

    if (!name || !email || !password || !inviteCode) {
      return NextResponse.json(
        { error: "All fields are required." },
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

    const batch = await Batch.findOne({
      inviteCode: inviteCode.trim().toUpperCase(),
    });

    if (!batch) {
      return NextResponse.json(
        { error: "Invalid batch invite code." },
        { status: 404 }
      );
    }

    if (batch.isLocked) {
      return NextResponse.json(
        { error: "This batch is currently locked." },
        { status: 403 }
      );
    }

    const currentSeats = await User.countDocuments({
      batchId: batch._id,
      role: "student",
    });

    if (currentSeats >= batch.maxSeats) {
      return NextResponse.json(
        { error: "This batch is full." },
        { status: 403 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const student = new User({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "student",
      instituteId: batch.instituteId,
      batchId: batch._id,
      status: batch.requireApproval ? "pending" : "active",
      targetLevel: targetLevel || "B1",
    });

    await student.save();

    const token = await signSessionToken({
      userId: student._id.toString(),
      email: student.email,
      role: student.role,
      instituteId: batch.instituteId.toString(),
    });

    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: student._id.toString(),
          name: student.name,
          email: student.email,
          role: student.role,
        },
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Student Register Error:", error);
    return NextResponse.json(
      { error: "Failed to create student account." },
      { status: 500 }
    );
  }
}