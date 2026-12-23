"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PAIR_MATCH_LEVELS,
  PAIR_MATCH_TIME_LIMIT_SECONDS,
  computePairMatchLevelScore,
  type LevelScoreBreakdown,
} from "@/lib/pairMatchConfig";
import type { IActivityMistake } from "@/models/ActivityAttempt";
import "../Activity.css";

interface PairMatchWordItem {
  id: string;
  word: string;
  article: "der" | "die" | "das" | null;
  english: string;
  level: string;
  category: string;
}

interface PairMatchLevelPayload {
  level: number;
  cols: number;
  rows: number;
  pairs: number;
  targetMoves: number;
  words: PairMatchWordItem[];
}

interface PairMatchApiPayload {
  weekKey: string;
  resetsAt: string;
  weeklyCompleted: boolean;
  highScore: number;
  bestTimeSeconds: number | null;
  totalPairs: number;
  levels: PairMatchLevelPayload[];
}

interface PairMatchSubmitResponse {
  attemptId: string;
  weekKey: string;
  score: number;
  totalPairs: number;
  totalMoves: number;
  totalTimeSeconds: number;
  accuracy: number;
  xpAwarded: number;
  isReplay: boolean;
  highScore: number;
  isNewHighScore: boolean;
  levelResults: LevelScoreBreakdown[];
  mistakes: IActivityMistake[];
  resetsAt: string;
}

interface PairTile {
  uid: string;
  wordId: string;
  kind: "de" | "en";
  word: string;
  article: "der" | "die" | "das" | null;
  english: string;
}

type GamePhase =
  | "gate"
  | "playing"
  | "transition"
  | "submitting"
  | "results";

function buildShuffledTiles(words: PairMatchWordItem[]): PairTile[] {
  const tiles: PairTile[] = [];
  for (const w of words) {
    tiles.push({
      uid: `${w.id}-de`,
      wordId: w.id,
      kind: "de",
      word: w.word,
      article: w.article,
      english: w.english,
    });
    tiles.push({
      uid: `${w.id}-en`,
      wordId: w.id,
      kind: "en",
      word: w.word,
      article: w.article,
      english: w.english,
    });
  }

  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatResetCountdown(resetsAtIso: string | undefined, nowMs: number): string {
  if (!resetsAtIso) return "Monday";
  const targetMs = new Date(resetsAtIso).getTime();
  if (Number.isNaN(targetMs)) return "Monday";
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h ${mins}m`;
}

export default function PairMatchPage() {
  const router = useRouter();
  const [payload, setPayload] = useState<PairMatchApiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [phase, setPhase] = useState<GamePhase>("gate");
  const [levelIdx, setLevelIdx] = useState(0);
  const [tiles, setTiles] = useState<PairTile[]>([]);
  const [openUids, setOpenUids] = useState<string[]>([]);
  const [matchedWordIds, setMatchedWordIds] = useState<string[]>([]);
  const [mismatchUids, setMismatchUids] = useState<string[]>([]);
  const [lockBoard, setLockBoard] = useState(false);

  const [moves, setMoves] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PAIR_MATCH_TIME_LIMIT_SECONDS);
  const [timedOut, setTimedOut] = useState(false);
  const [runScore, setRunScore] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [submitResult, setSubmitResult] =
    useState<PairMatchSubmitResponse | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const elapsedSecondsRef = useRef<number>(1);
  const levelResultsRef = useRef<LevelScoreBreakdown[]>([]);
  const missedWordIdsRef = useRef<Set<string>>(new Set());
  const mismatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (mismatchTimerRef.current) {
      clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/activity/pair-match", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login/student");
          return;
        }
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(json.error || "Failed to load weekly Pair Match.");
          return;
        }
        const data = json as PairMatchApiPayload;
        setPayload(data);
        if (data.levels.length > 0) {
          setTiles(buildShuffledTiles(data.levels[0].words));
        }
      })
      .catch(() => {
        if (active) setError("Unable to reach Pair Match service.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  // Countdown tick while active in a level
  useEffect(() => {
    if (phase !== "playing") return;
    const startMs = Date.now();
    elapsedSecondsRef.current = 1;
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startMs) / 1000);
      elapsedSecondsRef.current = Math.max(1, elapsed);
      const remaining = PAIR_MATCH_TIME_LIMIT_SECONDS - elapsed;
      if (remaining <= 0) {
        setSecondsLeft(0);
        setTimedOut(true);
      } else {
        setSecondsLeft(remaining);
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase]);

  const currentLevel = payload?.levels[levelIdx] ?? null;

  const beginLevel = useCallback(
    (idx: number, sourceLevels: PairMatchLevelPayload[]) => {
      clearTimers();
      const target = sourceLevels[idx];
      if (!target) return;
      setLevelIdx(idx);
      setTiles(buildShuffledTiles(target.words));
      setOpenUids([]);
      setMatchedWordIds([]);
      setMismatchUids([]);
      setLockBoard(false);
      setMoves(0);
      setSecondsLeft(PAIR_MATCH_TIME_LIMIT_SECONDS);
      setTimedOut(false);
      setToastMsg(null);
      elapsedSecondsRef.current = 1;
      setPhase("playing");
    },
    [clearTimers]
  );

  function handleStartGame() {
    if (!payload || payload.levels.length === 0) return;
    levelResultsRef.current = [];
    missedWordIdsRef.current = new Set();
    setRunScore(0);
    setSubmitResult(null);
    beginLevel(0, payload.levels);
  }

  async function submitCompletedRun(
    weekKey: string,
    results: LevelScoreBreakdown[],
    missedIds: string[]
  ) {
    setPhase("submitting");
    setError(null);
    try {
      const res = await fetch("/api/activity/pair-match/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekKey,
          levelResults: results.map((r) => ({
            level: r.level,
            pairs: r.pairs,
            moves: r.moves,
            elapsedSeconds: r.elapsedSeconds,
            timedOut: r.timedOut,
          })),
          missedWordIds: missedIds,
        }),
      });
      if (res.status === 401) {
        router.push("/login/student");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save Pair Match run.");
        setPhase("results");
        return;
      }
      const summary = data as PairMatchSubmitResponse;
      setSubmitResult(summary);
      setPayload((prev) =>
        prev
          ? {
              ...prev,
              weeklyCompleted: true,
              highScore: Math.max(prev.highScore, summary.highScore),
            }
          : prev
      );
      setPhase("results");
    } catch {
      setError("Unable to submit Pair Match run.");
      setPhase("results");
    }
  }

  function handleTileClick(tile: PairTile) {
    if (!payload || !currentLevel) return;
    if (phase !== "playing" || lockBoard) return;
    if (matchedWordIds.includes(tile.wordId)) return;
    if (openUids.includes(tile.uid)) return;

    if (openUids.length === 0) {
      setOpenUids([tile.uid]);
      return;
    }

    const firstUid = openUids[0];
    const firstTile = tiles.find((t) => t.uid === firstUid);
    if (!firstTile) return;

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setOpenUids([firstTile.uid, tile.uid]);

    if (firstTile.wordId === tile.wordId && firstTile.uid !== tile.uid) {
      const nextMatched = [...matchedWordIds, tile.wordId];
      setMatchedWordIds(nextMatched);
      setOpenUids([]);

      const spec =
        PAIR_MATCH_LEVELS.find((s) => s.level === currentLevel.level) ??
        PAIR_MATCH_LEVELS[0];

      if (nextMatched.length < currentLevel.pairs) {
        if (!timedOut) {
          setRunScore((prev) => prev + 10);
        }
        return;
      }

      // Level cleared! Compute authoritative level breakdown
      const elapsedSeconds = Math.max(1, elapsedSecondsRef.current);
      const isOvertime =
        timedOut || elapsedSeconds > PAIR_MATCH_TIME_LIMIT_SECONDS;

      const breakdown = computePairMatchLevelScore(spec, {
        pairs: currentLevel.pairs,
        moves: nextMoves,
        elapsedSeconds,
        timedOut: isOvertime,
      });

      const updatedResults = [...levelResultsRef.current, breakdown];
      levelResultsRef.current = updatedResults;
      const updatedRunScore = updatedResults.reduce(
        (sum, r) => sum + r.levelXp,
        0
      );
      setRunScore(updatedRunScore);

      if (levelIdx < payload.levels.length - 1) {
        const nextIdx = levelIdx + 1;
        setPhase("transition");
        setToastMsg(
          breakdown.timedOut
            ? `Level ${currentLevel.level} Complete! Overtime · +0 XP · Loading Level ${nextIdx + 1}...`
            : `Level ${currentLevel.level} Complete! +${breakdown.levelXp} XP · Loading Level ${nextIdx + 1}...`
        );
        transitionTimerRef.current = setTimeout(() => {
          beginLevel(nextIdx, payload.levels);
        }, 1500);
      } else {
        void submitCompletedRun(
          payload.weekKey,
          updatedResults,
          Array.from(missedWordIdsRef.current)
        );
      }
      return;
    }

    // Mismatch: flash rose red briefly, log both words, then flip closed
    setLockBoard(true);
    setMismatchUids([firstTile.uid, tile.uid]);
    missedWordIdsRef.current.add(firstTile.wordId);
    missedWordIdsRef.current.add(tile.wordId);

    mismatchTimerRef.current = setTimeout(() => {
      setMismatchUids([]);
      setOpenUids([]);
      setLockBoard(false);
    }, 700);
  }

  const displayedHighScore = useMemo(() => {
    const base = payload?.highScore ?? 0;
    return Math.max(base, runScore);
  }, [payload?.highScore, runScore]);

  const countdownText = formatResetCountdown(
    submitResult?.resetsAt || payload?.resetsAt,
    nowMs
  );

  return (
    <main className="activity-shell">
      <section className="a-main">
        <header className="a-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button
              type="button"
              className="a-back-btn"
              style={{ marginBottom: 0 }}
              onClick={() => router.push("/students/Activity")}
            >
              &larr; Back to Overview
            </button>
            <div>
              <span className="a-eyebrow">
                Activity Space {payload?.weekKey ? `· ${payload.weekKey}` : ""}
              </span>
              <div className="a-top-title">Pair Match</div>
            </div>
          </div>

          {payload?.weeklyCompleted && (
            <span className="a-weekly-pill done">
              Weekly Completed · Replay (+0 XP)
            </span>
          )}
        </header>

        <div className="a-content">
          <div className="a-pm-shell">
            {loading ? (
              <div className="a-empty">Loading weekly Pair Match challenge...</div>
            ) : error ? (
              <div className="a-empty" style={{ display: "grid", gap: 14, justifyItems: "center" }}>
                <span>{error}</span>
                <button
                  type="button"
                  className="a-secondary-btn"
                  onClick={() => router.push("/students/Activity")}
                >
                  &larr; Back to Overview
                </button>
              </div>
            ) : !payload || payload.levels.length === 0 ? (
              <div className="a-empty">
                No dictionary words found for Pair Match yet. Run `npm run dict:seed` inside `frontend/` first.
              </div>
            ) : phase === "results" && submitResult ? (
              /* ==================== FINAL RESULTS SCREEN ==================== */
              <div className="a-sprint-card">
                <div className="a-sprint-card-head">
                  <div>
                    <span className="a-eyebrow">
                      {submitResult.isReplay
                        ? `Weekly Replay · ${submitResult.weekKey}`
                        : `Pair Match Complete · ${submitResult.weekKey}`}
                    </span>
                    <h2 style={{ margin: "6px 0 0", fontSize: 24, fontWeight: 900 }}>
                      All 5 Grids Cleared!
                    </h2>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {submitResult.isNewHighScore && (
                      <span className="a-pm-high-badge">★ New High Score!</span>
                    )}
                    <span className="a-weekly-pill done">
                      Fresh batch in {countdownText}
                    </span>
                  </div>
                </div>

                <div className="a-results-kpis">
                  <div className="a-results-kpi">
                    <strong className="accent">
                      {submitResult.isReplay
                        ? "+0 XP"
                        : `+${submitResult.xpAwarded} XP`}
                    </strong>
                    <span>
                      {submitResult.isReplay ? "Replay Mode" : "XP Earned"}
                    </span>
                  </div>
                  <div className="a-results-kpi">
                    <strong className="accent">{submitResult.score}</strong>
                    <span>Total Score</span>
                  </div>
                  <div className="a-results-kpi">
                    <strong>{formatTimer(submitResult.totalTimeSeconds)}</strong>
                    <span>Total Time</span>
                  </div>
                  <div className="a-results-kpi">
                    <strong>
                      {submitResult.totalMoves} ({submitResult.accuracy}%)
                    </strong>
                    <span>Moves · Accuracy</span>
                  </div>
                </div>

                {/* Level 1-5 Breakdown Table */}
                <div className="a-mistakes-box">
                  <span className="a-eyebrow">Level 1–5 Breakdown</span>
                  <table className="a-pm-table">
                    <thead>
                      <tr>
                        <th>Level</th>
                        <th>Pairs</th>
                        <th>Time</th>
                        <th>Moves</th>
                        <th>XP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submitResult.levelResults.map((lvl) => (
                        <tr key={lvl.level}>
                          <td>Level {lvl.level}</td>
                          <td>{lvl.pairs}</td>
                          <td>{formatTimer(lvl.elapsedSeconds)}</td>
                          <td>
                            {lvl.moves} / {lvl.targetMoves}
                          </td>
                          <td
                            style={{
                              fontWeight: 800,
                              color: lvl.timedOut
                                ? "#fbbf24"
                                : "var(--accent-bright)",
                            }}
                          >
                            {lvl.timedOut ? "Overtime · 0 XP" : `+${lvl.levelXp} XP`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Missed Words */}
                <div className="a-mistakes-box">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <span className="a-eyebrow">
                      Missed Words ({submitResult.mistakes.length})
                    </span>
                    {submitResult.mistakes.length > 0 && (
                      <span style={{ fontSize: 11.5, color: "var(--accent-bright)" }}>
                        Saved to Flashcards &rarr; Pair Match Mistakes
                      </span>
                    )}
                  </div>

                  {submitResult.mistakes.length === 0 ? (
                    <div
                      style={{
                        fontSize: 13,
                        color: "var(--accent-bright)",
                        fontWeight: 600,
                        padding: "6px 0",
                      }}
                    >
                      ✓ Flawless memory! No mismatched words.
                    </div>
                  ) : (
                    <div className="a-mistakes-scroll">
                      {submitResult.mistakes.map((m, idx) => (
                        <div className="a-mistake-card" key={`${m.questionId}-${idx}`}>
                          <div className="a-mistake-sent">{m.sentence}</div>
                          <div className="a-mistake-diff">
                            <span className="a-mistake-right">
                              English: {m.correctAnswer}
                            </span>
                            <span className="a-mistake-en">{m.topic}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="a-results-actions">
                  <button
                    type="button"
                    className="a-secondary-btn"
                    onClick={() => router.push("/students/Activity")}
                  >
                    &larr; Back to Overview
                  </button>

                  <button
                    type="button"
                    className="a-primary-btn"
                    onClick={handleStartGame}
                  >
                    Play Again (+0 XP on weekly replay) &rarr;
                  </button>
                </div>
              </div>
            ) : currentLevel ? (
              /* ==================== ACTIVE HUD + MATCH BOARD ==================== */
              <>
                <div className="a-pm-hud">
                  <div className="a-pm-stat">
                    <span className="a-pm-stat-label">Level</span>
                    <span className="a-pm-stat-val">
                      {currentLevel.level} / {payload.levels.length}
                    </span>
                  </div>

                  <div className="a-pm-stat">
                    <span className="a-pm-stat-label">Score</span>
                    <span className="a-pm-stat-val accent">{runScore}</span>
                  </div>

                  <div className="a-pm-stat">
                    <span className="a-pm-stat-label">High Score</span>
                    <span className="a-pm-stat-val">{displayedHighScore}</span>
                  </div>

                  <div className={`a-pm-stat ${timedOut ? "overtime" : ""}`}>
                    <span className="a-pm-stat-label">Timer</span>
                    <span className="a-pm-stat-val">
                      {timedOut ? "Overtime · 0 XP" : formatTimer(secondsLeft)}
                    </span>
                  </div>

                  <div className="a-pm-stat">
                    <span className="a-pm-stat-label">Moves</span>
                    <span className="a-pm-stat-val">
                      {moves} / {currentLevel.targetMoves}
                    </span>
                  </div>

                  <div className="a-pm-stat">
                    <span className="a-pm-stat-label">Pairs</span>
                    <span className="a-pm-stat-val accent">
                      {matchedWordIds.length} / {currentLevel.pairs}
                    </span>
                  </div>
                </div>

                {toastMsg && <div className="a-pm-toast">{toastMsg}</div>}
                {phase === "submitting" && (
                  <div className="a-pm-toast">Grading your 5-level Pair Match run...</div>
                )}

                <div className="a-pm-board-wrap">
                  {phase === "gate" && (
                    <div className="a-pm-overlay">
                      <span className="a-eyebrow">Weekly 23-Word Memory Grid</span>
                      <h2>Ready for Level 1?</h2>
                      <p>
                        60s timer · +10 XP/pair · Speed &amp; Move bonuses.
                        Match each German card with its English translation across 5 growing grids.
                      </p>
                      {payload.weeklyCompleted && (
                        <span className="a-weekly-pill done">
                          Already completed this week — playing in 0 XP Replay Mode
                        </span>
                      )}
                      <button
                        type="button"
                        className="a-primary-btn"
                        onClick={handleStartGame}
                      >
                        Start Level 1 &rarr;
                      </button>
                    </div>
                  )}

                  <div className={`a-pm-grid cols-${currentLevel.cols}`}>
                    {tiles.map((tile) => {
                      const isMatched = matchedWordIds.includes(tile.wordId);
                      const isOpen = openUids.includes(tile.uid);
                      const isWrong = mismatchUids.includes(tile.uid);
                      const isFlipped = isMatched || isOpen || isWrong;

                      let cardCls = "pm-card";
                      if (isFlipped) cardCls += " is-flipped";
                      if (isMatched) cardCls += " is-matched";
                      if (isWrong) cardCls += " is-wrong";

                      return (
                        <button
                          key={tile.uid}
                          type="button"
                          aria-pressed={isFlipped}
                          disabled={
                            phase !== "playing" ||
                            lockBoard ||
                            isMatched ||
                            isOpen
                          }
                          className={cardCls}
                          onClick={() => handleTileClick(tile)}
                        >
                          <div className="pm-card-inner">
                            {/* Front face (cover) */}
                            <div className="pm-card-face pm-card-front">
                              <span className={`a-pm-lang-badge ${tile.kind}`}>
                                {tile.kind.toUpperCase()}
                              </span>
                              <span className="a-pm-tile-q">?</span>
                            </div>

                            {/* Back face (revealed word) */}
                            <div className="pm-card-face pm-card-back">
                              <span className={`a-pm-lang-badge ${tile.kind}`}>
                                {tile.kind.toUpperCase()}
                              </span>
                              {isMatched && (
                                <span className="a-pm-match-check">✓</span>
                              )}
                              <span className="a-pm-tile-word">
                                {tile.kind === "de" ? (
                                  <>
                                    {tile.article && (
                                      <span className={`a-pm-art-${tile.article}`}>
                                        {tile.article}{" "}
                                      </span>
                                    )}
                                    {tile.word}
                                  </>
                                ) : (
                                  tile.english
                                )}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
