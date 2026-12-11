import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET() {
  try {
    await connectDB();

    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) {
      return NextResponse.json(
        { error: "Super Admin already exists. Seeding is locked." },
        { status: 403 }
      );
    }

    // Change these to your preferred developer login before visiting the URL
    const passwordHash = await bcrypt.hash("FayAdmin@2026", 12);

    const admin = await User.create({
      name: "Fay Developer",
      email: "faydev.hq@gmail.com",
      passwordHash,
      role: "admin",
      status: "active",
    });

    return NextResponse.json({
      success: true,
      message: "Developer Super Admin created! Delete this seed route after use.",
      email: admin.email,
    });
  } catch (error) {
    console.error("Seed Error:", error);
    return NextResponse.json({ error: "Failed to seed admin" }, { status: 500 });
  }
}