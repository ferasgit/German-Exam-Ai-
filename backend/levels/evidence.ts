// Evidence for the final result. Everything here is measured from what the student REALLY said:
// the transcript of every turn, how many words, how sure the speech recognition was, which language.
// The AI teacher in report.ts only gets these facts and the transcript, and the code below puts hard limits
// on the points, so a student who said little or nothing cannot get a good score.
import type { LevelCode } from "./types.ts";

export type Utterance = {
  stage: string;
  text: string;
  words: number;
  seconds: number; // length of the recorded audio (0 when unknown)
  logprob: number | null; // average Whisper confidence of the words, closer to 0 is clearer
  noSpeech: number | null; // highest "this is not speech" chance of the clip
};
export type AiLine = { stage: string; speaker: string; text: string };

export type WhisperMeta = {
  duration?: number;
  segments?: { avg_logprob?: number; no_speech_prob?: number }[];
};

export const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

export class SpeechLog {
  utterances: Utterance[] = [];
  lines: AiLine[] = []; // what Rachel and Josh said, so the teacher knows what the student was asked
  askedForEnglish = false;
  timeline: { stage: string; who: string; text: string }[] = []; // both sides, in the order it happened

  addStudent(stage: string, text: string, meta?: WhisperMeta): void {
    const segs = meta?.segments || [];
    const lp = segs.map((s) => s.avg_logprob).filter((v): v is number => typeof v === "number");
    const ns = segs.map((s) => s.no_speech_prob).filter((v): v is number => typeof v === "number");
    this.utterances.push({
      stage,
      text,
      words: wordsOf(text).length,
      seconds: meta?.duration ?? 0,
      logprob: lp.length ? lp.reduce((a, b) => a + b, 0) / lp.length : null,
      noSpeech: ns.length ? Math.max(...ns) : null,
    });
    this.timeline.push({ stage, who: "STUDENT", text });
  }

  addAi(stage: string, speaker: string, text: string): void {
    this.lines.push({ stage, speaker, text });
    this.timeline.push({ stage, who: speaker === "partner" ? "Josh" : "Rachel", text });
  }

  studentText(): string {
    return this.utterances.map((u) => u.text).join(" ");
  }

  // the whole exam as the teacher reads it, in order, one block per part
  transcript(): string {
    const order: string[] = [];
    for (const e of this.timeline) if (!order.includes(e.stage)) order.push(e.stage);
    return order
      .map((st) => {
        const body = this.timeline.filter((e) => e.stage === st).map((e) => `${e.who}: ${e.text}`).join("\n");
        return `### ${st}\n${body || "(nothing)"}`;
      })
      .join("\n\n");
  }
}

// ---------- rules per level ----------
type StageRule = { stage: string; label: string; minWords: number };
type LevelRules = {
  graded: StageRule[]; // the parts where the student has to speak. minWords = fewest words that can count as "done"
  expectedWords: number; // about how many words a student normally says in the whole exam
  minTotalWords: number; // under this nothing can be judged
  partStages?: Record<string, string[]>; // score part -> the exam parts it is about (A1 has one score per part)
};

const RULES: Record<LevelCode, LevelRules> = {
  A1: {
    graded: [
      { stage: "TEIL1", label: "Teil 1", minWords: 10 },
      { stage: "TEIL2", label: "Teil 2", minWords: 8 },
      { stage: "TEIL3", label: "Teil 3", minWords: 6 },
    ],
    expectedWords: 70,
    minTotalWords: 12,
    partStages: { teil1: ["TEIL1"], teil2: ["TEIL2"], teil3: ["TEIL3"] },
  },
  A2: {
    graded: [
      { stage: "TEIL1", label: "Teil 1", minWords: 16 },
      { stage: "TEIL2", label: "Teil 2", minWords: 25 },
      { stage: "TEIL3", label: "Teil 3", minWords: 25 },
    ],
    expectedWords: 130,
    minTotalWords: 30,
  },
  B1: {
    graded: [
      { stage: "TEIL1", label: "Teil 1 (planen)", minWords: 45 },
      { stage: "TEIL2", label: "Teil 2 (Präsentation)", minWords: 90 },
      { stage: "TEIL3", label: "Teil 3 (Fragen)", minWords: 20 },
      { stage: "TEIL3B", label: "Teil 3 (Feedback)", minWords: 20 },
    ],
    expectedWords: 300,
    minTotalWords: 70,
  },
  B2: {
    graded: [
      { stage: "USER_PRESENTATION", label: "Teil 1 (Präsentation)", minWords: 100 },
      { stage: "USER_QA", label: "Teil 1 (Fragen beantworten)", minWords: 25 },
      { stage: "PARTNER_QA", label: "Teil 1 (Frage stellen)", minWords: 10 },
      { stage: "DEBATE", label: "Teil 2 (Diskussion)", minWords: 80 },
    ],
    expectedWords: 380,
    minTotalWords: 90,
  },
};

// ---------- measured facts ----------
const EN_WORDS = new Set(
  "the and is are was were i my me you your we it this that what where when why how with for have has do does not yes no please thank thanks hello hi okay ok can could would should but because very like want need name from live work study speak english".split(" ")
);
const SUBORDINATORS = new Set(["weil", "dass", "daß", "obwohl", "wenn", "ob", "damit", "während", "bevor", "nachdem", "falls", "sodass", "indem"]);
const CONNECTORS = new Set(["und", "aber", "oder", "denn", "deshalb", "deswegen", "trotzdem", "außerdem", "ausserdem", "dann", "also", "zuerst", "danach", "schließlich", "einerseits", "andererseits", "zum", "erstens", "zweitens", "jedoch", "dagegen", "allerdings"]);
const PAST = new Set(["war", "waren", "hatte", "hatten", "habe", "hast", "hat", "haben", "bin", "bist", "ist", "sind", "wurde", "wurden", "gemacht", "gegangen", "gewesen", "gesehen", "gefahren"]);
const KONJ2 = new Set(["würde", "würden", "würdest", "hätte", "hätten", "wäre", "wären", "könnte", "könnten", "möchte", "möchten", "sollte", "sollten"]);

export type StageFacts = { stage: string; label: string; words: number; turns: number; minWords: number; done: boolean; englishRatio: number };

export type Metrics = {
  totalWords: number;
  uniqueWords: number;
  lexicalVariety: number; // 0..1 (unique / total over the first 120 words, so long talks are not punished)
  avgUtteranceWords: number;
  secondsOfAudio: number;
  wordsPerMinute: number | null; // words per minute of recorded audio (only a rough sign of fluency)
  subordinateClauses: number;
  connectors: number;
  pastForms: number;
  konjunktiv2: number;
  englishRatio: number; // 0..1, share of the words that are plain English
  askedForEnglish: boolean;
  clarity: number | null; // 0..1 from the recognition confidence, a rough proxy for clear pronunciation
  unclearTurns: { stage: string; text: string }[]; // turns the recognizer was unsure about
  stages: StageFacts[];
  stagesDone: number;
  stagesRequired: number;
  coverage: number; // 0..1, words said compared to what is normal for this level
  expectedWords: number; // about how many words a student says in a whole exam of this level
};

export function measure(level: LevelCode, log: SpeechLog): Metrics {
  const rules = RULES[level];
  const all = wordsOf(log.studentText());
  const totalWords = all.length;
  const head = all.slice(0, 120);
  const lexicalVariety = head.length ? new Set(head).size / head.length : 0;

  let sub = 0, con = 0, past = 0, k2 = 0, en = 0;
  for (const w of all) {
    if (SUBORDINATORS.has(w)) sub++;
    if (CONNECTORS.has(w)) con++;
    if (PAST.has(w)) past++;
    if (KONJ2.has(w)) k2++;
    if (EN_WORDS.has(w)) en++;
  }
  const englishRatio = totalWords ? en / totalWords : 0;

  const seconds = log.utterances.reduce((a, u) => a + u.seconds, 0);
  const withLp = log.utterances.filter((u) => u.logprob !== null && u.words >= 2);
  const lpWords = withLp.reduce((a, u) => a + u.words, 0);
  const lpMean = lpWords ? withLp.reduce((a, u) => a + (u.logprob as number) * u.words, 0) / lpWords : null;
  const clarity = lpMean === null ? null : Math.max(0, Math.min(1, Math.exp(lpMean)));
  const unclearTurns = withLp
    .filter((u) => (u.logprob as number) < -0.75 && u.words >= 3)
    .slice(0, 6)
    .map((u) => ({ stage: u.stage, text: u.text }));

  const stages: StageFacts[] = rules.graded.map((r) => {
    const us = log.utterances.filter((u) => u.stage === r.stage);
    const text = us.map((u) => u.text).join(" ");
    const ws = wordsOf(text);
    const enCount = ws.filter((w) => EN_WORDS.has(w)).length;
    const englishRatioStage = ws.length ? enCount / ws.length : 0;
    // a part counts as done only with enough words and not mostly in English
    const done = ws.length >= r.minWords && englishRatioStage < 0.3;
    return { stage: r.stage, label: r.label, words: ws.length, turns: us.length, minWords: r.minWords, done, englishRatio: englishRatioStage };
  });

  return {
    totalWords,
    uniqueWords: new Set(all).size,
    lexicalVariety,
    avgUtteranceWords: log.utterances.length ? totalWords / log.utterances.length : 0,
    secondsOfAudio: Math.round(seconds),
    wordsPerMinute: seconds >= 20 ? Math.round((totalWords / seconds) * 60) : null,
    subordinateClauses: sub,
    connectors: con,
    pastForms: past,
    konjunktiv2: k2,
    englishRatio,
    askedForEnglish: log.askedForEnglish,
    clarity,
    unclearTurns,
    stages,
    stagesDone: stages.filter((s) => s.done).length,
    stagesRequired: stages.length,
    coverage: Math.min(1, totalWords / rules.expectedWords),
    expectedWords: rules.expectedWords,
  };
}

export const minTotalWords = (level: LevelCode): number => RULES[level].minTotalWords;
export const partStages = (level: LevelCode): Record<string, string[]> | undefined => RULES[level].partStages;

// ---------- hard limits on the points ----------
// Returns for every score part the most points it may get, and the reason (shown in the report).
export function caps(
  level: LevelCode,
  m: Metrics,
  parts: { key: string; max: number }[]
): Record<string, { max: number; why: string } | undefined> {
  const out: Record<string, { max: number; why: string } | undefined> = {};
  const ps = RULES[level].partStages;

  for (const p of parts) {
    let limit = p.max;
    let why = "";
    const lower = (v: number, reason: string) => {
      if (v < limit) {
        limit = v;
        why = reason;
      }
    };

    const key = p.key.toLowerCase();
    const isTask = key === "task" || key.startsWith("teil");
    const isPron = key.includes("pron");

    if (ps && ps[p.key]) {
      // one part of the exam: look at that part only
      const sf = m.stages.filter((s) => ps[p.key]!.includes(s.stage));
      const words = sf.reduce((a, s) => a + s.words, 0);
      const need = sf.reduce((a, s) => a + s.minWords, 0);
      if (sf.every((s) => !s.done)) lower(Math.floor((p.max * Math.min(1, words / Math.max(1, need))) / 2), `only ${words} words in this part (about ${need} are needed to count it as done)`);
      else if (words < need * 1.5) lower(p.max * 0.85, "short answers in this part");
    } else if (isTask) {
      const frac = m.stagesDone / Math.max(1, m.stagesRequired);
      if (frac < 1) {
        const missing = m.stages.filter((s) => !s.done).map((s) => `${s.label} (${s.words}/${s.minWords} words)`).join(", ");
        lower(Math.floor(p.max * frac), `not all tasks were done: ${missing}`);
      }
    } else {
      // language, vocabulary, structures, interaction, pronunciation: the student must have said enough to show them
      if (m.coverage < 1) lower(Math.floor(p.max * Math.max(0, m.coverage)), `only about ${Math.round(m.coverage * 100)}% of the usual amount of speech`);
    }

    if (isPron && m.clarity !== null) {
      const c = m.clarity;
      const f = c >= 0.72 ? 1 : c >= 0.6 ? 0.8 : c >= 0.45 ? 0.6 : 0.4;
      if (f < 1) lower(Math.floor(p.max * f), "the speech recognizer was often unsure what was said, which usually means unclear pronunciation");
    }

    // English instead of German
    if (m.englishRatio > 0.25 || m.askedForEnglish) {
      const f = m.englishRatio > 0.5 ? 0.3 : 0.7;
      if (!isPron) lower(Math.floor(p.max * f), "a lot of English was used in a German exam");
    }

    out[p.key] = limit < p.max ? { max: limit, why } : undefined;
  }
  return out;
}