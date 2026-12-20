import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Institute from "@/models/Institute";
import User from "@/models/User";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { code, instituteCode, email, password } = await req.json();
    const resolvedCode = instituteCode || code;

    if (!resolvedCode || !email || !password) {
      return NextResponse.json(
        { error: "Institute code, email, and password are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const institute = await Institute.findOne({
      code: resolvedCode.trim().toUpperCase(),
    });

    if (!institute) {
      return NextResponse.json(
        { error: "Invalid institute code." },
        { status: 401 }
      );
    }

    if (!institute.isActive) {
      return NextResponse.json(
        { error: "This institute account is currently suspended." },
        { status: 403 }
      );
    }

    const director = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "director",
      instituteId: institute._id,
    });

    if (!director) {
      return NextResponse.json(
        { error: "Invalid director credentials for this institute." },
        { status: 401 }
      );
    }

    if (director.status !== "active") {
      return NextResponse.json(
        { error: "This director account is suspended." },
        { status: 403 }
      );
    }

    const isMatch = await bcrypt.compare(password, director.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid director credentials." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: director._id.toString(),
      email: director.email,
      role: director.role,
      instituteId: institute._id.toString(),
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: director._id,
        name: director.name,
        email: director.email,
        role: director.role,
        instituteName: institute.name,
      },
    });

    return setSessionCookie(response, token);
  } catch (error) {
    console.error("Institute Login Error:", error);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}