import { GoogleGenAI } from "@google/genai";
import type { CefrLevel, ExamBoard } from "@/models/PracticeQuestion";

export interface PracticeRubric {
  taskCompletion: number;
  grammar: number;
  vocabulary: number;
}

export interface InlineWritingMatch {
  message: string;
  offset: number;
  length: number;
  replacements: string[];
}

export interface WritingEvaluationResult {
  score: number;
  isCorrect: boolean;
  rubric: PracticeRubric;
  mistakes: string[];
  inlineMatches: InlineWritingMatch[];
  suggestedCorrection: string;
  feedback: string;
}

export interface SpeakingEvaluationResult {
  score: number;
  isCorrect: boolean;
  rubric: PracticeRubric;
  mistakes: string[];
  feedback: string;
  modelAnswer: string;
}

interface LanguageToolMatch {
  message: string;
  offset: number;
  length: number;
  replacements?: { value: string }[];
}

const TARGET_WORDS_BY_LEVEL: Record<CefrLevel, number> = {
  A1: 25,
  A2: 45,
  B1: 80,
  B2: 120,
};

const STOPWORDS = new Set([
  "sie",
  "ihr",
  "ihre",
  "ihren",
  "ihrem",
  "und",
  "oder",
  "aber",
  "der",
  "die",
  "das",
  "ein",
  "eine",
  "einen",
  "einem",
  "einer",
  "mit",
  "von",
  "für",
  "auf",
  "über",
  "nach",
  "bei",
  "zum",
  "zur",
  "warum",
  "wann",
  "wie",
  "was",
  "wer",
  "wo",
  "nennen",
  "schreiben",
  "fragen",
  "sagen",
  "erklären",
  "kurz",
  "alle",
  "drei",
  "punkte",
  "bitten",
]);

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function estimateCoveredPoints(
  text: string,
  checklistPoints: string[],
  checkedPoints: string[]
): { covered: number; missing: string[] } {
  const lower = text.toLowerCase();
  const checkedSet = new Set(checkedPoints.map((p) => p.trim()));
  const missing: string[] = [];
  let covered = 0;

  for (const point of checklistPoints) {
    const keywords = point
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w));

    const matchedByText =
      keywords.length > 0 && keywords.some((kw) => lower.includes(kw));
    const matchedByCheck = checkedSet.has(point.trim());

    if (matchedByText || (matchedByCheck && countWords(text) >= 12)) {
      covered += 1;
    } else {
      missing.push(point);
    }
  }

  return { covered, missing };
}

function analyzeGermanHeuristics(
  text: string,
  level: CefrLevel
): {
  mistakes: string[];
  corrected: string;
  grammarScore: number;
  vocabScore: number;
} {
  const mistakes: string[] = [];
  let corrected = text.trim();

  // Check common "weil + conjugated verb at position 2" error
  if (/\bweil\s+(ich|du|er|sie|es|wir|ihr)\s+(habe|bin|kann|muss|will|gehe|arbeite|komme)\b/i.test(text)) {
    mistakes.push(
      "Nebensatz word order: After 'weil', place the conjugated verb at the end of the clause (e.g., 'weil ich ... habe')."
    );
  }

  // Check sentence capitalization
  if (/^[a-zäöüß]/.test(corrected)) {
    mistakes.push("Capitalize the first word of your German response.");
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  }

  // Check ending punctuation
  if (corrected.length > 0 && !/[.!?]$/.test(corrected)) {
    mistakes.push("End sentences with proper punctuation (., !, or ?).");
    corrected = `${corrected}.`;
  }

  // Check common uncapitalized German nouns
  const commonNouns = [
    "krankenhaus",
    "termin",
    "arbeit",
    "deutschkurs",
    "wohnung",
    "freund",
    "freundin",
    "schule",
    "familie",
    "wochenende",
    "gesundheit",
    "pflege",
    "zeit",
    "hilfe",
  ];
  for (const noun of commonNouns) {
    const regex = new RegExp(`\\b${noun}\\b`, "g");
    if (regex.test(corrected)) {
      const cap = noun.charAt(0).toUpperCase() + noun.slice(1);
      mistakes.push(`Capitalize German noun "${noun}" → "${cap}".`);
      corrected = corrected.replace(regex, cap);
    }
  }

  const words = text.trim().split(/\s+/).filter(Boolean);
  const uniqueRatio =
    words.length > 0
      ? new Set(words.map((w) => w.toLowerCase())).size / words.length
      : 0;

  const connectors = [
    "weil",
    "obwohl",
    "damit",
    "dass",
    "wenn",
    "deshalb",
    "außerdem",
    "jedoch",
    "einerseits",
    "andererseits",
    "trotzdem",
  ];
  const lower = text.toLowerCase();
  const usedConnectors = connectors.filter((c) => lower.includes(c)).length;

  const baseGrammar = Math.max(50, 90 - mistakes.length * 10);
  const target = TARGET_WORDS_BY_LEVEL[level];
  const lengthFactor = Math.min(1, words.length / Math.max(15, target * 0.6));
  const grammarScore = Math.round(baseGrammar * (0.55 + 0.45 * lengthFactor));

  const connectorBonus = level === "A1" ? 10 : Math.min(18, usedConnectors * 7);
  const vocabScore = Math.min(
    96,
    Math.round(52 + uniqueRatio * 28 + connectorBonus * lengthFactor)
  );

  return { mistakes, corrected, grammarScore, vocabScore };
}

async function runLanguageToolCheck(
  text: string
): Promise<{ matches: InlineWritingMatch[]; correctedText: string } | null> {
  try {
    const languageToolUrl =
      process.env.LANGUAGETOOL_URL || "http://localhost:8010/v2/check";
    const form = new URLSearchParams({
      text,
      language: "de-DE",
      enabledOnly: "false",
    });

    const response = await fetch(languageToolUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });

    if (!response.ok) return null;
    const data = (await response.json()) as { matches?: LanguageToolMatch[] };
    const rawMatches = Array.isArray(data.matches) ? data.matches : [];

    const sorted = [...rawMatches]
      .filter((m) => Number.isInteger(m.offset) && m.offset >= 0 && m.length >= 0)
      .sort((a, b) => b.offset - a.offset || b.length - a.length);

    let correctedText = text;
    let lastOffset = Number.POSITIVE_INFINITY;
    for (const m of sorted) {
      const end = m.offset + m.length;
      if (end > lastOffset) continue;
      const rep = m.replacements?.[0]?.value;
      if (typeof rep !== "string") continue;
      correctedText = `${correctedText.slice(0, m.offset)}${rep}${correctedText.slice(end)}`;
      lastOffset = m.offset;
    }

    return {
      matches: rawMatches.slice(0, 8).map((m) => ({
        message: m.message,
        offset: m.offset,
        length: m.length,
        replacements: (m.replacements || []).slice(0, 3).map((r) => r.value),
      })),
      correctedText,
    };
  } catch {
    return null;
  }
}

async function callGeminiJson<T>(
  prompt: string,
  schema: Record<string, unknown>
): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const interactionPromise = ai.interactions.create({
      model: "gemini-3.1-flash-lite",
      input: prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema,
      },
    });

    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), 6500);
    });

    const result = await Promise.race([interactionPromise, timeoutPromise]);
    if (!result || !result.output_text) return null;
    return JSON.parse(result.output_text) as T;
  } catch {
    return null;
  }
}

export async function evaluateWritingSubmission(params: {
  text: string;
  checkedPoints: string[];
  checklistPoints: string[];
  level: CefrLevel;
  examBoard: ExamBoard;
  title: string;
  instruction: string;
  passage?: string;
  explanation: string;
}): Promise<WritingEvaluationResult> {
  const text = params.text.trim();
  const wordCount = countWords(text);
  const targetWords = TARGET_WORDS_BY_LEVEL[params.level];

  const [ltResult, geminiResult] = await Promise.all([
    wordCount >= 3 ? runLanguageToolCheck(text) : Promise.resolve(null),
    wordCount >= 6
      ? callGeminiJson<{
          taskCompletion: number;
          grammar: number;
          vocabulary: number;
          mistakes: string[];
          suggestedCorrection: string;
          feedback: string;
        }>(
          `Evaluate this German ${params.examBoard.toUpperCase()} ${params.level} Schreiben submission.\nTask: ${params.title}\nInstruction: ${params.instruction}\nContext: ${params.passage || ""}\nRequired Leitpunkte:\n${params.checklistPoints
            .map((p, i) => `${i + 1}. ${p}`)
            .join("\n")}\n\nStudent response:\n"${text}"\n\nScore taskCompletion, grammar, and vocabulary from 0 to 100. List specific mistakes concisely and provide a clean corrected German version.`,
          {
            type: "object",
            properties: {
              taskCompletion: { type: "number" },
              grammar: { type: "number" },
              vocabulary: { type: "number" },
              mistakes: { type: "array", items: { type: "string" } },
              suggestedCorrection: { type: "string" },
              feedback: { type: "string" },
            },
            required: [
              "taskCompletion",
              "grammar",
              "vocabulary",
              "mistakes",
              "suggestedCorrection",
              "feedback",
            ],
          }
        )
      : Promise.resolve(null),
  ]);

  if (geminiResult) {
    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    const rubric: PracticeRubric = {
      taskCompletion: clamp(geminiResult.taskCompletion),
      grammar: clamp(geminiResult.grammar),
      vocabulary: clamp(geminiResult.vocabulary),
    };
    const score = Math.round(
      rubric.taskCompletion * 0.4 + rubric.grammar * 0.35 + rubric.vocabulary * 0.25
    );
    const ltMistakes = (ltResult?.matches || []).map(
      (m) =>
        `${m.message}${
          m.replacements.length ? ` (Suggestion: "${m.replacements[0]}")` : ""
        }`
    );
    const mergedMistakes = Array.from(
      new Set([...(geminiResult.mistakes || []), ...ltMistakes])
    ).slice(0, 6);

    return {
      score,
      isCorrect: score >= 60,
      rubric,
      mistakes: mergedMistakes,
      inlineMatches: ltResult?.matches || [],
      suggestedCorrection:
        geminiResult.suggestedCorrection || ltResult?.correctedText || text,
      feedback: geminiResult.feedback || params.explanation,
    };
  }

  // Deterministic CEFR fallback + LanguageTool matches
  const { covered, missing } = estimateCoveredPoints(
    text,
    params.checklistPoints,
    params.checkedPoints
  );
  const heuristics = analyzeGermanHeuristics(text, params.level);

  const lengthRatio = Math.min(1, wordCount / targetWords);
  const pointRatio =
    params.checklistPoints.length > 0
      ? covered / params.checklistPoints.length
      : lengthRatio;
  const taskCompletion = Math.round(
    (pointRatio * 0.65 + lengthRatio * 0.35) * 100
  );

  const ltPenalty = (ltResult?.matches.length || 0) * 6;
  const grammar = Math.max(30, heuristics.grammarScore - ltPenalty);
  const vocabulary = heuristics.vocabScore;
  const score =
    wordCount === 0
      ? 0
      : Math.round(taskCompletion * 0.4 + grammar * 0.35 + vocabulary * 0.25);

  const mistakes: string[] = [];
  if (wordCount < Math.round(targetWords * 0.6)) {
    mistakes.push(
      `Word count is ${wordCount} words; aim for at least ${Math.round(
        targetWords * 0.75
      )}–${targetWords} words for ${params.level}.`
    );
  }
  for (const m of missing) {
    mistakes.push(`Missing or unclear Leitpunkt: ${m}`);
  }
  if (ltResult) {
    for (const m of ltResult.matches.slice(0, 4)) {
      mistakes.push(
        `${m.message}${
          m.replacements.length ? ` → "${m.replacements[0]}"` : ""
        }`
      );
    }
  } else {
    mistakes.push(...heuristics.mistakes);
  }

  return {
    score,
    isCorrect: score >= 60,
    rubric: { taskCompletion, grammar, vocabulary },
    mistakes: mistakes.slice(0, 6),
    inlineMatches: ltResult?.matches || [],
    suggestedCorrection: ltResult?.correctedText || heuristics.corrected || text,
    feedback:
      score >= 60
        ? `Solid ${params.level} draft (${wordCount} words, ${covered}/${params.checklistPoints.length} Leitpunkte addressed). ${params.explanation}`
        : `Your draft needs more development (${wordCount}/${targetWords} target words). ${params.explanation}`,
  };
}

function buildFallbackModelAnswer(
  level: CefrLevel,
  title: string,
  checklistPoints: string[]
): string {
  const intro =
    level === "A1" || level === "A2"
      ? `Hallo! Ich möchte kurz über "${title}" sprechen.`
      : `Guten Tag. Im Folgenden möchte ich auf die wichtigsten Aspekte von "${title}" eingehen.`;

  const body = checklistPoints
    .slice(0, 3)
    .map((pt, idx) => {
      const prefix =
        idx === 0 ? "Zuerst:" : idx === 1 ? "Außerdem:" : "Zum Schluss:";
      return `${prefix} ${pt}`;
    })
    .join(" ");

  const closing =
    level === "A1" || level === "A2"
      ? "Vielen Dank! Was denkst du darüber?"
      : "Vielen Dank für Ihre Aufmerksamkeit. Wie stehen Sie dazu?";

  return `${intro} ${body} ${closing}`.trim();
}

export async function evaluateSpeakingSubmission(params: {
  transcript: string;
  checkedPoints: string[];
  checklistPoints: string[];
  level: CefrLevel;
  examBoard: ExamBoard;
  title: string;
  instruction: string;
  passage?: string;
  explanation: string;
}): Promise<SpeakingEvaluationResult> {
  const transcript = params.transcript.trim();
  const wordCount = countWords(transcript);

  const geminiResult =
    wordCount >= 4
      ? await callGeminiJson<{
          taskCompletion: number;
          grammar: number;
          vocabulary: number;
          mistakes: string[];
          feedback: string;
          modelAnswer: string;
        }>(
          `Evaluate this spoken German ${params.examBoard.toUpperCase()} ${params.level} Sprechen transcript.\nTask: ${params.title}\nPrompt: ${params.passage || ""}\nInstruction: ${params.instruction}\nRequired Points:\n${params.checklistPoints
            .map((p, i) => `${i + 1}. ${p}`)
            .join("\n")}\n\nStudent spoken transcript:\n"${transcript}"\n\nScore taskCompletion, grammar, and vocabulary from 0 to 100. Give concise German phrasing/grammar feedback, list specific mistakes, and provide a natural model CEFR ${params.level} German answer.`,
          {
            type: "object",
            properties: {
              taskCompletion: { type: "number" },
              grammar: { type: "number" },
              vocabulary: { type: "number" },
              mistakes: { type: "array", items: { type: "string" } },
              feedback: { type: "string" },
              modelAnswer: { type: "string" },
            },
            required: [
              "taskCompletion",
              "grammar",
              "vocabulary",
              "mistakes",
              "feedback",
              "modelAnswer",
            ],
          }
        )
      : null;

  if (geminiResult) {
    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    const rubric: PracticeRubric = {
      taskCompletion: clamp(geminiResult.taskCompletion),
      grammar: clamp(geminiResult.grammar),
      vocabulary: clamp(geminiResult.vocabulary),
    };
    const score = Math.round(
      rubric.taskCompletion * 0.45 + rubric.grammar * 0.3 + rubric.vocabulary * 0.25
    );
    return {
      score,
      isCorrect: score >= 60,
      rubric,
      mistakes: (geminiResult.mistakes || []).slice(0, 5),
      feedback: geminiResult.feedback || params.explanation,
      modelAnswer:
        geminiResult.modelAnswer ||
        buildFallbackModelAnswer(params.level, params.title, params.checklistPoints),
    };
  }

  const { covered, missing } = estimateCoveredPoints(
    transcript,
    params.checklistPoints,
    params.checkedPoints
  );
  const heuristics = analyzeGermanHeuristics(transcript, params.level);
  const targetSpoken = params.level === "A1" ? 18 : params.level === "A2" ? 30 : 45;
  const lengthRatio = Math.min(1, wordCount / targetSpoken);
  const pointRatio =
    params.checklistPoints.length > 0
      ? covered / params.checklistPoints.length
      : lengthRatio;

  const taskCompletion = Math.round(
    (pointRatio * 0.65 + lengthRatio * 0.35) * 100
  );
  const grammar = heuristics.grammarScore;
  const vocabulary = heuristics.vocabScore;
  const score =
    wordCount === 0
      ? 0
      : Math.round(taskCompletion * 0.45 + grammar * 0.3 + vocabulary * 0.25);

  const mistakes: string[] = [];
  if (wordCount < Math.round(targetSpoken * 0.5)) {
    mistakes.push(
      `Spoken response was brief (${wordCount} words). Try expanding with a reason using 'weil' or an example.`
    );
  }
  for (const m of missing) {
    mistakes.push(`Prompt point to cover more clearly: ${m}`);
  }
  mistakes.push(...heuristics.mistakes.slice(0, 2));

  return {
    score,
    isCorrect: score >= 60,
    rubric: { taskCompletion, grammar, vocabulary },
    mistakes: mistakes.slice(0, 5),
    feedback:
      score >= 60
        ? `Clear spoken attempt (${wordCount} words, ${covered}/${params.checklistPoints.length} prompt points covered). ${params.explanation}`
        : `Include all required prompt points in complete German sentences. ${params.explanation}`,
    modelAnswer: buildFallbackModelAnswer(
      params.level,
      params.title,
      params.checklistPoints
    ),
  };
}
