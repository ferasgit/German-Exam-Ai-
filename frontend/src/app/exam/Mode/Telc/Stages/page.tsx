"use client";

import StageSelect, { type StageLevel } from "../../_shared/StageSelect";

// No telc pages are built yet, so every href is "/" for now.
// When a page is ready, change it, for example: href: "/exam/Mode/Telc/Stages/A1"
const LEVELS: StageLevel[] = [
  {
    code: "A1",
    href: "/exam/Mode/Telc/Stages/A1",
    name: "telc Deutsch A1",
    description: "Introduce yourself and handle very simple everyday conversations.",
    meta: ["Beginner"],
  },
  {
    code: "A2",
    href: "/exam/Mode/Telc/Stages/A2",
    name: "telc Deutsch A2",
    description: "Talk about daily life, plans and short everyday topics.",
    meta: ["Elementary"],
  },
  {
    code: "B1",
    href: "/exam/Mode/Telc/Stages/B1",
    name: "telc Deutsch B1",
    description: "Take part in a speaking exam with a partner and the examiners.",
    meta: ["Intermediate"],
  },
  {
    code: "B2",
    href: "/exam/Mode/Telc/Stages/B2",
    name: "telc Deutsch B2",
    description: "Present, discuss and argue a point of view.",
    meta: ["Upper intermediate"],
  },
];

export default function TelcStagesPage() {
  return <StageSelect boardName="Telc" backHref="/exam/Mode" backLabel="Exam boards" levels={LEVELS} />;
}