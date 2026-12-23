import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import UserFlashcard from "@/models/UserFlashcard";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid flashcard id." }, { status: 400 });
    }

    await connectDB();

    const existing = await UserFlashcard.findOne({
      _id: id,
      studentId: session.userId,
    });

    if (!existing) {
      return NextResponse.json({ error: "Flashcard not found." }, { status: 404 });
    }

    let body: { mastered?: unknown } = {};
    try {
      body = (await req.json()) as { mastered?: unknown };
    } catch {
      body = {};
    }

    const nextMastered =
      typeof body.mastered === "boolean" ? body.mastered : !existing.mastered;

    existing.mastered = nextMastered;
    await existing.save();

    return NextResponse.json(
      {
        flashcard: {
          id: String(existing._id),
          mastered: existing.mastered,
          updatedAt: existing.updatedAt.toISOString(),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("PATCH /api/activity/flashcards/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update flashcard." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await connectDB();

    let deleted = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      deleted = await UserFlashcard.findOneAndDelete({
        _id: id,
        studentId: session.userId,
      }).lean();
    }

    // Fallback when dictionary passes dictionary word._id as sourceRefId
    if (!deleted) {
      deleted = await UserFlashcard.findOneAndDelete({
        studentId: session.userId,
        source: "dictionary",
        sourceRefId: id,
      }).lean();
    }

    if (!deleted) {
      return NextResponse.json({ error: "Flashcard not found." }, { status: 404 });
    }

    return NextResponse.json(
      { ok: true, id: String(deleted._id) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("DELETE /api/activity/flashcards/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete flashcard." },
      { status: 500 }
    );
  }
}
