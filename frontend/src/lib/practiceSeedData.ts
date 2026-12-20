import { LESEN_SEEDS, type PracticeQuestionSeed } from "./practiceSeedLesen";
import { HOEREN_SEEDS } from "./practiceSeedHoeren";
import { SCHREIBEN_SEEDS } from "./practiceSeedSchreiben";
import { SPRECHEN_SEEDS } from "./practiceSeedSprechen";

export type { PracticeQuestionSeed };

export const ALL_PRACTICE_SEEDS: PracticeQuestionSeed[] = [
  ...LESEN_SEEDS,
  ...HOEREN_SEEDS,
  ...SCHREIBEN_SEEDS,
  ...SPRECHEN_SEEDS,
];
