import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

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

    const admin = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "admin",
    });

    if (!admin) {
      return NextResponse.json(
        { error: "Invalid developer credentials." },
        { status: 401 }
      );
    }

    if (admin.status !== "active") {
      return NextResponse.json(
        { error: "This developer account is suspended." },
        { status: 403 }
      );
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid developer credentials." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: admin._id.toString(),
      email: admin.email,
      role: admin.role,
      instituteId: null,
    });

    const response = NextResponse.json({
      success: true,
      user: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    });

    return setSessionCookie(response, token);
  } catch (error) {
    console.error("fayAdmin Login Error:", error);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}