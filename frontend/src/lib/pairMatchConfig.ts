export interface PairMatchLevelSpec {
  level: 1 | 2 | 3 | 4 | 5;
  cols: number;
  rows: number;
  pairs: number;
  targetMoves: number;
}

export const PAIR_MATCH_LEVELS: readonly PairMatchLevelSpec[] = [
  { level: 1, cols: 2, rows: 2, pairs: 2, targetMoves: 2 },
  { level: 2, cols: 3, rows: 2, pairs: 3, targetMoves: 4 },
  { level: 3, cols: 4, rows: 2, pairs: 4, targetMoves: 6 },
  { level: 4, cols: 4, rows: 3, pairs: 6, targetMoves: 9 },
  { level: 5, cols: 4, rows: 4, pairs: 8, targetMoves: 12 },
];

export const PAIR_MATCH_TOTAL_PAIRS = 23;
export const PAIR_MATCH_TIME_LIMIT_SECONDS = 60;

export interface LevelScoreBreakdown {
  level: number;
  pairs: number;
  targetMoves: number;
  moves: number;
  elapsedSeconds: number;
  timedOut: boolean;
  matchXp: number;
  speedBonus: number;
  movesBonus: number;
  levelXp: number;
}

/**
 * Computes authoritative XP/score breakdown for one completed Pair Match level.
 * Any level finishing past 60s (`timedOut || elapsedSeconds > 60`) awards 0 XP.
 */
export function computePairMatchLevelScore(
  spec: PairMatchLevelSpec,
  input: {
    pairs?: number;
    moves: number;
    elapsedSeconds: number;
    timedOut: boolean;
  }
): LevelScoreBreakdown {
  const actualPairs = Math.max(
    0,
    Math.min(spec.pairs, Math.round(input.pairs ?? spec.pairs))
  );
  const moves = Math.max(actualPairs, Math.round(input.moves || actualPairs));
  const elapsedSeconds = Math.max(0, Math.round(input.elapsedSeconds || 0));
  const isOvertime =
    Boolean(input.timedOut) || elapsedSeconds > PAIR_MATCH_TIME_LIMIT_SECONDS;

  if (isOvertime || actualPairs === 0) {
    return {
      level: spec.level,
      pairs: actualPairs,
      targetMoves: spec.targetMoves,
      moves,
      elapsedSeconds,
      timedOut: isOvertime,
      matchXp: 0,
      speedBonus: 0,
      movesBonus: 0,
      levelXp: 0,
    };
  }

  const clampedSec = Math.max(
    1,
    Math.min(PAIR_MATCH_TIME_LIMIT_SECONDS, elapsedSeconds)
  );
  const matchXp = actualPairs * 10;
  const speedBonus = (7 - Math.ceil(clampedSec / 10)) * 10;
  const movesBonus = moves <= spec.targetMoves ? 10 : 0;
  const levelXp = matchXp + speedBonus + movesBonus;

  return {
    level: spec.level,
    pairs: actualPairs,
    targetMoves: spec.targetMoves,
    moves,
    elapsedSeconds,
    timedOut: false,
    matchXp,
    speedBonus,
    movesBonus,
    levelXp,
  };
}
