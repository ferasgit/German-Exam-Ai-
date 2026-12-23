import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
  PracticeTeil,
} from "../models/PracticeQuestion";

export const VALID_BOARDS: readonly ExamBoard[] = ["telc", "goethe"];
export const VALID_LEVELS: readonly CefrLevel[] = ["A1", "A2", "B1", "B2"];
export const VALID_SKILLS: readonly PracticeSkill[] = [
  "hoeren",
  "lesen",
  "schreiben",
  "sprechen",
];

export interface TeilMeta {
  teil: PracticeTeil;
  title: string;
  subtitle: string;
  goal: string;
  rules: string[];
  questionTypeLabel: string;
  badgeColor: "blue" | "cyan" | "emerald" | "amber" | "violet";
}

export interface SkillSectionMeta {
  skill: PracticeSkill;
  germanTitle: string;
  englishTitle: string;
  displayTitle: string;
  description: string;
  durationApprox: string;
  teile: TeilMeta[];
}

export const SKILL_SWITCHER_META: {
  skill: PracticeSkill;
  germanTitle: string;
  englishTitle: string;
  accent: "emerald" | "blue" | "amber" | "violet";
}[] = [
  { skill: "hoeren", germanTitle: "Hören", englishTitle: "Listening", accent: "emerald" },
  { skill: "lesen", germanTitle: "Lesen", englishTitle: "Reading", accent: "blue" },
  { skill: "schreiben", germanTitle: "Schreiben", englishTitle: "Writing", accent: "amber" },
  { skill: "sprechen", germanTitle: "Sprechen", englishTitle: "Speaking", accent: "violet" },
];

export function parseBoard(value: string | null | undefined): ExamBoard {
  const lower = (value || "").toLowerCase();
  return lower === "goethe" ? "goethe" : "telc";
}

export function parseLevel(
  value: string | null | undefined,
  fallback: CefrLevel = "B1"
): CefrLevel {
  const upper = (value || "").toUpperCase();
  if (VALID_LEVELS.includes(upper as CefrLevel)) {
    return upper as CefrLevel;
  }
  return fallback;
}

export function parseSkill(value: string | null | undefined): PracticeSkill | null {
  const lower = (value || "").toLowerCase();
  if (VALID_SKILLS.includes(lower as PracticeSkill)) {
    return lower as PracticeSkill;
  }
  return null;
}

const DURATION_BY_BOARD_LEVEL: Record<
  ExamBoard,
  Record<CefrLevel, Record<PracticeSkill, string>>
> = {
  telc: {
    A1: {
      lesen: "25 mins approx",
      hoeren: "20 mins approx",
      schreiben: "20 mins approx",
      sprechen: "15 mins approx",
    },
    A2: {
      lesen: "30 mins approx",
      hoeren: "20 mins approx",
      schreiben: "30 mins approx",
      sprechen: "15 mins approx",
    },
    B1: {
      lesen: "45 mins approx",
      hoeren: "25 mins approx",
      schreiben: "30 mins approx",
      sprechen: "15 mins approx",
    },
    B2: {
      lesen: "50 mins approx",
      hoeren: "25 mins approx",
      schreiben: "30 mins approx",
      sprechen: "16 mins approx",
    },
  },
  goethe: {
    A1: {
      lesen: "25 mins approx",
      hoeren: "20 mins approx",
      schreiben: "20 mins approx",
      sprechen: "15 mins approx",
    },
    A2: {
      lesen: "30 mins approx",
      hoeren: "30 mins approx",
      schreiben: "30 mins approx",
      sprechen: "15 mins approx",
    },
    B1: {
      lesen: "65 mins approx",
      hoeren: "40 mins approx",
      schreiben: "60 mins approx",
      sprechen: "15 mins approx",
    },
    B2: {
      lesen: "65 mins approx",
      hoeren: "40 mins approx",
      schreiben: "75 mins approx",
      sprechen: "15 mins approx",
    },
  },
};

export function getSectionMetadata(
  board: ExamBoard,
  level: CefrLevel,
  skill: PracticeSkill
): SkillSectionMeta {
  const boardLabel = board === "goethe" ? "Goethe-Zertifikat" : "telc Deutsch";
  const durationApprox = DURATION_BY_BOARD_LEVEL[board][level][skill];

  switch (skill) {
    case "lesen":
      return {
        skill: "lesen",
        germanTitle: "Lesen",
        englishTitle: "Reading",
        displayTitle: "Lesen · Reading",
        description: `Build reading speed and precision for the ${boardLabel} ${level} module. Practise scanning everyday messages, matching situations to notices or advertisements, and verifying specific details.`,
        durationApprox,
        teile: [
          {
            teil: 1,
            title: "Teil 1",
            subtitle: "Informal Text Comprehension",
            goal: "Verify statements against short emails, notes, and personal posts.",
            rules: [
              "Read each short message or everyday text carefully.",
              "Check dates, times, locations, and sender intent.",
              "Decide whether the statement is Richtig (True) or Falsch (False).",
            ],
            questionTypeLabel: "True / False · Richtig / Falsch",
            badgeColor: "blue",
          },
          {
            teil: 2,
            title: "Teil 2",
            subtitle: "Situation-Based Text & Ad Selection",
            goal: "Match specific personal needs with the right notice, website, or classified ad.",
            rules: [
              "Identify the key requirement in the scenario (time, budget, qualification, or location).",
              "Compare the three candidate notices carefully for exclusions or conditions.",
              "Select the single best match that satisfies every detail.",
            ],
            questionTypeLabel: "Multiple Choice · Situation Match",
            badgeColor: "cyan",
          },
          {
            teil: 3,
            title: "Teil 3",
            subtitle: "Signs, Notices & Detailed Comprehension",
            goal: "Interpret public signs, workplace policies, and detailed informational notices.",
            rules: [
              "Read official signs, clinic notices, and service announcements word for word.",
              "Pay close attention to modal verbs (müssen, dürfen, sollen) and negations.",
              "Verify whether the statement accurately reflects the notice.",
            ],
            questionTypeLabel: "Detailed Comprehension",
            badgeColor: "emerald",
          },
        ],
      };

    case "hoeren":
      return {
        skill: "hoeren",
        germanTitle: "Hören",
        englishTitle: "Listening",
        displayTitle: "Hören · Listening",
        description: `Train active listening under authentic ${boardLabel} ${level} playback rules. Distinguish key figures, times, and instructions across everyday conversations, public announcements, and voicemail messages.`,
        durationApprox,
        teile: [
          {
            teil: 1,
            title: "Teil 1",
            subtitle: "Audio-Text & Situation Matching",
            goal: "Capture everyday facts from short dialogues and match the correct detail.",
            rules: [
              "Audio plays twice so you can confirm numbers, prices, and locations.",
              "Listen for corrections or changes of plan near the end of the clip.",
              "Select the matching option (a, b, or c).",
            ],
            questionTypeLabel: "Played Twice · Multiple Choice",
            badgeColor: "emerald",
          },
          {
            teil: 2,
            title: "Teil 2",
            subtitle: "Short Public Announcements (Durchsagen)",
            goal: "Catch critical announcements in stations, stores, hospitals, and airports on first listen.",
            rules: [
              "Audio plays ONCE only — read the statement before pressing play.",
              "Focus on platform numbers, times, closures, and action instructions.",
              "Mark whether the statement is Richtig (True) or Falsch (False).",
            ],
            questionTypeLabel: "Played ONCE · Richtig / Falsch",
            badgeColor: "amber",
          },
          {
            teil: 3,
            title: "Teil 3",
            subtitle: "Voicemail Messages (Anrufbeantworter)",
            goal: "Extract callback numbers, rescheduled appointments, and caller requests.",
            rules: [
              "Audio plays twice to verify names, times, and reasons.",
              "Note any rescheduled weekdays or alternative locations.",
              "Choose the single accurate summary option (a, b, or c).",
            ],
            questionTypeLabel: "Played Twice · Multiple Choice a/b/c",
            badgeColor: "cyan",
          },
        ],
      };

    case "schreiben":
      return {
        skill: "schreiben",
        germanTitle: "Schreiben",
        englishTitle: "Writing",
        displayTitle: "Schreiben · Writing",
        description: `Develop structured German writing for ${boardLabel} ${level}. Practise accurate form completion alongside informal, semi-formal, and formal correspondence guided by official Leitpunkte.`,
        durationApprox,
        teile: [
          {
            teil: 1,
            title: "Teil 1",
            subtitle: "Form-Filling Exercise",
            goal: "Transfer personal, travel, or clinical booking details accurately into official fields.",
            rules: [
              "Read the short prompt scenario to gather every required detail.",
              "Check spelling, dates, counts, and checkboxes before submitting.",
              "Leave no mandatory registration field incomplete.",
            ],
            questionTypeLabel: "Form Completion",
            badgeColor: "amber",
          },
          {
            teil: 2,
            title: "Teil 2",
            subtitle:
              level === "A1" || level === "A2"
                ? "Short Informal / Formal Message"
                : "Guided Letter / Opinion Essay (Leitpunkte)",
            goal:
              level === "A1" || level === "A2"
                ? "Write a clear short message addressing all three prompt points with proper greeting and closing."
                : "Compose a cohesive letter or argumentative response covering every required Leitpunkt.",
            rules: [
              "Address every bullet point (Leitpunkt) in logical paragraph order.",
              "Match salutation and sign-off to the register (du vs. Sie).",
              "Watch subordinate clause word order and modal verb placement.",
            ],
            questionTypeLabel:
              level === "A1" || level === "A2"
                ? "Guided Message · 3 Points"
                : "Guided Letter / Essay",
            badgeColor: "blue",
          },
        ],
      };

    case "sprechen":
      return {
        skill: "sprechen",
        germanTitle: "Sprechen",
        englishTitle: "Speaking",
        displayTitle: "Sprechen · Speaking",
        description: `Prepare for the oral interaction in ${boardLabel} ${level}. Practise structured self-introductions, collaborative planning, cue-card questioning, and polite everyday requests.`,
        durationApprox,
        teile: [
          {
            teil: 1,
            title: "Teil 1",
            subtitle: "Self Introduction & Gemeinsam Planen",
            goal: "Introduce yourself fluently and negotiate a joint plan using natural German connectors.",
            rules: [
              "Cover personal background, work/studies, languages, and goals clearly.",
              "Make concrete suggestions (Wir könnten..., Wie wäre es mit...?).",
              "Respond constructively to your partner's proposals.",
            ],
            questionTypeLabel: "Introduction & Joint Planning",
            badgeColor: "violet",
          },
          {
            teil: 2,
            title: "Teil 2",
            subtitle: "Topic & Picture Cue Cards (Q&A)",
            goal: "Formulate direct W-questions or Ja/Nein questions and give clear answers on a topic card.",
            rules: [
              "Use the cue word on the card to build a grammatically accurate question.",
              "Answer in full sentences with at least one concrete detail or reason.",
              "Keep register consistent (Sie in formal contexts, du in peer tasks).",
            ],
            questionTypeLabel: "Cue Card Q&A",
            badgeColor: "blue",
          },
          {
            teil: 3,
            title: "Teil 3",
            subtitle: "Framing Requests & Response Interaction",
            goal: "Make polite requests using Konjunktiv II / modals and respond appropriately to requests.",
            rules: [
              "Frame polite requests with Könnten Sie bitte...? or Würden Sie...?",
              "React naturally by accepting, clarifying, or offering a polite alternative.",
              "Confirm the final agreement clearly before closing.",
            ],
            questionTypeLabel: "Request & Interaction",
            badgeColor: "emerald",
          },
        ],
      };
  }
}
