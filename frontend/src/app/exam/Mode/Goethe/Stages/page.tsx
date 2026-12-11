"use client";

import StageSelect, { type StageLevel } from "../../_shared/StageSelect";

const BASE = "/exam/Mode/Goethe/Stages";

const LEVELS: StageLevel[] = [
  {
    code: "A1",
    href: `${BASE}/A1`,
    name: "Start Deutsch 1",
    description: "First steps in German: introduce yourself, ask simple questions and make polite requests.",
    meta: ["Beginner level", "3 speaking parts", "About 15 minutes"],
    ready: true,
  },
  {
    code: "A2",
    href: `${BASE}/A2`,
    name: "Goethe-Zertifikat A2",
    description: "Everyday situations: talk about daily life, plans and short personal topics.",
    meta: ["Elementary level", "Coming next", "Format to be added"],
    ready: false,
  },
  {
    code: "B1",
    href: `${BASE}/B1`,
    name: "Goethe-Zertifikat B1",
    description: "Pair exam: present a topic, share opinions and plan something together with a partner.",
    meta: ["Intermediate level", "Pair speaking exam", "About 15 minutes"],
    ready: false,
  },
  {
    code: "B2",
    href: `${BASE}/B2`,
    name: "Goethe-Zertifikat B2",
    description: "Full 8-stage live simulation with presentation, Q&A and a debate with AI partner Josh.",
    meta: ["Upper intermediate level", "8 exam stages", "About 25 minutes"],
    ready: true,
  },
];

export default function GoetheStagesPage() {
  return <StageSelect boardName="Goethe" backHref="/exam/Mode" backLabel="Back to exam boards" levels={LEVELS} />;
}
