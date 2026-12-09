import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { connectDB } from "@/lib/mongodb";
import { Word } from "@/models/Word";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const dictionaryJsonSchema = {
  type: "object",
  properties: {
    word: { type: "string", description: "Correctly capitalized German word (nouns capitalized)." },
    article: { type: ["string", "null"], enum: ["der", "die", "das", null], description: "Article if noun, else null." },
    plural: { type: ["string", "null"], description: "Plural form if noun, else null." },
    partOfSpeech: { type: "string", description: "noun, verb, adjective, adverb, etc." },
    english: { type: "string", description: "Clear English translation." },
    level: { type: "string", enum: ["A1", "A2", "B1", "B2", "C1"] },
    category: { type: "string", description: "One of: Daily Life, Work, Nursing, Exam, General." },
    exampleDe: { type: "string", description: "Natural German example sentence." },
    exampleEn: { type: "string", description: "English translation of the example sentence." },
  },
  required: ["word", "partOfSpeech", "english", "level", "category", "exampleDe", "exampleEn"],
};

export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams.get("q")?.trim();
    const level = req.nextUrl.searchParams.get("level");

    await connectDB();

    // 1. If no search query, return recent/filtered words from MongoDB
    if (!query) {
      const filter = level && level !== "All" ? { level } : {};
      const words = await Word.find(filter).sort({ createdAt: -1 }).limit(30).lean();
      return NextResponse.json({ words, source: "db" });
    }

    // 2. Search MongoDB first (case-insensitive match on German or English)
    const regex = new RegExp(`^${query}`, "i");
    const existingWords = await Word.find({
      $or: [{ word: regex }, { english: regex }],
      ...(level && level !== "All" ? { level } : {}),
    })
      .limit(15)
      .lean();

    if (existingWords.length > 0) {
      return NextResponse.json({ words: existingWords, source: "db" });
    }

    // 3. Cache Miss -> Ask Gemini 3.1 Flash-Lite for structured JSON
    const interaction = await ai.interactions.create({
      model: "gemini-3.1-flash-lite",
      input: `Provide a German-English dictionary entry for the query: "${query}". If the query is in English, return the best matching German word.`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: dictionaryJsonSchema,
      },
    });

    const parsed = JSON.parse(interaction.output_text || "{}");

    if (!parsed.word) {
      return NextResponse.json({ words: [], error: "Word not found" }, { status: 404 });
    }

    // 4. Save to MongoDB (upsert avoids duplicate key errors if two users search at once)
    const savedWord = await Word.findOneAndUpdate(
      { word: parsed.word },
      { $setOnInsert: { ...parsed, source: "ai-generated" } },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({ words: [savedWord], source: "ai-cached" });
  } catch (error: any) {
    console.error("Dictionary API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dictionary entry" },
      { status: 500 }
    );
  }
}