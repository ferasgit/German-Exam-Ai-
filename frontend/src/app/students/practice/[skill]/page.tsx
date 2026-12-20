import { Suspense } from "react";
import { notFound } from "next/navigation";
import { parseSkill } from "@/lib/practiceConfig";
import PracticeOverviewClient from "@/components/students/PracticeOverviewClient";

export default async function PracticeSkillOverviewPage({
  params,
}: {
  params: Promise<{ skill: string }>;
}) {
  const { skill: rawSkill } = await params;
  const skill = parseSkill(rawSkill);

  if (!skill) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="pr-skeleton">Loading section overview...</div>}>
      <PracticeOverviewClient skill={skill} />
    </Suspense>
  );
}
