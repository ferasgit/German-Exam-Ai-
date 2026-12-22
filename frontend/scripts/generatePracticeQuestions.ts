/**
 * Hybrid AI Batch Question Generator for PracticeQuestion (MongoDB Atlas)
 *
 * Example commands (run inside frontend/):
 *   1. Dry-run preview for 1 Teil (no DB writes):
 *      npm run practice:gen -- --board=goethe --level=A1 --skill=lesen --teil=1 --count=3 --dry-run
 *   2. Generate 10 new questions per Teil for Goethe A1 across all 4 skills:
 *      npm run practice:gen -- --board=goethe --level=A1 --skill=all --teil=all --count=10
 *   3. Generate 5 new Hören Teil 2 announcements for telc B1:
 *      npm run practice:gen -- --board=telc --level=B1 --skill=hoeren --teil=2 --count=5
 */

import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { GoogleGenAI } from "@google/genai";
import PracticeQuestion, {
  type CefrLevel,
  type ExamBoard,
  type IPracticeFormField,
  type PracticeSkill,
  type PracticeTeil,
} from "../src/models/PracticeQuestion";

const ALL_BOARDS: readonly ExamBoard[] = ["goethe", "telc"];
const ALL_LEVELS: readonly CefrLevel[] = ["A1", "A2", "B1", "B2"];
const ALL_SKILLS: readonly PracticeSkill[] = [
  "lesen",
  "hoeren",
  "schreiben",
  "sprechen",
];

interface CliOptions {
  boards: ExamBoard[];
  levels: CefrLevel[];
  skills: PracticeSkill[];
  teile: PracticeTeil[];
  count: number;
  dryRun: boolean;
}

interface RawGeneratedItem {
  title?: unknown;
  instruction?: unknown;
  passage?: unknown;
  audioText?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
  formFields?: unknown;
  checklistPoints?: unknown;
  explanation?: unknown;
}

interface SliceSpec {
  questionType: string;
  maxAudioPlays?: number;
  promptFocus: string;
  responseJsonSchema: Record<string, unknown>;
}

function loadEnvLocal() {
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

  const boardRaw = (flags.get("board") || "goethe").toLowerCase();
  let boards: ExamBoard[];
  if (boardRaw === "all") {
    boards = [...ALL_BOARDS];
  } else if (boardRaw === "goethe" || boardRaw === "telc") {
    boards = [boardRaw];
  } else {
    throw new Error(`Invalid --board="${boardRaw}". Use goethe, telc, or all.`);
  }

  const levelRaw = (flags.get("level") || "A1").toUpperCase();
  let levels: CefrLevel[];
  if (levelRaw === "ALL") {
    levels = [...ALL_LEVELS];
  } else if (ALL_LEVELS.includes(levelRaw as CefrLevel)) {
    levels = [levelRaw as CefrLevel];
  } else {
    throw new Error(`Invalid --level="${levelRaw}". Use A1, A2, B1, B2, or all.`);
  }

  const skillRaw = (flags.get("skill") || "all").toLowerCase();
  let skills: PracticeSkill[];
  if (skillRaw === "all") {
    skills = [...ALL_SKILLS];
  } else if (ALL_SKILLS.includes(skillRaw as PracticeSkill)) {
    skills = [skillRaw as PracticeSkill];
  } else {
    throw new Error(
      `Invalid --skill="${skillRaw}". Use lesen, hoeren, schreiben, sprechen, or all.`
    );
  }

  const teilRaw = (flags.get("teil") || "all").toLowerCase();
  let teile: PracticeTeil[];
  if (teilRaw === "all") {
    teile = [1, 2, 3];
  } else if (teilRaw === "1" || teilRaw === "2" || teilRaw === "3") {
    teile = [Number(teilRaw) as PracticeTeil];
  } else {
    throw new Error(`Invalid --teil="${teilRaw}". Use 1, 2, 3, or all.`);
  }

  const countRaw = Number(flags.get("count") || "5");
  if (!Number.isInteger(countRaw) || countRaw < 1 || countRaw > 50) {
    throw new Error(`Invalid --count="${flags.get("count")}". Use an integer 1..50.`);
  }

  return { boards, levels, skills, teile, count: countRaw, dryRun };
}

function getSliceSpec(skill: PracticeSkill, teil: PracticeTeil): SliceSpec | null {
  if (skill === "lesen") {
    if (teil === 1) {
      return {
        questionType: "richtig_falsch",
        promptFocus:
          "Lesen Teil 1 (Informal Text Comprehension — True/False): authentic German email, chat message, blog post, or note (`passage`) + an evaluation statement starting with `Aussage: ...` (`instruction`) + boolean `correctAnswer` (true for Richtig, false for Falsch) + concise `explanation`.",
        responseJsonSchema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  passage: { type: "string" },
                  instruction: { type: "string" },
                  correctAnswer: { type: "boolean" },
                  explanation: { type: "string" },
                },
                required: [
                  "title",
                  "passage",
                  "instruction",
                  "correctAnswer",
                  "explanation",
                ],
              },
            },
          },
          required: ["items"],
        },
      };
    }
    if (teil === 2) {
      return {
        questionType: "situation_match",
        promptFocus:
          "Lesen Teil 2 (Situation-Based Text/Ad Selection): realistic German `Situation:` plus 3 labeled short ads/websites (`Anzeige A:`, `Anzeige B:`, `Anzeige C:`) inside `passage` + question in `instruction` + `options` array of exactly 3 strings prefixed `a) ...`, `b) ...`, `c) ...` + `correctAnswer` matching ONE exact string from `options` + concise `explanation`.",
        responseJsonSchema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  passage: { type: "string" },
                  instruction: { type: "string" },
                  options: {
                    type: "array",
                    items: { type: "string" },
                    minItems: 3,
                    maxItems: 3,
                  },
                  correctAnswer: { type: "string" },
                  explanation: { type: "string" },
                },
                required: [
                  "title",
                  "passage",
                  "instruction",
                  "options",
                  "correctAnswer",
                  "explanation",
                ],
              },
            },
          },
          required: ["items"],
        },
      };
    }
    return {
      questionType: "notice_comprehension",
      promptFocus:
        "Lesen Teil 3 (Signs, Notices & Detailed Comprehension): authentic German public sign, clinic notice, opening hours, or policy notice (`passage`) + `Aussage: ...` statement (`instruction`) + boolean `correctAnswer` + concise `explanation`.",
      responseJsonSchema: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                passage: { type: "string" },
                instruction: { type: "string" },
                correctAnswer: { type: "boolean" },
                explanation: { type: "string" },
              },
              required: [
                "title",
                "passage",
                "instruction",
                "correctAnswer",
                "explanation",
              ],
            },
          },
        },
        required: ["items"],
      },
    };
  }

  if (skill === "hoeren") {
    if (teil === 1) {
      return {
        questionType: "audio_matching",
        maxAudioPlays: 2,
        promptFocus:
          "Hören Teil 1 (Short Dialogue / Everyday Listening — played twice): natural German spoken dialogue or short report in `audioText` + specific comprehension question in `instruction` + `options` array of exactly 3 strings prefixed `a) ...`, `b) ...`, `c) ...` + `correctAnswer` matching ONE exact string from `options` + concise `explanation`.",
        responseJsonSchema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  audioText: { type: "string" },
                  instruction: { type: "string" },
                  options: {
                    type: "array",
                    items: { type: "string" },
                    minItems: 3,
                    maxItems: 3,
                  },
                  correctAnswer: { type: "string" },
                  explanation: { type: "string" },
                },
                required: [
                  "title",
                  "audioText",
                  "instruction",
                  "options",
                  "correctAnswer",
                  "explanation",
                ],
              },
            },
          },
          required: ["items"],
        },
      };
    }
    if (teil === 2) {
      return {
        questionType: "announcement_tf",
        maxAudioPlays: 1,
        promptFocus:
          "Hören Teil 2 (Public Announcement / Durchsage — played ONCE): authentic German station, airport, hospital, store, or museum announcement in `audioText` + `Aussage: ...` statement in `instruction` + boolean `correctAnswer` + concise `explanation`.",
        responseJsonSchema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  audioText: { type: "string" },
                  instruction: { type: "string" },
                  correctAnswer: { type: "boolean" },
                  explanation: { type: "string" },
                },
                required: [
                  "title",
                  "audioText",
                  "instruction",
                  "correctAnswer",
                  "explanation",
                ],
              },
            },
          },
          required: ["items"],
        },
      };
    }
    return {
      questionType: "voicemail_mc",
      maxAudioPlays: 2,
      promptFocus:
        "Hören Teil 3 (Voicemail Message / Anrufbeantworter — played twice): realistic German phone voicemail in `audioText` + comprehension question in `instruction` + `options` array of exactly 3 strings prefixed `a) ...`, `b) ...`, `c) ...` + `correctAnswer` matching ONE exact string from `options` + concise `explanation`.",
      responseJsonSchema: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                audioText: { type: "string" },
                instruction: { type: "string" },
                options: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 3,
                  maxItems: 3,
                },
                correctAnswer: { type: "string" },
                explanation: { type: "string" },
              },
              required: [
                "title",
                "audioText",
                "instruction",
                "options",
                "correctAnswer",
                "explanation",
              ],
            },
          },
        },
        required: ["items"],
      },
    };
  }

  if (skill === "schreiben") {
    if (teil === 1) {
      return {
        questionType: "form_filling",
        promptFocus:
          "Schreiben Teil 1 (Form-Filling Exercise): realistic German scenario in `passage` containing 4 clear facts (name, date, location/code/count/category) + `instruction` + `formFields` array of 4 objects `{ label, key, expected }` where `key` is camelCase ASCII and `expected` is directly stated in `passage` + concise `explanation`.",
        responseJsonSchema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  passage: { type: "string" },
                  instruction: { type: "string" },
                  formFields: {
                    type: "array",
                    minItems: 3,
                    maxItems: 5,
                    items: {
                      type: "object",
                      properties: {
                        label: { type: "string" },
                        key: { type: "string" },
                        expected: { type: "string" },
                      },
                      required: ["label", "key", "expected"],
                    },
                  },
                  explanation: { type: "string" },
                },
                required: [
                  "title",
                  "passage",
                  "instruction",
                  "formFields",
                  "explanation",
                ],
              },
            },
          },
          required: ["items"],
        },
      };
    }
    if (teil === 2) {
      return {
        questionType: "guided_writing",
        promptFocus:
          "Schreiben Teil 2 (Guided Message, Letter, or Forum Essay): realistic German writing scenario in `passage` + word-count instruction in `instruction` + `checklistPoints` array of 3–4 required German Leitpunkte + concise `explanation` with register/grammar guidance.",
        responseJsonSchema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  passage: { type: "string" },
                  instruction: { type: "string" },
                  checklistPoints: {
                    type: "array",
                    items: { type: "string" },
                    minItems: 3,
                    maxItems: 4,
                  },
                  explanation: { type: "string" },
                },
                required: [
                  "title",
                  "passage",
                  "instruction",
                  "checklistPoints",
                  "explanation",
                ],
              },
            },
          },
          required: ["items"],
        },
      };
    }
    return null; // Schreiben has only Teil 1 and Teil 2
  }

  // Sprechen
  if (teil === 1) {
    return {
      questionType: "self_intro_planning",
      promptFocus:
        "Sprechen Teil 1 (Self Introduction / Gemeinsam Planen / Presentation): German task prompt in `passage` + speaking instruction in `instruction` + `checklistPoints` array of 3–4 key CEFR bullet points + concise `explanation` with recommended Redemittel.",
    responseJsonSchema: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                passage: { type: "string" },
                instruction: { type: "string" },
                checklistPoints: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 3,
                  maxItems: 4,
                },
                explanation: { type: "string" },
              },
              required: [
                "title",
                "passage",
                "instruction",
                "checklistPoints",
                "explanation",
              ],
            },
          },
        },
        required: ["items"],
      },
    };
  }
  if (teil === 2) {
    return {
      questionType: "cue_card_qa",
      promptFocus:
        "Sprechen Teil 2 (Topic/Word Cue Card Q&A or Discussion): official-style German cue card / discussion thesis in `passage` + task instruction in `instruction` + `checklistPoints` array of 2–4 model question/answer or discussion points + concise `explanation`.",
      responseJsonSchema: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                passage: { type: "string" },
                instruction: { type: "string" },
                checklistPoints: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 2,
                  maxItems: 4,
                },
                explanation: { type: "string" },
              },
              required: [
                "title",
                "passage",
                "instruction",
                "checklistPoints",
                "explanation",
              ],
            },
          },
        },
        required: ["items"],
      },
    };
  }
  return {
    questionType: "request_response",
    promptFocus:
      "Sprechen Teil 3 (Framing Polite Requests & Responses / Problem-Solving Negotiation): German cue/roleplay card in `passage` + instruction in `instruction` + `checklistPoints` array of 2–4 model request/response points + concise `explanation`.",
    responseJsonSchema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              passage: { type: "string" },
              instruction: { type: "string" },
              checklistPoints: {
                type: "array",
                items: { type: "string" },
                minItems: 2,
                maxItems: 4,
              },
              explanation: { type: "string" },
            },
            required: [
              "title",
              "passage",
              "instruction",
              "checklistPoints",
              "explanation",
            ],
          },
        },
      },
      required: ["items"],
    },
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeTitle(title: string) {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function sanitizeAndNormalizeCandidate(
  raw: RawGeneratedItem,
  board: ExamBoard,
  level: CefrLevel,
  skill: PracticeSkill,
  teil: PracticeTeil,
  spec: SliceSpec,
  order: number
): Record<string, unknown> | null {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const instruction =
    typeof raw.instruction === "string" ? raw.instruction.trim() : "";
  const explanation =
    typeof raw.explanation === "string" ? raw.explanation.trim() : "";

  if (!title || !instruction || !explanation) {
    return null;
  }

  const base: Record<string, unknown> = {
    examBoard: board,
    level,
    skill,
    teil,
    questionType: spec.questionType,
    title,
    instruction,
    explanation,
    order,
  };

  if (spec.maxAudioPlays !== undefined) {
    base.maxAudioPlays = spec.maxAudioPlays;
  }

  if (skill === "hoeren") {
    const audioText =
      typeof raw.audioText === "string" ? raw.audioText.trim() : "";
    if (!audioText) return null;
    base.audioText = audioText;
  } else {
    const passage = typeof raw.passage === "string" ? raw.passage.trim() : "";
    if (!passage) return null;
    base.passage = passage;
  }

  if (
    spec.questionType === "richtig_falsch" ||
    spec.questionType === "notice_comprehension" ||
    spec.questionType === "announcement_tf"
  ) {
    if (typeof raw.correctAnswer !== "boolean") return null;
    base.correctAnswer = raw.correctAnswer;
    return base;
  }

  if (
    spec.questionType === "situation_match" ||
    spec.questionType === "audio_matching" ||
    spec.questionType === "voicemail_mc"
  ) {
    const options = Array.isArray(raw.options)
      ? raw.options
          .filter((o): o is string => typeof o === "string")
          .map((o) => o.trim())
          .filter(Boolean)
      : [];
    if (options.length < 3) return null;

    const answerRaw =
      typeof raw.correctAnswer === "string" ? raw.correctAnswer.trim() : "";
    if (!answerRaw) return null;

    // Ensure correctAnswer matches one of the options cleanly
    let matchedOption = options.find(
      (o) => o.toLowerCase() === answerRaw.toLowerCase()
    );
    if (!matchedOption) {
      const prefix = answerRaw.toLowerCase().match(/^([a-c])\)?/)?.[1];
      if (prefix) {
        matchedOption = options.find((o) =>
          o.toLowerCase().startsWith(`${prefix})`)
        );
      }
    }
    if (!matchedOption) return null;

    base.options = options.slice(0, 3);
    base.correctAnswer = matchedOption;
    return base;
  }

  if (spec.questionType === "form_filling") {
    const rawFields = Array.isArray(raw.formFields) ? raw.formFields : [];
    const formFields: IPracticeFormField[] = [];
    for (const f of rawFields) {
      if (!f || typeof f !== "object") continue;
      const obj = f as Record<string, unknown>;
      const label = typeof obj.label === "string" ? obj.label.trim() : "";
      const key = typeof obj.key === "string" ? obj.key.trim() : "";
      const expected =
        typeof obj.expected === "string" ? obj.expected.trim() : "";
      if (label && key && expected) {
        formFields.push({ label, key, expected });
      }
    }
    if (formFields.length < 3) return null;
    base.formFields = formFields;
    return base;
  }

  // guided_writing & sprechen Teile
  const checklistPoints = Array.isArray(raw.checklistPoints)
    ? raw.checklistPoints
        .filter((p): p is string => typeof p === "string")
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  if (checklistPoints.length < 2) return null;
  base.checklistPoints = checklistPoints;
  return base;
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
  prompt: string,
  responseJsonSchema: Record<string, unknown>
): Promise<RawGeneratedItem[]> {
  const maxRetries = 4;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema,
          temperature: 0.75,
        },
      });

      const rawText = response.text || "";
      const parsed = JSON.parse(rawText) as { items?: RawGeneratedItem[] };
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
  prompt: string,
  responseJsonSchema: Record<string, unknown>
): Promise<RawGeneratedItem[]> {
  for (let idx = 0; idx < models.length; idx += 1) {
    const model = models[idx];
    const hasFallback = idx < models.length - 1;

    try {
      return await generateWithRetryForModel(
        ai,
        model,
        prompt,
        responseJsonSchema
      );
    } catch (err: unknown) {
      const { status, message } = getErrorDetails(err);
      const msgLower = message.toLowerCase();

      if (hasFallback && isFallbackEligibleError(status, msgLower)) {
        const nextModel = models[idx + 1];
        console.warn(
          `Primary model "${model}" failed (${message}). Falling back to "${nextModel}" for this slice...`
        );
        continue;
      }
      throw err;
    }
  }
  return [];
}

async function main() {
  loadEnvLocal();
  const options = parseCliArgs(process.argv.slice(2));

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set in environment or frontend/.env.local");
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri && !options.dryRun) {
    throw new Error("MONGODB_URI is not set in environment or frontend/.env.local");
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
    for (const board of options.boards) {
      for (const level of options.levels) {
        for (const skill of options.skills) {
          for (const teil of options.teile) {
            const spec = getSliceSpec(skill, teil);
            if (!spec) continue; // e.g., schreiben Teil 3 does not exist

            if (!isFirstCall) {
              await sleep(2500);
            }
            isFirstCall = false;

            const existingDocs = dbConnected
              ? await PracticeQuestion.find({
                  examBoard: board,
                  level,
                  skill,
                  teil,
                })
                  .select("title order")
                  .sort({ order: 1 })
                  .lean()
              : [];

            const existingTitles = new Set(
              existingDocs.map((d) => normalizeTitle(d.title))
            );
            let nextOrder =
              existingDocs.reduce(
                (max, d) => (d.order > max ? d.order : max),
                0
              ) + 1;

            const existingTopicSample = existingDocs
              .slice(-35)
              .map((d) => d.title)
              .join("; ");

            const boardLabel =
              board === "goethe" ? "Goethe-Zertifikat" : "telc Deutsch";

            const prompt = [
              `You are a certified German CEFR exam author creating ${options.count} brand-new, authentic practice items for ${boardLabel} ${level}, skill "${skill}", Teil ${teil}.`,
              `Format specification: ${spec.promptFocus}`,
              `Requirements:`,
              `- Write natural, idiomatic German strictly calibrated to CEFR ${level}.`,
              `- Use varied everyday, workplace, travel, housing, and healthcare/nursing contexts.`,
              `- Make every item completely distinct from these existing titles in the database: ${
                existingTopicSample || "(none yet)"
              }.`,
              `- Return exactly ${options.count} items inside JSON { "items": [...] }.`,
            ].join("\n");

            console.log(
              `Generating ${options.count}x ${board.toUpperCase()} ${level} ${skill} Teil ${teil}...`
            );

            const rawItems = await generateWithRetry(
              ai,
              modelCandidates,
              prompt,
              spec.responseJsonSchema
            );

            const validToInsert: Record<string, unknown>[] = [];

            for (const raw of rawItems) {
              const candidate = sanitizeAndNormalizeCandidate(
                raw,
                board,
                level,
                skill,
                teil,
                spec,
                nextOrder
              );

              if (!candidate) {
                skippedCount += 1;
                continue;
              }

              const normTitle = normalizeTitle(String(candidate.title));
              if (existingTitles.has(normTitle)) {
                skippedCount += 1;
                continue;
              }

              const doc = new PracticeQuestion(candidate);
              const validationErr = doc.validateSync();
              if (validationErr) {
                skippedCount += 1;
                continue;
              }

              existingTitles.add(normTitle);
              nextOrder += 1;
              validToInsert.push(candidate);
            }

            if (options.dryRun) {
              console.log(
                `[DRY RUN] ${board.toUpperCase()} ${level} ${skill} Teil ${teil} (${validToInsert.length} valid):`
              );
              console.log(JSON.stringify(validToInsert, null, 2));
              insertedCount += validToInsert.length;
            } else if (validToInsert.length > 0) {
              try {
                const inserted = await PracticeQuestion.insertMany(validToInsert, {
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
      }
    }

    const totalInDb = dbConnected
      ? await PracticeQuestion.countDocuments()
      : 0;

    console.log(
      `\n${
        options.dryRun ? "[DRY RUN] Would insert" : "Inserted"
      } ${insertedCount} new questions | Skipped ${skippedCount} duplicates/invalid | Total in DB: ${totalInDb}`
    );
  } finally {
    if (dbConnected) {
      await mongoose.disconnect();
    }
  }
}

main().catch((err) => {
  console.error("Batch generator error:", err);
  process.exit(1);
});
