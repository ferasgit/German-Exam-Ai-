import { Suspense } from "react";
import { notFound } from "next/navigation";
import { parseSkill } from "@/lib/practiceConfig";
import type { PracticeTeil } from "@/models/PracticeQuestion";
import PracticeTeilPreviewClient from "@/components/students/PracticeTeilPreviewClient";

function parseTeilParam(raw: string): PracticeTeil | null {
  const match = raw.toLowerCase().match(/^(?:teil-)?([123])$/);
  if (!match) return null;
  const num = Number(match[1]);
  return num === 1 || num === 2 || num === 3 ? num : null;
}

export default async function PracticeTeilPage({
  params,
}: {
  params: Promise<{ skill: string; teil: string }>;
}) {
  const { skill: rawSkill, teil: rawTeil } = await params;
  const skill = parseSkill(rawSkill);
  const teil = parseTeilParam(rawTeil);

  if (!skill || !teil) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="pr-skeleton">Loading Teil questions...</div>}>
      <PracticeTeilPreviewClient skill={skill} teil={teil} />
    </Suspense>
  );
}
