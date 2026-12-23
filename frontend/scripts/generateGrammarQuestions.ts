/**
 * AI Batch Generator for GrammarQuestion (Weekly Grammar Sprint Pool in MongoDB Atlas)
 *
 * Example commands (run inside frontend/):
 *   1. Dry-run preview of 10 A1 grammar questions (no DB writes):
 *      npm run grammar:gen -- --level=A1 --count=10 --dry-run
 *   2. Generate 40 A2 grammar questions (auto-chunked in batches of 20):
 *      npm run grammar:gen -- --level=A2 --count=40
 *   3. Generate 40 questions for every CEFR level (A1..B2 = 160 total):
 *      npm run grammar:gen -- --level=all --count=40
 */

import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { GoogleGenAI } from "@google/genai";
import GrammarQuestion, {
  type GrammarDifficulty,
  type GrammarLevel,
} from "../src/models/GrammarQuestion";

const ALL_LEVELS: readonly GrammarLevel[] = ["A1", "A2", "B1", "B2"];
const VALID_DIFFICULTIES: readonly GrammarDifficulty[] = [
  "easy",
  "medium",
  "hard",
];
const MAX_BATCH_SIZE = 20;

interface CliOptions {
  levels: GrammarLevel[];
  count: number;
  dryRun: boolean;
}

interface RawGrammarItem {
  sentence?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
  translation?: unknown;
  topic?: unknown;
  difficulty?: unknown;
  explanation?: unknown;
}

interface NormalizedGrammarCandidate {
  sentence: string;
  options: string[];
  correctAnswer: string;
  translation: string;
  topic: string;
  difficulty: GrammarDifficulty;
  level: GrammarLevel;
  explanation: string;
  order: number;
}

const GRAMMAR_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          sentence: {
            type: "string",
            description:
              "Natural German sentence with exactly one `___` blank for the missing grammar token.",
          },
          options: {
            type: "array",
            items: { type: "string" },
            minItems: 4,
            maxItems: 4,
            description: "Exactly 4 distinct candidate answers (1 correct, 3 plausible distractors).",
          },
          correctAnswer: {
            type: "string",
            description: "Exact string matching one of the 4 options.",
          },
          translation: {
            type: "string",
            description: "Natural English translation of the full sentence.",
          },
          topic: {
            type: "string",
            description:
              "German grammar category such as Präpositionen, Artikel, Perfekt, Verben, Kasus, Reflexivverben, or Konjunktionen.",
          },
          difficulty: {
            type: "string",
            enum: ["easy", "medium", "hard"],
          },
          explanation: {
            type: "string",
            description: "Concise German/English rule explaining why correctAnswer fits.",
          },
        },
        required: [
          "sentence",
          "options",
          "correctAnswer",
          "translation",
          "topic",
          "difficulty",
          "explanation",
        ],
      },
    },
  },
  required: ["items"],
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadEnvLocal(): void {
  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), "frontend/.env.local"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function parseCliArgs(argv: string[]): CliOptions {
  const flags = new Map<string, string>();
  let dryRun = false;

  for (const arg of argv) {
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg.startsWith("--")) {
      const eqIdx = arg.indexOf("=");
      if (eqIdx > 2) {
        flags.set(arg.slice(2, eqIdx).toLowerCase(), arg.slice(eqIdx + 1).trim());
      }
    }
  }

  const levelRaw = (flags.get("level") || "A1").toUpperCase();
  let levels: GrammarLevel[];
  if (levelRaw === "ALL") {
    levels = [...ALL_LEVELS];
  } else if (ALL_LEVELS.includes(levelRaw as GrammarLevel)) {
    levels = [levelRaw as GrammarLevel];
  } else {
    throw new Error(`Invalid --level="${levelRaw}". Use A1, A2, B1, B2, or all.`);
  }

  const countRaw = Number(flags.get("count") || "40");
  if (!Number.isInteger(countRaw) || countRaw < 1 || countRaw > 200) {
    throw new Error(
      `Invalid --count="${flags.get("count")}". Use an integer between 1 and 200.`
    );
  }

  return { levels, count: countRaw, dryRun };
}

function normalizeSentenceKey(sentence: string): string {
  return sentence.trim().replace(/\s+/g, " ").toLowerCase();
}

function sanitizeAndNormalizeCandidate(
  raw: RawGrammarItem,
  level: GrammarLevel,
  order: number
): NormalizedGrammarCandidate | null {
  const sentence = typeof raw.sentence === "string" ? raw.sentence.trim() : "";
  const translation =
    typeof raw.translation === "string" ? raw.translation.trim() : "";
  const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
  const explanation =
    typeof raw.explanation === "string" ? raw.explanation.trim() : "";
  const diffRaw =
    typeof raw.difficulty === "string" ? raw.difficulty.trim().toLowerCase() : "";

  if (!sentence || !sentence.includes("___")) {
    return null;
  }
  if (!translation || !topic || !explanation) {
    return null;
  }
  if (!VALID_DIFFICULTIES.includes(diffRaw as GrammarDifficulty)) {
    return null;
  }

  const rawOptions = Array.isArray(raw.options)
    ? raw.options
        .filter((opt): opt is string => typeof opt === "string")
        .map((opt) => opt.trim())
        .filter(Boolean)
    : [];

  const uniqueOptions: string[] = [];
  for (const opt of rawOptions) {
    if (!uniqueOptions.includes(opt)) {
      uniqueOptions.push(opt);
    }
  }
  if (uniqueOptions.length !== 4) {
    return null;
  }

  const correctAnswer =
    typeof raw.correctAnswer === "string" ? raw.correctAnswer.trim() : "";
  if (!correctAnswer || !uniqueOptions.includes(correctAnswer)) {
    return null;
  }

  return {
    sentence,
    options: uniqueOptions,
    correctAnswer,
    translation,
    topic,
    difficulty: diffRaw as GrammarDifficulty,
    level,
    explanation,
    order,
  };
}

function getErrorDetails(err: unknown): { status?: number; message: string } {
  if (err && typeof err === "object") {
    const obj = err as { status?: unknown; code?: unknown; message?: unknown };
    const status =
      typeof obj.status === "number"
        ? obj.status
        : typeof obj.code === "number"
          ? obj.code
          : undefined;
    const message =
      typeof obj.message === "string" ? obj.message : String(err);
    return { status, message };
  }
  return { message: String(err) };
}

function isTransientError(status: number | undefined, msgLower: string): boolean {
  return (
    status === 429 ||
    status === 503 ||
    msgLower.includes("429") ||
    msgLower.includes("503") ||
    msgLower.includes("unavailable") ||
    msgLower.includes("high demand") ||
    msgLower.includes("rate") ||
    msgLower.includes("quota") ||
    msgLower.includes("resource_exhausted")
  );
}

function isFallbackEligibleError(
  status: number | undefined,
  msgLower: string
): boolean {
  return (
    status === 503 ||
    status === 404 ||
    msgLower.includes("503") ||
    msgLower.includes("unavailable") ||
    msgLower.includes("high demand") ||
    msgLower.includes("404") ||
    msgLower.includes("not_found") ||
    msgLower.includes("not found")
  );
}

async function generateWithRetryForModel(
  ai: GoogleGenAI,
  model: string,
  prompt: string
): Promise<RawGrammarItem[]> {
  const maxRetries = 4;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: GRAMMAR_RESPONSE_SCHEMA,
          temperature: 0.75,
        },
      });

      const rawText = response.text || "";
      const parsed = JSON.parse(rawText) as { items?: RawGrammarItem[] };
      return Array.isArray(parsed.items) ? parsed.items : [];
    } catch (err: unknown) {
      const { status, message } = getErrorDetails(err);
      const msgLower = message.toLowerCase();

      if (isTransientError(status, msgLower) && attempt < maxRetries) {
        const waitMs = 5000 * 2 ** attempt;
        console.warn(
          `Transient Gemini error on "${model}" (retry ${attempt + 1}/${maxRetries}, waiting ${waitMs}ms): ${message}`
        );
        await sleep(waitMs);
        continue;
      }
      throw err;
    }
  }
  return [];
}

async function generateWithRetry(
  ai: GoogleGenAI,
  models: string[],
  prompt: string
): Promise<RawGrammarItem[]> {
  for (let idx = 0; idx < models.length; idx += 1) {
    const model = models[idx];
    const hasFallback = idx < models.length - 1;

    try {
      return await generateWithRetryForModel(ai, model, prompt);
    } catch (err: unknown) {
      const { status, message } = getErrorDetails(err);
      const msgLower = message.toLowerCase();

      if (hasFallback && isFallbackEligibleError(status, msgLower)) {
        const nextModel = models[idx + 1];
        console.warn(
          `Primary model "${model}" failed (${message}). Falling back to "${nextModel}" for this batch...`
        );
        continue;
      }
      throw err;
    }
  }
  return [];
}

function buildGrammarPrompt(
  level: GrammarLevel,
  batchCount: number,
  recentSentences: string[]
): string {
  const sampleText =
    recentSentences.length > 0 ? recentSentences.join(" | ") : "(none yet)";

  return [
    `You are a certified German CEFR grammar author creating ${batchCount} brand-new fill-in-the-blank sprint questions strictly calibrated to CEFR ${level}.`,
    `Each item MUST follow these rules:`,
    `- "sentence": natural everyday/workplace/healthcare German sentence containing EXACTLY ONE blank written literally as "___" (three underscores).`,
    `- "options": exactly 4 distinct single words or short inflected forms; only 1 is grammatically correct in context and 3 are plausible CEFR ${level} distractors.`,
    `- "correctAnswer": MUST be an exact copy of one of the 4 strings in "options".`,
    `- "topic": assign an accurate German grammar topic such as "Präpositionen", "Artikel", "Perfekt", "Verben", "Kasus", "Reflexivverben", "Konjunktionen", "Modalverben", or "Adjektivdeklination". Vary topics evenly across the batch.`,
    `- "difficulty": "easy", "medium", or "hard" relative to CEFR ${level}.`,
    `- "translation": natural English translation of the complete sentence.`,
    `- "explanation": clear 1-sentence German/English explanation stating the grammar rule.`,
    `- Do NOT repeat or closely paraphrase any of these existing sentences: ${sampleText}`,
    `- Return JSON { "items": [...] } with ${batchCount} items.`,
  ].join("\n");
}

async function main() {
  loadEnvLocal();
  const options = parseCliArgs(process.argv.slice(2));

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set in environment or frontend/.env.local"
    );
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri && !options.dryRun) {
    throw new Error(
      "MONGODB_URI is not set in environment or frontend/.env.local"
    );
  }

  let dbConnected = false;
  if (mongoUri) {
    await mongoose.connect(mongoUri, { bufferCommands: false });
    dbConnected = true;
  }

  const ai = new GoogleGenAI({ apiKey });
  const primaryModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const modelCandidates = Array.from(
    new Set([primaryModel, "gemini-3.5-flash"])
  );

  let insertedCount = 0;
  let skippedCount = 0;
  let isFirstCall = true;

  try {
    const existingSentences = new Set<string>();
    const recentSentencesList: string[] = [];
    let nextOrder = 1;

    if (dbConnected) {
      const existingDocs = await GrammarQuestion.find()
        .select("sentence order")
        .sort({ order: 1 })
        .lean();

      for (const doc of existingDocs) {
        existingSentences.add(normalizeSentenceKey(doc.sentence));
        recentSentencesList.push(doc.sentence);
        if (doc.order >= nextOrder) {
          nextOrder = doc.order + 1;
        }
      }
    }

    for (const level of options.levels) {
      let remaining = options.count;
      let chunkNumber = 0;

      while (remaining > 0) {
        const batchCount = Math.min(MAX_BATCH_SIZE, remaining);
        chunkNumber += 1;
        remaining -= batchCount;

        if (!isFirstCall) {
          await sleep(2500);
        }
        isFirstCall = false;

        const prompt = buildGrammarPrompt(
          level,
          batchCount,
          recentSentencesList.slice(-35)
        );

        console.log(
          `Generating batch #${chunkNumber} (${batchCount}x CEFR ${level} grammar questions)...`
        );

        const rawItems = await generateWithRetry(ai, modelCandidates, prompt);
        const validToInsert: NormalizedGrammarCandidate[] = [];

        for (const raw of rawItems) {
          const candidate = sanitizeAndNormalizeCandidate(raw, level, nextOrder);
          if (!candidate) {
            skippedCount += 1;
            continue;
          }

          const normKey = normalizeSentenceKey(candidate.sentence);
          if (existingSentences.has(normKey)) {
            skippedCount += 1;
            continue;
          }

          const doc = new GrammarQuestion(candidate);
          const validationErr = doc.validateSync();
          if (validationErr) {
            skippedCount += 1;
            continue;
          }

          existingSentences.add(normKey);
          recentSentencesList.push(candidate.sentence);
          nextOrder += 1;
          validToInsert.push(candidate);
        }

        if (options.dryRun) {
          console.log(
            `[DRY RUN] CEFR ${level} batch #${chunkNumber} (${validToInsert.length} valid):`
          );
          console.log(JSON.stringify(validToInsert, null, 2));
          insertedCount += validToInsert.length;
        } else if (validToInsert.length > 0) {
          try {
            const inserted = await GrammarQuestion.insertMany(validToInsert, {
              ordered: false,
            });
            insertedCount += inserted.length;
            console.log(
              `  -> Inserted ${inserted.length} questions (next order: ${nextOrder}).`
            );
          } catch (insertErr: unknown) {
            const bulkErr = insertErr as {
              insertedDocs?: unknown[];
              writeErrors?: unknown[];
            };
            const okCount = Array.isArray(bulkErr.insertedDocs)
              ? bulkErr.insertedDocs.length
              : 0;
            const failCount = Array.isArray(bulkErr.writeErrors)
              ? bulkErr.writeErrors.length
              : validToInsert.length - okCount;
            insertedCount += okCount;
            skippedCount += failCount;
            console.warn(
              `  -> Partial insert: ${okCount} inserted, ${failCount} skipped.`
            );
          }
        }
      }
    }

    const totalInDb = dbConnected ? await GrammarQuestion.countDocuments() : 0;

    console.log(
      `\n${
        options.dryRun ? "[DRY RUN] Would insert" : "Inserted"
      } ${insertedCount} new grammar questions | Skipped ${skippedCount} duplicates/invalid | Total in DB: ${totalInDb}`
    );
  } finally {
    if (dbConnected) {
      await mongoose.disconnect();
    }
  }
}

main().catch((err) => {
  console.error("Grammar batch generator error:", err);
  process.exit(1);
});
