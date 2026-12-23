import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireStudentSession } from "@/lib/studentAuth";
import UserFlashcard from "@/models/UserFlashcard";
import { Word } from "@/models/Word";

interface WordDoc {
  _id: unknown;
  word: string;
  article?: string | null;
  partOfSpeech?: string;
  english: string;
  level?: string;
  category?: string;
  exampleDe?: string;
  exampleEn?: string;
}

export async function GET() {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const docs = await UserFlashcard.find({ studentId: session.userId })
      .sort({ mastered: 1, updatedAt: -1 })
      .lean();

    const flashcards = docs.map((doc) => ({
      id: String(doc._id),
      source: doc.source,
      sourceRefId: doc.sourceRefId,
      front: doc.front,
      back: doc.back,
      topic: doc.topic || "",
      level: doc.level || "",
      exampleDe: doc.exampleDe || "",
      exampleEn: doc.exampleEn || "",
      mistakeCount: Number(doc.mistakeCount ?? 1),
      mastered: Boolean(doc.mastered),
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
      updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : "",
    }));

    return NextResponse.json(
      { flashcards },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/activity/flashcards error:", error);
    return NextResponse.json(
      { error: "Failed to load flashcards." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      wordId?: unknown;
      sourceRefId?: unknown;
      word?: unknown;
      article?: unknown;
      english?: unknown;
      level?: unknown;
      topic?: unknown;
      category?: unknown;
      partOfSpeech?: unknown;
      exampleDe?: unknown;
      exampleEn?: unknown;
      front?: unknown;
      back?: unknown;
    };

    await connectDB();

    const rawWordId =
      typeof body.wordId === "string" ? body.wordId.trim() : "";

    let dictWord: WordDoc | null = null;
    if (rawWordId && mongoose.Types.ObjectId.isValid(rawWordId)) {
      dictWord = (await Word.findById(rawWordId).lean()) as WordDoc | null;
    }

    const wordText =
      dictWord?.word ||
      (typeof body.word === "string" ? body.word.trim() : "");
    const articleText =
      dictWord?.article ||
      (typeof body.article === "string" ? body.article.trim() : "");
    const englishText =
      dictWord?.english ||
      (typeof body.english === "string" ? body.english.trim() : "");

    const front =
      (typeof body.front === "string" && body.front.trim()) ||
      (articleText ? `${articleText} ${wordText}` : wordText);
    const back =
      (typeof body.back === "string" && body.back.trim()) || englishText;

    if (!front || !back) {
      return NextResponse.json(
        { error: "Word front and English meaning are required." },
        { status: 400 }
      );
    }

    const sourceRefId =
      (dictWord ? String(dictWord._id) : rawWordId) ||
      (typeof body.sourceRefId === "string" && body.sourceRefId.trim()) ||
      front.toLowerCase();

    const topic =
      (typeof body.topic === "string" && body.topic.trim()) ||
      dictWord?.partOfSpeech ||
      (typeof body.partOfSpeech === "string" && body.partOfSpeech.trim()) ||
      dictWord?.category ||
      (typeof body.category === "string" && body.category.trim()) ||
      "Dictionary";

    const level =
      dictWord?.level ||
      (typeof body.level === "string" ? body.level.trim() : undefined);
    const exampleDe =
      dictWord?.exampleDe ||
      (typeof body.exampleDe === "string" ? body.exampleDe.trim() : undefined);
    const exampleEn =
      dictWord?.exampleEn ||
      (typeof body.exampleEn === "string" ? body.exampleEn.trim() : undefined);

    const saved = await UserFlashcard.findOneAndUpdate(
      {
        studentId: session.userId,
        source: "dictionary",
        sourceRefId,
      },
      {
        $set: {
          front,
          back,
          topic,
          level,
          exampleDe,
          exampleEn,
        },
        $setOnInsert: {
          mistakeCount: 1,
          mastered: false,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json(
      {
        flashcard: {
          id: String(saved._id),
          source: saved.source,
          sourceRefId: saved.sourceRefId,
          front: saved.front,
          back: saved.back,
          topic: saved.topic || "",
          level: saved.level || "",
          exampleDe: saved.exampleDe || "",
          exampleEn: saved.exampleEn || "",
          mistakeCount: Number(saved.mistakeCount ?? 1),
          mastered: Boolean(saved.mastered),
          createdAt: saved.createdAt
            ? new Date(saved.createdAt).toISOString()
            : "",
          updatedAt: saved.updatedAt
            ? new Date(saved.updatedAt).toISOString()
            : "",
        },
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("POST /api/activity/flashcards error:", error);
    return NextResponse.json(
      { error: "Failed to save flashcard." },
      { status: 500 }
    );
  }
}
