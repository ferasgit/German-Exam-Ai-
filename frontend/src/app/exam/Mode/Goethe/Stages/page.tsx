"use client";

import StageSelect, { type StageLevel } from "../../_shared/StageSelect";

const BASE = "/exam/Mode/Goethe/Stages";

// A2 and B1 pages are not built yet, so their href is "/" for now.
// When a page is ready, change it, for example: href: `${BASE}/A2`
const LEVELS: StageLevel[] = [
  {
    code: "A1",
    href: `${BASE}/A1`,
    name: "Start Deutsch 1",
    description: "Introduce yourself, ask simple questions and make polite requests.",
    meta: ["Beginner", "3 parts", "15 min"],
  },
  {
    code: "A2",
    href: `${BASE}/A2`,
    name: "Goethe-Zertifikat A2",
    description: "Talk about daily life, plans and short everyday topics.",
    meta: ["Elementary", "Daily life"],
  },
  {
    code: "B1",
    href: `${BASE}/B1`,
    name: "Goethe-Zertifikat B1",
    description: "Present a topic, share opinions and plan something with a partner.",
    meta: ["Intermediate", "Pair exam", "15 min"],
  },
  {
    code: "B2",
    href: `${BASE}/B2`,
    name: "Goethe-Zertifikat B2",
    description: "Presentation, Q&A and a debate with AI partner Josh.",
    meta: ["Upper intermediate", "8 stages"],
  },
];

export default function GoetheStagesPage() {
  return <StageSelect boardName="Goethe" backHref="/exam/Mode" backLabel="Exam boards" levels={LEVELS} />;
}