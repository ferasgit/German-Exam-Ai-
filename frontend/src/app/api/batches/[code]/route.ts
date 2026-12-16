import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Batch from "@/models/Batch";
import Institute from "@/models/Institute";
import User from "@/models/User";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const normalizedCode = code.trim().toUpperCase();

    await connectDB();

    const batch = await Batch.findOne({ inviteCode: normalizedCode }).lean();
    if (!batch) {
      return NextResponse.json(
        { error: "Invalid batch invite link." },
        { status: 404 }
      );
    }

    const [institute, studentCount] = await Promise.all([
      Institute.findById(batch.instituteId).select("name code isActive").lean(),
      User.countDocuments({ batchId: batch._id, role: "student" }),
    ]);

    if (!institute || !institute.isActive) {
      return NextResponse.json(
        { error: "This institute is currently inactive." },
        { status: 403 }
      );
    }

    if (batch.isLocked) {
      return NextResponse.json(
        { error: "This batch is locked. Please contact your teacher." },
        { status: 403 }
      );
    }

    if (studentCount >= batch.maxSeats) {
      return NextResponse.json(
        { error: "This batch has reached its maximum seat limit." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      batch: {
        name: batch.name,
        inviteCode: batch.inviteCode,
        instituteName: institute.name,
        seatsLeft: batch.maxSeats - studentCount,
      },
    });
  } catch (error) {
    console.error("GET Batch Lookup Error:", error);
    return NextResponse.json(
      { error: "Failed to verify invite link." },
      { status: 500 }
    );
  }
}