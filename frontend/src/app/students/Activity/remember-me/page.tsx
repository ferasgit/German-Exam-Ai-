"use client";

/**
 * ACTIVITY AREA > ARTICLE SPRINT > "Remember me" (memory game)
 *
 *  - 8 x 8 board = 64 cards = 32 pairs of the SAME German word
 *  - front of the card: German word, with the English meaning smaller underneath
 *  - click a card: it flips and stays open for 2 seconds, then flips back
 *  - click a second card within those 2 seconds: if both are the same word they stay open
 *  - score, high score, time taken, moves, level
 *  - after every level you get NEW words from the library (words.ts)
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WORDS } from "./words";
import "./RememberMe.css";

/** Where the "Back" button goes. Change it to your Article Sprint page. */
const BACK_HREF = "/students/Activity";

const PAIRS = 8; // 4 x 4 = 16 cards
const FLIP_MS = 2000; // a card stays open for 2 seconds
const MATCH_POINTS = 100;
const MISS_PENALTY = 10;
const STREAK_BONUS = 20; // extra points for every match in a row
const MAX_STREAK_STEPS = 5; // the streak bonus stops growing after 5 steps (+100)

const HIGH_KEY = "remember-me-high-score";
const TIME_KEY = "remember-me-best-time";

type Card = { id: number; wordIdx: number; de: string; en: string };

type LevelResult = {
  level: number;
  seconds: number;
  moves: number;
  timeBonus: number;
  levelScore: number;
  totalScore: number;
  newHigh: boolean;
  newBestTime: boolean;
};

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function readNumber(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const n = raw === null ? 0 : Number(raw);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

function writeNumber(key: string, value: number) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* private mode: ignore */
  }
}

/** der / die / das get their own colour */
function renderWord(de: string) {
  const parts = de.split(" ");
  const first = parts[0]!.toLowerCase();
  if (parts.length > 1 && (first === "der" || first === "die" || first === "das")) {
    return (
      <>
        <span className={`rm-art rm-art-${first}`}>{parts[0]}</span> {parts.slice(1).join(" ")}
      </>
    );
  }
  return <>{de}</>;
}

export default function RememberMePage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [faceUp, setFaceUp] = useState<number[]>([]); // cards that are open right now (not matched)
  const [matched, setMatched] = useState<number[]>([]);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0); // total score of this run
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [bestTime, setBestTime] = useState(0); // 0 = no record yet
  const [result, setResult] = useState<LevelResult | null>(null);
  const [hint, setHint] = useState("Click a card to start. Find the pairs!");

  const usedRef = useRef<Set<number>>(new Set()); // words already used in earlier levels
  const timeoutsRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const startRef = useRef(0);
  const scoreRef = useRef(0);
  const movesRef = useRef(0);

  const clearFlipTimers = useCallback(() => {
    timeoutsRef.current.forEach((t) => clearTimeout(t));
    timeoutsRef.current.clear();
  }, []);

  // build a new board with 32 words that were not used before
  const buildBoard = useCallback(() => {
    clearFlipTimers();
    let free = WORDS.map((_, i) => i).filter((i) => !usedRef.current.has(i));
    if (free.length < PAIRS) {
      usedRef.current = new Set(); // library used up: start again
      free = WORDS.map((_, i) => i);
    }
    const picked = shuffle(free).slice(0, PAIRS);
    picked.forEach((i) => usedRef.current.add(i));

    const deck: Omit<Card, "id">[] = [];
    picked.forEach((wordIdx) => {
      const [de, en] = WORDS[wordIdx]!;
      deck.push({ wordIdx, de, en }, { wordIdx, de, en });
    });
    setCards(shuffle(deck).map((c, id) => ({ ...c, id })));
    setFaceUp([]);
    setMatched([]);
    setMoves(0);
    movesRef.current = 0;
    setStreak(0);
    setSeconds(0);
    setRunning(false);
    setResult(null);
    setHint("Click a card to start. Find the pairs!");
  }, [clearFlipTimers]);

  // first board (only in the browser, so server and browser never disagree)
  useEffect(() => {
    setHighScore(readNumber(HIGH_KEY));
    setBestTime(readNumber(TIME_KEY));
    buildBoard();
    return clearFlipTimers;
  }, [buildBoard, clearFlipTimers]);

  // timer
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startRef.current) / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  const finishLevel = useCallback(
    (finalScore: number, finalMoves: number) => {
      const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      const timeBonus = Math.max(0, 1000 - elapsed * 2);
      const total = finalScore + timeBonus;
      scoreRef.current = total;
      setScore(total);
      setSeconds(elapsed);
      setRunning(false);

      const prevHigh = readNumber(HIGH_KEY);
      const prevBest = readNumber(TIME_KEY);
      const newHigh = total > prevHigh;
      const newBestTime = prevBest === 0 || elapsed < prevBest;
      if (newHigh) {
        writeNumber(HIGH_KEY, total);
        setHighScore(total);
      }
      if (newBestTime) {
        writeNumber(TIME_KEY, elapsed);
        setBestTime(elapsed);
      }

      setResult({
        level,
        seconds: elapsed,
        moves: finalMoves,
        timeBonus,
        levelScore: finalScore,
        totalScore: total,
        newHigh,
        newBestTime,
      });
    },
    [level]
  );

  function onCardClick(id: number) {
    if (result) return;
    if (matched.includes(id) || faceUp.includes(id)) return;
    if (faceUp.length >= 2) return; // wait until one of the open cards turns back

    if (!running) {
      startRef.current = Date.now();
      setRunning(true);
    }

    // open the card and turn it back after 2 seconds
    const nextOpen = [...faceUp, id];
    setFaceUp(nextOpen);
    const timer = setTimeout(() => {
      setFaceUp((f) => f.filter((x) => x !== id));
      timeoutsRef.current.delete(id);
    }, FLIP_MS);
    timeoutsRef.current.set(id, timer);

    if (nextOpen.length === 1) {
      setHint("Now click a second card.");
      return;
    }

    // second card: compare
    const first = cards.find((c) => c.id === nextOpen[0])!;
    const second = cards.find((c) => c.id === id)!;
    movesRef.current += 1;
    setMoves(movesRef.current);

    if (first.wordIdx === second.wordIdx) {
      // match: keep both open for good
      [first.id, second.id].forEach((cid) => {
        const t = timeoutsRef.current.get(cid);
        if (t) clearTimeout(t);
        timeoutsRef.current.delete(cid);
      });
      const newStreak = streak + 1;
      const gained = MATCH_POINTS + Math.min(newStreak - 1, MAX_STREAK_STEPS) * STREAK_BONUS;
      const newScore = scoreRef.current + gained;
      scoreRef.current = newScore;
      setScore(newScore);
      setStreak(newStreak);
      setFaceUp([]);
      const newMatched = [...matched, first.id, second.id];
      setMatched(newMatched);
      setHint(`Match! +${gained} points`);

      if (newMatched.length === cards.length) {
        // let the last pair show for a moment before the result appears
        setTimeout(() => finishLevel(newScore, movesRef.current), 700);
      }
      const high = Math.max(readNumber(HIGH_KEY), newScore);
      if (newScore > readNumber(HIGH_KEY)) {
        writeNumber(HIGH_KEY, high);
        setHighScore(high);
      }
    } else {
      const newScore = Math.max(0, scoreRef.current - MISS_PENALTY);
      scoreRef.current = newScore;
      setScore(newScore);
      setStreak(0);
      setHint(`No match. -${MISS_PENALTY} points`);
    }
  }

  function nextLevel() {
    setLevel((l) => l + 1);
    buildBoard();
  }

  function restartGame() {
    usedRef.current = new Set();
    scoreRef.current = 0;
    setScore(0);
    setLevel(1);
    buildBoard();
  }

  const found = matched.length / 2;

  return (
    <div className="rm-shell">
      <header className="rm-header">
        <div className="rm-brand">
          <div className="rm-brand-mark">?</div>
          <div>
            <h1 className="rm-title">Remember me</h1>
            <p className="rm-sub">Article Sprint · Memory game</p>
          </div>
        </div>
        <Link href={BACK_HREF} className="rm-back">
          &larr; Back
        </Link>
      </header>

      <section className="rm-stats" aria-label="Game statistics">
        <div className="rm-stat">
          <span>Level</span>
          <strong>{level}</strong>
        </div>
        <div className="rm-stat">
          <span>Score</span>
          <strong>{score}</strong>
        </div>
        <div className="rm-stat gold">
          <span>High score</span>
          <strong>{highScore}</strong>
        </div>
        <div className="rm-stat">
          <span>Time</span>
          <strong>{formatTime(seconds)}</strong>
        </div>
        <div className="rm-stat">
          <span>Moves</span>
          <strong>{moves}</strong>
        </div>
        <div className="rm-stat">
          <span>Pairs</span>
          <strong>
            {found}/{PAIRS}
          </strong>
        </div>
      </section>

      <p className="rm-hint" role="status">
        {hint}
        {bestTime > 0 && <span className="rm-best"> · Best level time: {formatTime(bestTime)}</span>}
      </p>

      <main className="rm-board-wrap">
        <div className="rm-board">
          {cards.map((card) => {
            const open = faceUp.includes(card.id) || matched.includes(card.id);
            const done = matched.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                className={`rm-card ${open ? "open" : ""} ${done ? "done" : ""}`}
                onClick={() => onCardClick(card.id)}
                aria-label={open ? `${card.de}, ${card.en}` : "Hidden card"}
              >
                <span className="rm-card-inner">
                  <span className="rm-face rm-cover">?</span>
                  <span className="rm-face rm-front">
                    <span className="rm-de">{renderWord(card.de)}</span>
                    <span className="rm-en">{card.en}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </main>

      <footer className="rm-footer">
        <button type="button" className="rm-btn" onClick={restartGame}>
          Restart game
        </button>
        <span className="rm-rules">
          Match +{MATCH_POINTS} (up to +{STREAK_BONUS * MAX_STREAK_STEPS} for matches in a row) · Miss -{MISS_PENALTY} · Faster = bigger time bonus
        </span>
      </footer>

      {result && (
        <div className="rm-backdrop">
          <div className="rm-modal" role="dialog" aria-modal="true" aria-label="Level complete">
            <h2 className="rm-modal-title">Level {result.level} complete!</h2>
            {(result.newHigh || result.newBestTime) && (
              <p className="rm-record">
                {result.newHigh && "New high score! "}
                {result.newBestTime && "New best time!"}
              </p>
            )}
            <div className="rm-result-list">
              <div className="rm-result-row">
                <span>Time taken</span>
                <strong>{formatTime(result.seconds)}</strong>
              </div>
              <div className="rm-result-row">
                <span>Moves</span>
                <strong>{result.moves}</strong>
              </div>
              <div className="rm-result-row">
                <span>Points from pairs</span>
                <strong>{result.levelScore}</strong>
              </div>
              <div className="rm-result-row">
                <span>Time bonus</span>
                <strong>+{result.timeBonus}</strong>
              </div>
              <div className="rm-result-row total">
                <span>Total score</span>
                <strong>{result.totalScore}</strong>
              </div>
              <div className="rm-result-row">
                <span>High score</span>
                <strong>{highScore}</strong>
              </div>
              <div className="rm-result-row">
                <span>Best level time</span>
                <strong>{bestTime > 0 ? formatTime(bestTime) : "-"}</strong>
              </div>
            </div>
            <p className="rm-modal-note">
              Next level uses {PAIRS} new German words.
            </p>
            <div className="rm-modal-actions">
              <button type="button" className="rm-btn primary" onClick={nextLevel}>
                Next level
              </button>
              <button type="button" className="rm-btn" onClick={restartGame}>
                Restart game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}