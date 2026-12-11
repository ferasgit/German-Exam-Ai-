"use client";

import StageSelect, { type StageLevel } from "../../_shared/StageSelect";

const BASE = "/exam/Mode/Telc/Stages";

// All telc levels are locked until their pages are built.
// To unlock one: create Telc/Stages/<LEVEL>/page.tsx, then set ready: true below.
const LEVELS: StageLevel[] = [
  {
    code: "A1",
    href: `${BASE}/A1`,
    name: "telc Deutsch A1",
    description: "Beginner level: introduce yourself and handle very simple everyday conversations.",
    meta: ["Beginner level", "Format to be added", "Telc oral exam"],
    ready: false,
  },
  {
    code: "A2",
    href: `${BASE}/A2`,
    name: "telc Deutsch A2",
    description: "Elementary level: talk about daily life, plans and short personal topics.",
    meta: ["Elementary level", "Format to be added", "Telc oral exam"],
    ready: false,
  },
  {
    code: "B1",
    href: `${BASE}/B1`,
    name: "telc Deutsch B1",
    description: "Intermediate level: take part in a pair exam with a partner and the examiners.",
    meta: ["Intermediate level", "Pair speaking exam", "Format to be added"],
    ready: false,
  },
  {
    code: "B2",
    href: `${BASE}/B2`,
    name: "telc Deutsch B2",
    description: "Upper intermediate level: present, discuss and argue a point of view.",
    meta: ["Upper intermediate level", "Pair speaking exam", "Format to be added"],
    ready: false,
  },
];

export default function TelcStagesPage() {
  return <StageSelect boardName="Telc" backHref="/exam/Mode" backLabel="Back to exam boards" levels={LEVELS} />;
}
