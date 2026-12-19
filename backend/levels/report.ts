// The final result of the speaking exam, written like a teacher's report.
// 1) evidence.ts measures what the student really said (words, parts done, language, recognition confidence)
// 2) the AI teacher only gets these facts and the real transcript and must quote the student's own words
// 3) this file checks every quote against the transcript (made-up quotes are removed) and applies the hard
//    limits on the points, so the score cannot be higher than the speech allows.
import type Groq from "groq-sdk";
import type { LevelConfig, Scoring } from "./types.ts";
import { caps, measure, minTotalWords, wordsOf } from "./evidence.ts";
import type { Metrics, SpeechLog } from "./evidence.ts";

export type OfficialScores = {
  max: number;
  passMark: number;
  total: number;
  parts: { key: string; label: string; points: number; max: number; comment?: string; cappedBy?: string }[];
  scaled?: { label: string; value: number; max: number };
};

export type ReportProblem = {
  area: string; // task, grammar, vocabulary, interaction, pronunciation, fluency, language
  severity: "major" | "minor";
  stage: string;
  quote: string; // exact words of the student (checked against the transcript), empty only for things not done
  issue: string;
  better: string; // the correct or better German
  tip: string;
};

export type TeacherReport = {
  summary: string;
  verdict: string;
  notAssessable: boolean;
  strengths: { text: string; quote: string }[];
  problems: ReportProblem[];
  nextSteps: string[];
  facts: {
    totalWords: number;
    secondsOfAudio: number;
    wordsPerMinute: number | null;
    clarityPercent: number | null;
    englishPercent: number;
    stages: { label: string; words: number; minWords: number; done: boolean }[];
    unclearTurns: { stage: string; text: string }[];
  };
};

export type Scores = {
  vocabulary: number;
  grammar: number;
  fluency: number;
  interaction: number;
  overall: number;
  passed: boolean;
  feedback: string;
  official: OfficialScores;
  report: TeacherReport;
};

const norm = (s: string): string => wordsOf(s).join(" ");

function factsOf(m: Metrics): TeacherReport["facts"] {
  return {
    totalWords: m.totalWords,
    secondsOfAudio: m.secondsOfAudio,
    wordsPerMinute: m.wordsPerMinute,
    clarityPercent: m.clarity === null ? null : Math.round(m.clarity * 100),
    englishPercent: Math.round(m.englishRatio * 100),
    stages: m.stages.map((s) => ({ label: s.label, words: s.words, minWords: s.minWords, done: s.done })),
    unclearTurns: m.unclearTurns,
  };
}

function legacyBoxes(official: OfficialScores, scoring: Scoring) {
  const max = official.max;
  const box = (key: string | undefined): number => {
    const part = official.parts.find((p) => p.key === key);
    const ratio = part ? part.points / part.max : official.total / max;
    return Math.max(0, Math.min(10, Math.round(ratio * 10)));
  };
  return {
    vocabulary: box(scoring.legacy?.vocabulary),
    grammar: box(scoring.legacy?.grammar),
    fluency: box(scoring.legacy?.fluency),
    interaction: box(scoring.legacy?.interaction),
    overall: Math.round((official.total / max) * 40),
  };
}

function finish(level: LevelConfig, official: OfficialScores, report: TeacherReport): Scores {
  const scoring = level.scoring;
  if (scoring.scaled) {
    official.scaled = {
      label: scoring.scaled.label,
      value: Math.min(scoring.scaled.max, Math.round(official.total * scoring.scaled.factor)),
      max: scoring.scaled.max,
    };
  }
  const passed = official.total >= official.passMark;
  report.verdict = passed
    ? `Pass for the speaking part: ${official.total} of ${official.max} points (${official.passMark} are needed).`
    : `Not passed yet: ${official.total} of ${official.max} points (${official.passMark} are needed, ${Math.max(0, official.passMark - official.total)} short).`;
  const spoken = `${report.summary} ${report.verdict}`.replace(/[*#_`]/g, "").trim();
  return { ...legacyBoxes(official, scoring), passed, feedback: spoken, official, report };
}

// ---------- the exam was not done (almost nothing was said) ----------
function notAssessable(level: LevelConfig, m: Metrics): Scores {
  const scoring = level.scoring;
  const official: OfficialScores = {
    max: scoring.parts.reduce((a, p) => a + p.max, 0),
    passMark: scoring.passMark,
    total: 0,
    parts: scoring.parts.map((p) => ({ key: p.key, label: p.label, points: 0, max: p.max, comment: "Nothing to assess." })),
  };
  const report: TeacherReport = {
    summary: `I could only hear ${m.totalWords} word${m.totalWords === 1 ? "" : "s"} from you in the whole exam, so I cannot judge your German and I will not guess. Please take the exam again and answer every question with full sentences.`,
    verdict: "",
    notAssessable: true,
    strengths: [],
    problems: m.stages.filter((s) => !s.done).map((s) => ({
      area: "task",
      severity: "major" as const,
      stage: s.stage,
      quote: "",
      issue: `${s.label}: ${s.words} words said, about ${s.minWords} are needed to count this part as done.`,
      better: "",
      tip: "Answer in full sentences and keep talking until the examiner moves on.",
    })),
    nextSteps: ["Check that your microphone is on and the browser has permission to use it.", "Speak clearly and a little louder, then wait for the examiner to finish before you start."],
    facts: factsOf(m),
  };
  return finish(level, official, report);
}

function prompt(level: LevelConfig, m: Metrics, log: SpeechLog, capList: ReturnType<typeof caps>): string {
  const sc = level.scoring;
  const total = sc.parts.reduce((a, p) => a + p.max, 0);
  const list = sc.parts
    .map((p) => {
      const c = capList[p.key];
      return `- "${p.key}" (${p.label}): 0 to ${p.max}. ${p.hint}.${c ? ` LIMIT: at most ${c.max}, because ${c.why}.` : ""}`;
    })
    .join("\n");
  const stageFacts = m.stages.map((s) => `${s.label}: ${s.words} words in ${s.turns} turn(s), needs about ${s.minWords} → ${s.done ? "done" : "NOT done"}`).join("\n");
  const unclear = m.unclearTurns.length ? m.unclearTurns.map((u) => `[${u.stage}] "${u.text}"`).join("\n") : "none";
  return `You are Rachel, a strict but fair German teacher and certified Goethe ${level.level} speaking examiner. You write an honest teacher's report on ONE student's speaking exam. The student wants to know the real problems, not to be flattered.

HOW THE REAL EXAM GRADES: ${sc.frame}
This is level ${level.level}: judge by ${level.level} expectations. The maximum is ${total} points, given in steps of ${sc.step}. The pass mark is ${sc.passMark}.
POINTS TO GIVE:
${list}

MEASURED FACTS (these are counted by the program, they are true):
- Student words in the whole exam: ${m.totalWords} (a normal ${level.level} exam has about ${m.expectedWords}). Different words: ${m.uniqueWords}. Average turn length: ${m.avgUtteranceWords.toFixed(1)} words.
- Subordinate clauses (weil, dass, wenn...): ${m.subordinateClauses}. Connectors: ${m.connectors}. Past forms: ${m.pastForms}. Konjunktiv II forms: ${m.konjunktiv2}.
- Share of plain English words: ${Math.round(m.englishRatio * 100)}%${m.askedForEnglish ? " (the student asked to switch to English)" : ""}.
- Speech recognition confidence: ${m.clarity === null ? "unknown" : Math.round(m.clarity * 100) + "%"}. Pace: ${m.wordsPerMinute === null ? "unknown" : m.wordsPerMinute + " words per minute of recorded audio"}.
${stageFacts}
Turns the recognizer was unsure about (possible pronunciation problems):
${unclear}

THE TRANSCRIPT (STUDENT lines are the student. Rachel and Josh are the examiner and the partner; do NOT judge them):
${log.transcript()}

RULES FOR YOUR REPORT:
- Use ONLY what is in the transcript and the facts above. Never invent something the student did not say. If a task was not done, say so.
- The transcript was written by a speech recognizer: ignore spelling, capital letters and punctuation. If a word looks like a recognition error, you may call it "unclear, possibly a pronunciation problem", but do not call it a grammar error.
- Every problem and every strength that is about the student's language MUST contain a "quote": the student's exact words copied from a STUDENT line (3 to 15 words). Quotes that are not in the transcript are deleted by the program. A problem about a task that was not done has an empty quote.
- "better" is the correct German version of the quote (for tasks not done: what the student should have said). "tip" is one short instruction how to practise it.
- Be specific and honest. Name the 4 to 8 most important problems, most serious first ("major" costs points, "minor" does not). Do not praise things that were not good. Give 1 to 3 real strengths with a quote, or none if there is nothing.
- The points must match the evidence. Respect every LIMIT above. A student who does every task with many errors gets about 55 to 65 percent. More than 85 percent only for nearly error-free, fluent, rich language. Do not round up to be kind.
- Write in plain English for the report text (the German examples stay German). No markdown.

Reply with ONLY this JSON:
{"points": {${sc.parts.map((p) => `"${p.key}": 0-${p.max}`).join(", ")}},
 "partComments": {${sc.parts.map((p) => `"${p.key}": "one sentence why these points"`).join(", ")}},
 "summary": "3 to 4 sentences, direct teacher voice, says clearly if the student would pass and what is the biggest problem",
 "strengths": [{"text": "...", "quote": "exact student words"}],
 "problems": [{"area": "task|grammar|vocabulary|interaction|pronunciation|fluency|language", "severity": "major|minor", "stage": "TEIL1", "quote": "exact student words", "issue": "what is wrong", "better": "correct German", "tip": "how to practise"}],
 "nextSteps": ["up to 4 concrete things to practise this week"]}`;
}

type Raw = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === "string" ? v.replace(/[*#`]/g, "").trim() : "");

// Builds the scores and the teacher report. Returns null when the AI did not give a usable answer.
export async function buildScores(groq: Groq, level: LevelConfig, log: SpeechLog): Promise<Scores | null> {
  const m = measure(level.level, log);
  if (m.totalWords < minTotalWords(level.level)) return notAssessable(level, m);

  const sc = level.scoring;
  const capList = caps(level.level, m, sc.parts);

  let j: Raw | null = null;
  for (let attempt = 1; attempt <= 2 && !j; attempt++) {
    try {
      const res = await groq.chat.completions.create({
        model: "openai/gpt-oss-120b",
        reasoning_effort: "medium",
        messages: [
          { role: "system" as const, content: prompt(level, m, log, capList) },
          { role: "user" as const, content: "Write the teacher's report now." },
        ],
        max_tokens: 2600,
        temperature: 0.2,
        response_format: { type: "json_object" as const },
      });
      const raw = res.choices[0]?.message?.content || "";
      const mm = raw.match(/\{[\s\S]*\}/);
      if (mm) j = JSON.parse(mm[0]) as Raw;
    } catch (err) {
      console.warn(`Teacher report try ${attempt} failed:`, (err as Error)?.message?.slice(0, 120));
    }
  }
  if (!j) return null;

  const studentNorm = " " + norm(log.studentText()) + " ";
  const quoteOk = (q: string): boolean => {
    const n = norm(q);
    return n.split(" ").length >= 2 && studentNorm.includes(" " + n + " ");
  };

  // points: from the teacher, then cut down by the hard limits
  const given = (j["points"] && typeof j["points"] === "object" ? j["points"] : j) as Raw;
  const comments = (j["partComments"] && typeof j["partComments"] === "object" ? j["partComments"] : {}) as Raw;
  const step = sc.step || 1;
  const parts: OfficialScores["parts"] = sc.parts.map((p) => {
    const asked = Math.max(0, Math.min(p.max, Math.round((Number(given[p.key]) || 0) / step) * step));
    const c = capList[p.key];
    const limit = c ? Math.floor(c.max / step) * step : p.max;
    const points = Math.min(asked, limit);
    return { key: p.key, label: p.label, points, max: p.max, comment: str(comments[p.key]) || undefined, cappedBy: c && asked > limit ? c.why : undefined };
  });
  const official: OfficialScores = {
    max: parts.reduce((a, p) => a + p.max, 0),
    passMark: sc.passMark,
    total: parts.reduce((a, p) => a + p.points, 0),
    parts,
  };

  // problems and strengths: only those whose quote is really in the transcript
  const rawProblems = Array.isArray(j["problems"]) ? (j["problems"] as Raw[]) : [];
  const problems: ReportProblem[] = [];
  for (const p of rawProblems) {
    const area = str(p["area"]).toLowerCase() || "language";
    const quote = str(p["quote"]);
    const issue = str(p["issue"]);
    if (!issue) continue;
    if (quote) {
      if (!quoteOk(quote)) continue; // the teacher quoted something the student never said
    } else if (area !== "task" && area !== "interaction") {
      continue; // a language problem without proof is not accepted
    }
    problems.push({
      area,
      severity: str(p["severity"]).toLowerCase() === "minor" ? "minor" : "major",
      stage: str(p["stage"]),
      quote,
      issue,
      better: str(p["better"]),
      tip: str(p["tip"]),
    });
  }
  problems.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "major" ? -1 : 1));

  const rawStrengths = Array.isArray(j["strengths"]) ? (j["strengths"] as Raw[]) : [];
  const strengths = rawStrengths
    .map((s) => ({ text: str(s["text"]), quote: str(s["quote"]) }))
    .filter((s) => s.text && s.quote && quoteOk(s.quote))
    .slice(0, 3);

  // parts that were not done are always reported, even if the teacher forgot them
  for (const s of m.stages) {
    if (!s.done && !problems.some((p) => p.area === "task" && p.stage === s.stage)) {
      problems.unshift({
        area: "task",
        severity: "major",
        stage: s.stage,
        quote: "",
        issue: `${s.label}: only ${s.words} words said, about ${s.minWords} are needed for the task to count as done${s.englishRatio >= 0.3 ? " (and a lot of it was English)" : ""}.`,
        better: "",
        tip: "Keep going until the examiner moves on, and answer in full sentences.",
      });
    }
  }

  const summary = str(j["summary"]) || "I could not write a full summary, but the points and problems below are based on what you really said.";
  const nextSteps = (Array.isArray(j["nextSteps"]) ? (j["nextSteps"] as unknown[]) : []).map(str).filter(Boolean).slice(0, 4);

  const report: TeacherReport = {
    summary,
    verdict: "",
    notAssessable: false,
    strengths,
    problems: problems.slice(0, 10),
    nextSteps,
    facts: factsOf(m),
  };
  return finish(level, official, report);
}