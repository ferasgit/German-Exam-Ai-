import PracticeQuestion from "../models/PracticeQuestion";
import { ALL_PRACTICE_SEEDS } from "./practiceSeedData";

let seedInFlight: Promise<void> | null = null;

/**
 * Idempotently upserts all CEFR practice questions keyed by
 * (examBoard, level, skill, teil, order). Safe to call repeatedly.
 */
export async function upsertPracticeQuestions() {
  const ops = ALL_PRACTICE_SEEDS.map((q) => ({
    updateOne: {
      filter: {
        examBoard: q.examBoard,
        level: q.level,
        skill: q.skill,
        teil: q.teil,
        order: q.order,
      },
      update: { $set: q },
      upsert: true,
    },
  }));

  const result = await PracticeQuestion.bulkWrite(ops, { ordered: false });
  return {
    totalSeedCount: ALL_PRACTICE_SEEDS.length,
    upsertedCount: result.upsertedCount,
    modifiedCount: result.modifiedCount,
    matchedCount: result.matchedCount,
  };
}

/**
 * Auto-seeds the PracticeQuestion collection only when it is empty.
 * Assumes connectDB() has already been called by the caller.
 */
export async function ensurePracticeSeeded() {
  const existingCount = await PracticeQuestion.estimatedDocumentCount();
  if (existingCount > 0) return;

  if (!seedInFlight) {
    seedInFlight = upsertPracticeQuestions()
      .then(() => undefined)
      .finally(() => {
        seedInFlight = null;
      });
  }

  await seedInFlight;
}
