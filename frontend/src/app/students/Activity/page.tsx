"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import "./Activity.css";

interface DictionaryWord {
  _id: string;
  word: string;
  article?: "der" | "die" | "das" | null;
  plural?: string | null;
  partOfSpeech: string;
  english: string;
  level: "A1" | "A2" | "B1" | "B2" | "C1";
  category: string;
  exampleDe: string;
  exampleEn: string;
  source?: string;
}

interface ActivityOverviewData {
  weekKey: string;
  resetsAt: string;
  weeklySprintCompleted: boolean;
  weeklySprintScore: number;
  weeklySprintTotal: number;
  weeklySprintAccuracy: number | null;
  weeklyPairMatchCompleted: boolean;
  pairMatchHighScore: number;
  cardsMastered: number;
  unmasteredFlashcards: number;
  savedWordsCount: number;
  activityXp: number;
}

interface GrammarSprintQuestion {
  id: string;
  sentence: string;
  options: string[];
  correctAnswer: string;
  translation: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  level: "A1" | "A2" | "B1" | "B2";
  explanation: string;
  order: number;
}

interface GrammarSprintMistake {
  questionId: string;
  sentence: string;
  userAnswer: string;
  correctAnswer: string;
  translation: string;
  topic: string;
}

interface GrammarSprintResult {
  attemptId: string;
  weekKey: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  bestStreak: number;
  xpAwarded: number;
  isReplay: boolean;
  mistakes: GrammarSprintMistake[];
  resetsAt: string;
}

type FlashcardSource = "grammar_sprint" | "pair_match" | "dictionary";

interface UserFlashcardItem {
  id: string;
  source: FlashcardSource;
  sourceRefId: string;
  front: string;
  back: string;
  topic: string;
  level: string;
  exampleDe: string;
  exampleEn: string;
  mistakeCount: number;
  mastered: boolean;
}

type ActivitySection = "home" | "dictionary" | "cards" | "sprint";
type FlashcardSourceFilter = "all" | FlashcardSource;
type FlashcardStatusFilter = "review" | "mastered";

const LEVELS = ["All", "A1", "A2", "B1", "B2", "C1"] as const;
const CATEGORIES = [
  "All",
  "Noun",
  "Verb",
  "Adjective",
  "Adverb",
  "Pronoun",
  "Preposition",
  "Conjunction",
  "Article",
];

const FLASHCARD_SOURCE_LABELS: Record<FlashcardSource, string> = {
  grammar_sprint: "Grammar Mistake",
  pair_match: "Pair Match",
  dictionary: "Saved Word",
};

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

export default function ActivityPage() {
  const router = useRouter();
  const [section, setSection] = useState<ActivitySection>("home");
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live Overview & User Flashcards (MongoDB)
  const [overview, setOverview] = useState<ActivityOverviewData | null>(null);
  const [flashcards, setFlashcards] = useState<UserFlashcardItem[]>([]);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);

  // Dictionary State
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All");
  const [category, setCategory] = useState("All");
  const [showFavorites, setShowFavorites] = useState(false);
  const [words, setWords] = useState<DictionaryWord[]>([]);
  const [dictLoading, setDictLoading] = useState(false);
  const [dictError, setDictError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [savingWordIds, setSavingWordIds] = useState<Record<string, boolean>>({});

  // Flashcards State (DB-only: mistakes + saved words)
  const [cardSourceFilter, setCardSourceFilter] =
    useState<FlashcardSourceFilter>("all");
  const [cardStatusFilter, setCardStatusFilter] =
    useState<FlashcardStatusFilter>("review");
  const [cardOrderIds, setCardOrderIds] = useState<string[] | null>(null);
  const [page, setPage] = useState(0);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  // Grammar Sprint Runner State
  const [sprintWeekKey, setSprintWeekKey] = useState("");
  const [sprintResetsAt, setSprintResetsAt] = useState("");
  const [sprintWeeklyDone, setSprintWeeklyDone] = useState(false);
  const [sprintQuestions, setSprintQuestions] = useState<GrammarSprintQuestion[]>([]);
  const [sprintLoading, setSprintLoading] = useState(false);
  const [sprintError, setSprintError] = useState<string | null>(null);
  const [sprintIndex, setSprintIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [sprintStreak, setSprintStreak] = useState(0);
  const [sprintAnswers, setSprintAnswers] = useState<
    { questionId: string; selectedOption: string }[]
  >([]);
  const [submittingSprint, setSubmittingSprint] = useState(false);
  const [sprintResult, setSprintResult] = useState<GrammarSprintResult | null>(null);

  // Countdown tick once per minute
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Load recent search history from localStorage after mount (UI convenience only)
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const stored = JSON.parse(localStorage.getItem("german-dict-recent") || "[]");
        if (Array.isArray(stored)) {
          setRecentSearches(
            stored.filter((item): item is string => typeof item === "string")
          );
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("german-dict-recent", JSON.stringify(recentSearches));
    } catch {
      // Ignore storage errors
    }
  }, [recentSearches]);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/activity/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login/student");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as ActivityOverviewData;
      setOverview(data);
    } catch {
      // Ignore transient load error
    }
  }, [router]);

  const loadFlashcards = useCallback(async () => {
    setFlashcardsLoading(true);
    try {
      const res = await fetch("/api/activity/flashcards", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login/student");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { flashcards?: UserFlashcardItem[] };
      setFlashcards(Array.isArray(data.flashcards) ? data.flashcards : []);
      setCardOrderIds(null);
    } finally {
      setFlashcardsLoading(false);
    }
  }, [router]);

  const loadGrammarSprint = useCallback(async () => {
    setSprintLoading(true);
    setSprintError(null);
    try {
      const res = await fetch("/api/activity/grammar-sprint", {
        cache: "no-store",
      });
      if (res.status === 401) {
        router.push("/login/student");
        return;
      }
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setSprintError(json.error || "Unable to load Grammar Sprint.");
        return;
      }
      const data = (await res.json()) as {
        weekKey: string;
        resetsAt: string;
        weeklyCompleted: boolean;
        questions: GrammarSprintQuestion[];
      };
      setSprintWeekKey(data.weekKey);
      setSprintResetsAt(data.resetsAt);
      setSprintWeeklyDone(Boolean(data.weeklyCompleted));
      setSprintQuestions(Array.isArray(data.questions) ? data.questions : []);
      setSprintIndex(0);
      setSelectedOption(null);
      setSprintStreak(0);
      setSprintAnswers([]);
      setSprintResult(null);
    } catch {
      setSprintError("Unable to reach Grammar Sprint service.");
    } finally {
      setSprintLoading(false);
    }
  }, [router]);

  // Initial load of live overview + user flashcards
  useEffect(() => {
    let active = true;
    fetch("/api/activity/overview", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login/student");
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as ActivityOverviewData;
        if (active) setOverview(data);
      })
      .catch(() => {});

    fetch("/api/activity/flashcards", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login/student");
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { flashcards?: UserFlashcardItem[] };
        if (active) {
          setFlashcards(Array.isArray(data.flashcards) ? data.flashcards : []);
          setCardOrderIds(null);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [router]);

  // Fetch Dictionary ONLY when on Dictionary tab
  useEffect(() => {
    if (section !== "dictionary") return;

    const controller = new AbortController();
    const delay = query.trim() ? 450 : 0;

    const timer = setTimeout(async () => {
      setDictLoading(true);
      setDictError(null);

      try {
        const params = new URLSearchParams();
        if (query.trim()) {
          params.set("q", query.trim());
        }
        if (level !== "All") {
          params.set("level", level);
        }

        const res = await fetch(`/api/dictionary?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!res.ok) throw new Error("Failed to fetch dictionary");

        const data = await res.json();
        const fetched: DictionaryWord[] = data.words || [];
        setWords(fetched);

        if (query.trim() && fetched.length > 0) {
          const term = query.trim();
          setRecentSearches((prev) => [
            term,
            ...prev.filter((item) => item.toLowerCase() !== term.toLowerCase()),
          ].slice(0, 7));
        }
      } catch (err: unknown) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setDictError("Could not load words from database. Please try again.");
        }
      } finally {
        setDictLoading(false);
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [section, query, level]);

  // Map saved dictionary word IDs -> flashcard ID
  const savedDictCardByWordId = useMemo(() => {
    const map = new Map<string, UserFlashcardItem>();
    for (const card of flashcards) {
      if (card.source === "dictionary") {
        map.set(card.sourceRefId, card);
      }
    }
    return map;
  }, [flashcards]);

  // Filtered Dictionary List
  const filteredDict = useMemo(() => {
    return words.filter((word) => {
      const matchesCategory =
        category === "All" ||
        word.partOfSpeech.toLowerCase() === category.toLowerCase() ||
        word.category.toLowerCase() === category.toLowerCase();
      const matchesFav = !showFavorites || savedDictCardByWordId.has(word._id);
      return matchesCategory && matchesFav;
    });
  }, [words, category, showFavorites, savedDictCardByWordId]);

  // Filtered & Ordered User Flashcards
  const orderedFlashcards = useMemo(() => {
    if (!cardOrderIds) return flashcards;
    const byId = new Map(flashcards.map((c) => [c.id, c]));
    const ordered: UserFlashcardItem[] = [];
    for (const id of cardOrderIds) {
      const item = byId.get(id);
      if (item) ordered.push(item);
    }
    for (const item of flashcards) {
      if (!cardOrderIds.includes(item.id)) ordered.push(item);
    }
    return ordered;
  }, [flashcards, cardOrderIds]);

  const filteredCards = useMemo(() => {
    return orderedFlashcards.filter((card) => {
      const matchesSource =
        cardSourceFilter === "all" || card.source === cardSourceFilter;
      const matchesStatus =
        cardStatusFilter === "mastered" ? card.mastered : !card.mastered;
      return matchesSource && matchesStatus;
    });
  }, [orderedFlashcards, cardSourceFilter, cardStatusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredCards.length / 9));
  const safePage = Math.min(page, pageCount - 1);
  const pageCards = filteredCards.slice(safePage * 9, safePage * 9 + 9);

  // Dictionary Save / Unsave to MongoDB UserFlashcard
  async function toggleDictionarySave(word: DictionaryWord) {
    if (savingWordIds[word._id]) return;
    setSavingWordIds((prev) => ({ ...prev, [word._id]: true }));
    try {
      const existing = savedDictCardByWordId.get(word._id);
      if (existing) {
        const res = await fetch(`/api/activity/flashcards/${existing.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setFlashcards((prev) => prev.filter((c) => c.id !== existing.id));
          loadOverview();
        }
      } else {
        const res = await fetch("/api/activity/flashcards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            wordId: word._id,
            word: word.word,
            article: word.article,
            english: word.english,
            level: word.level,
            partOfSpeech: word.partOfSpeech,
            category: word.category,
            exampleDe: word.exampleDe,
            exampleEn: word.exampleEn,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { flashcard?: UserFlashcardItem };
          const createdCard = data.flashcard;
          if (createdCard) {
            setFlashcards((prev) => [
              createdCard,
              ...prev.filter((c) => c.id !== createdCard.id),
            ]);
          }
          loadOverview();
        }
      }
    } finally {
      setSavingWordIds((prev) => ({ ...prev, [word._id]: false }));
    }
  }

  async function reviewAsFlashcard(word: DictionaryWord) {
    if (!savedDictCardByWordId.has(word._id)) {
      await toggleDictionarySave(word);
    }
    setSection("cards");
    setCardSourceFilter("dictionary");
    setCardStatusFilter("review");
    setPage(0);
    setFlipped({});
  }

  async function handleToggleMastered(card: UserFlashcardItem) {
    const nextMastered = !card.mastered;
    setFlashcards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, mastered: nextMastered } : c))
    );
    const res = await fetch(`/api/activity/flashcards/${card.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mastered: nextMastered }),
    });
    if (res.ok) {
      loadOverview();
    } else {
      loadFlashcards();
    }
  }

  async function handleDeleteFlashcard(cardId: string) {
    setFlashcards((prev) => prev.filter((c) => c.id !== cardId));
    const res = await fetch(`/api/activity/flashcards/${cardId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      loadOverview();
    } else {
      loadFlashcards();
    }
  }

  function shuffleCards() {
    const ids = flashcards.map((c) => c.id).sort(() => Math.random() - 0.5);
    setCardOrderIds(ids);
    setPage(0);
    setFlipped({});
  }

  function speakGermanSentence(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "de-DE";
      const voices = window.speechSynthesis.getVoices();
      const deVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith("de")
      );
      if (deVoice) utter.voice = deVoice;
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore Web Speech API browser errors
    }
  }

  function handleSelectOption(option: string) {
    const current = sprintQuestions[sprintIndex];
    if (!current || selectedOption !== null || submittingSprint) return;

    setSelectedOption(option);
    setSprintAnswers((prev) => [
      ...prev,
      { questionId: current.id, selectedOption: option },
    ]);

    if (option === current.correctAnswer) {
      setSprintStreak((prev) => prev + 1);
    } else {
      setSprintStreak(0);
    }
  }

  async function handleSprintNext() {
    if (sprintIndex < sprintQuestions.length - 1) {
      setSprintIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    // Final question finished — grade authoritatively via backend API
    setSubmittingSprint(true);
    setSprintError(null);
    try {
      const res = await fetch("/api/activity/grammar-sprint/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekKey: sprintWeekKey,
          answers: sprintAnswers,
        }),
      });

      if (res.status === 401) {
        router.push("/login/student");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setSprintError(data.error || "Failed to submit Grammar Sprint.");
        return;
      }

      setSprintResult(data as GrammarSprintResult);
      setSprintWeeklyDone(true);
      await Promise.all([loadOverview(), loadFlashcards()]);
    } catch {
      setSprintError("Unable to submit Grammar Sprint results.");
    } finally {
      setSubmittingSprint(false);
    }
  }

  function openSection(next: ActivitySection) {
    setSection(next);
    if (next === "home") {
      loadOverview();
    } else if (next === "cards") {
      setPage(0);
      setFlipped({});
      loadFlashcards();
    } else if (next === "sprint") {
      loadGrammarSprint();
    } else if (next === "dictionary") {
      setQuery("");
      setLevel("All");
      setCategory("All");
      setShowFavorites(false);
    }
  }

  const currentQuestion = sprintQuestions[sprintIndex];
  const countdownText = formatResetCountdown(
    sprintResult?.resetsAt || sprintResetsAt || overview?.resetsAt,
    nowMs
  );

  const sectionTitle =
    section === "home"
      ? "Overview"
      : section === "dictionary"
        ? "German Dictionary"
        : section === "cards"
          ? "Flashcards"
          : "Grammar Sprint";

  const weeklyTotal = overview?.weeklySprintTotal || 40;
  const reviewCount = overview?.unmasteredFlashcards ?? 0;

  return (
    <main className="activity-shell">
      <aside className="a-sidebar">
        <button className="a-back-btn" onClick={() => router.push("/students")}>
          &larr; Back to Hub
        </button>

        <div className="a-brand">
          <div className="a-brand-mark">DE</div>
          <div className="a-brand-text">Activity</div>
        </div>

        <div className="a-side-label">Activity Space</div>
        <button
          className={`a-nav-link ${section === "home" ? "active" : ""}`}
          onClick={() => openSection("home")}
        >
          <span>Overview</span>
        </button>
        <button
          className={`a-nav-link ${section === "dictionary" ? "active" : ""}`}
          onClick={() => openSection("dictionary")}
        >
          <span>German Dictionary</span>
        </button>
        <button
          className={`a-nav-link ${section === "cards" ? "active" : ""}`}
          onClick={() => openSection("cards")}
        >
          <span>Flashcards</span>
          {reviewCount > 0 && <span className="a-nav-badge">{reviewCount}</span>}
        </button>
        <button
          className={`a-nav-link ${section === "sprint" ? "active" : ""}`}
          onClick={() => openSection("sprint")}
        >
          <span>Grammar Sprint</span>
        </button>
        <button
          className="a-nav-link"
          onClick={() => router.push("/students/Activity/pair-match")}
        >
          <span>Pair Match</span>
        </button>

        <div className="a-sidebar-foot">
          <span className="a-level-badge">A1 – B2</span>
          <p>Weekly XP grammar sprints, targeted flashcards &amp; AI dictionary.</p>
        </div>
      </aside>

      <section className="a-main">
        <header className="a-topbar">
          <div>
            <span className="a-eyebrow">Activity Space</span>
            <div className="a-top-title">{sectionTitle}</div>
          </div>
        </header>

        <div className="a-content">
          {/* ==================== OVERVIEW TAB ==================== */}
          {section === "home" && (
            <>
              <div className="a-hero">
                <div className="a-hero-head">
                  <span className="a-eyebrow">Weekly Training</span>
                  <span
                    className={`a-weekly-pill ${
                      overview?.weeklySprintCompleted ? "done" : ""
                    }`}
                  >
                    {overview?.weeklySprintCompleted
                      ? `Completed · ${overview.weeklySprintAccuracy ?? 0}% Accuracy · Resets in ${countdownText}`
                      : `This Week: 0 / ${weeklyTotal} · Resets in ${countdownText}`}
                  </span>
                </div>

                <h1>
                  Sharpen your German <span>every day.</span>
                </h1>
                <p>
                  Look up any German or English word, turn mistakes and saved vocabulary into 3D flashcards, and earn weekly XP in the 40-question Grammar Sprint.
                </p>

                <button
                  className="a-primary-btn"
                  onClick={() => openSection("sprint")}
                >
                  {overview?.weeklySprintCompleted
                    ? "Replay Grammar Sprint (0 XP) →"
                    : "Start Grammar Sprint →"}
                </button>
              </div>

              <div className="a-stats-grid">
                <div className="a-stat-card">
                  <strong>
                    {overview?.weeklySprintCompleted
                      ? `${overview.weeklySprintScore} / ${overview.weeklySprintTotal}`
                      : `0 / ${weeklyTotal}`}
                  </strong>
                  <span>Weekly Sprint</span>
                </div>
                <div className="a-stat-card">
                  <strong className="accent">
                    {overview?.weeklySprintCompleted &&
                    overview.weeklySprintAccuracy !== null
                      ? `${overview.weeklySprintAccuracy}%`
                      : "—"}
                  </strong>
                  <span>Sprint Accuracy</span>
                </div>
                <div className="a-stat-card">
                  <strong>{overview?.cardsMastered ?? 0}</strong>
                  <span>Cards Mastered</span>
                </div>
                <div className="a-stat-card">
                  <strong className="accent">
                    {overview?.activityXp ?? 0} XP
                  </strong>
                  <span>Activity XP</span>
                </div>
              </div>

              <div className="a-tool-grid">
                <button
                  className="a-tool-card"
                  onClick={() => openSection("dictionary")}
                >
                  <span className="a-eyebrow">Word Explorer</span>
                  <h3>German Dictionary</h3>
                  <p>
                    Search any German or English word with instant AI-cached meanings, CEFR levels, and save favorites to your flashcards.
                  </p>
                  <span className="a-card-link">Open Dictionary &rarr;</span>
                </button>

                <button
                  className="a-tool-card"
                  onClick={() => openSection("cards")}
                >
                  <span className="a-eyebrow">Active Recall</span>
                  <h3>Flashcards</h3>
                  <p>
                    Review your Grammar Sprint mistakes, Pair Match misses, and saved dictionary words synced live to MongoDB.
                  </p>
                  <span className="a-card-link">Start Flashcards &rarr;</span>
                </button>

                <button
                  className="a-tool-card"
                  onClick={() => openSection("sprint")}
                >
                  <span className="a-eyebrow">Weekly Fill-in-the-Blank</span>
                  <h3>Grammar Sprint</h3>
                  <p>
                    Complete this week&apos;s curated 40-question German grammar sprint for weekly XP and automatic mistake flashcards.
                  </p>
                  <span className="a-card-link">
                    {overview?.weeklySprintCompleted ? "Replay Sprint →" : "Play Now →"}
                  </span>
                </button>

                <button
                  className="a-tool-card"
                  onClick={() => router.push("/students/Activity/pair-match")}
                >
                  <span className="a-eyebrow">
                    {overview?.weeklyPairMatchCompleted
                      ? `Completed · High Score: ${overview.pairMatchHighScore} XP`
                      : "Weekly 23-Word Challenge"}
                  </span>
                  <h3>Pair Match</h3>
                  <p>
                    Match German words to their English meanings across 5 progressive grids under 60 seconds for speed and move bonuses.
                  </p>
                  <span className="a-card-link">
                    {overview?.weeklyPairMatchCompleted
                      ? "Replay Pair Match (0 XP) →"
                      : "Start Pair Match →"}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* ==================== GERMAN DICTIONARY TAB ==================== */}
          {section === "dictionary" && (
            <>
              <div className="a-page-head">
                <span className="a-eyebrow">Word Explorer</span>
                <h1>German Dictionary</h1>

                <div className="a-recent-bar">
                  <span className="a-recent-label">Recent searches:</span>
                  {recentSearches.length > 0 ? (
                    <div className="a-recent-pills">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          className="a-recent-pill"
                          onClick={() => setQuery(term)}
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="a-recent-empty">
                      Type a word below to start your history
                    </span>
                  )}
                </div>
              </div>

              <div className="a-filter-bar">
                <input
                  className="a-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search German or English (e.g. Krankenhaus)..."
                />
                <select
                  className="a-select"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  {LEVELS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select
                  className="a-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  className={`a-filter-btn ${showFavorites ? "active" : ""}`}
                  onClick={() => setShowFavorites(!showFavorites)}
                >
                  {showFavorites ? "♥ Saved" : "♡ Saved"}
                </button>
              </div>

              <div className="a-toolbar">
                <span>
                  {dictLoading
                    ? "Searching dictionary..."
                    : `${filteredDict.length} ${
                        filteredDict.length === 1 ? "entry" : "entries"
                      } found`}
                </span>
                <span>{savedDictCardByWordId.size} saved to flashcards</span>
              </div>

              {dictError && <div className="a-empty">{dictError}</div>}

              {!dictError && !dictLoading && filteredDict.length > 0 && (
                <div className="a-dict-list">
                  {filteredDict.map((word) => {
                    const isSaved = savedDictCardByWordId.has(word._id);
                    const isSaving = Boolean(savingWordIds[word._id]);

                    return (
                      <article className="a-dict-row" key={word._id}>
                        <div>
                          <div className="a-word-title">
                            {word.article && (
                              <span className="a-article">{word.article}</span>
                            )}
                            {word.word}
                          </div>
                          <div className="a-word-en">{word.english}</div>
                        </div>

                        <div className="a-tags">
                          <span className="a-tag level">{word.level}</span>
                          <span className="a-tag">{word.partOfSpeech}</span>
                        </div>

                        <button
                          className={`a-heart ${isSaved ? "hearted" : ""}`}
                          onClick={() => toggleDictionarySave(word)}
                          disabled={isSaving}
                          aria-label={
                            isSaved
                              ? "Remove word from flashcards"
                              : "Save word to flashcards"
                          }
                          title={
                            isSaved ? "Saved to Flashcards" : "Save to Flashcards"
                          }
                        >
                          {isSaved ? "♥" : "♡"}
                        </button>

                        <details className="a-details">
                          <summary>Study details</summary>
                          <div className="a-detail-box">
                            <p>
                              <b>Category:</b> {word.category}
                            </p>
                            {word.plural && (
                              <p>
                                <b>Plural:</b> {word.plural}
                              </p>
                            )}
                            <p>
                              <b>Example:</b> {word.exampleDe}
                            </p>
                            <p>
                              <b>English:</b> {word.exampleEn}
                            </p>
                            <button
                              className="a-mini-btn"
                              onClick={() => reviewAsFlashcard(word)}
                            >
                              Save &amp; Review in Flashcards &rarr;
                            </button>
                          </div>
                        </details>
                      </article>
                    );
                  })}
                </div>
              )}

              {!dictError && !dictLoading && filteredDict.length === 0 && (
                <div className="a-empty">
                  {showFavorites
                    ? "No saved dictionary words match your filter. Click ♥ on any dictionary entry to save it."
                    : "No matching words found. Type any German or English word to look it up."}
                </div>
              )}
            </>
          )}

          {/* ==================== FLASHCARDS TAB (DB ONLY) ==================== */}
          {section === "cards" && (
            <>
              <div className="a-page-head">
                <span className="a-eyebrow">Active Recall</span>
                <h1>Flashcards</h1>
                <p>
                  Your personal deck built from Grammar Sprint mistakes, Pair Match misses, and saved Dictionary words.
                </p>
              </div>

              <div className="a-filter-bar">
                <div className="a-pill-row">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "grammar_sprint", label: "Grammar Mistakes" },
                      { id: "pair_match", label: "Pair Match Mistakes" },
                      { id: "dictionary", label: "Saved Words" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`a-filter-btn ${
                        cardSourceFilter === f.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setCardSourceFilter(f.id);
                        setPage(0);
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="a-status-toggle">
                  <button
                    type="button"
                    className={`a-status-btn ${
                      cardStatusFilter === "review" ? "active" : ""
                    }`}
                    onClick={() => {
                      setCardStatusFilter("review");
                      setPage(0);
                    }}
                  >
                    Needs Review ({overview?.unmasteredFlashcards ?? 0})
                  </button>
                  <button
                    type="button"
                    className={`a-status-btn ${
                      cardStatusFilter === "mastered" ? "active" : ""
                    }`}
                    onClick={() => {
                      setCardStatusFilter("mastered");
                      setPage(0);
                    }}
                  >
                    Mastered ({overview?.cardsMastered ?? 0})
                  </button>
                </div>

                <button
                  type="button"
                  className="a-filter-btn"
                  onClick={shuffleCards}
                >
                  Shuffle
                </button>
              </div>

              <div className="a-toolbar">
                <span>
                  {flashcardsLoading
                    ? "Loading your flashcards..."
                    : `${filteredCards.length} ${
                        filteredCards.length === 1 ? "card" : "cards"
                      } in view`}
                </span>
                <span>{overview?.cardsMastered ?? 0} total mastered</span>
              </div>

              {pageCards.length > 0 ? (
                <div className="a-flash-grid">
                  {pageCards.map((card) => {
                    const isFlipped = Boolean(flipped[card.id]);
                    return (
                      <div className="a-flash-card" key={card.id}>
                        <div
                          className="a-flip-scene"
                          onClick={() =>
                            setFlipped((prev) => ({
                              ...prev,
                              [card.id]: !prev[card.id],
                            }))
                          }
                        >
                          <div
                            className={`a-flip-inner ${
                              isFlipped ? "is-flipped" : ""
                            }`}
                          >
                            {/* Front Face */}
                            <div className="a-flip-face a-flip-front">
                              <span className="a-flash-top">
                                <span>
                                  {card.topic || FLASHCARD_SOURCE_LABELS[card.source]}
                                  {card.level ? ` · ${card.level}` : ""}
                                </span>
                                {card.mistakeCount > 1 && (
                                  <span className="a-tag mistake">
                                    {card.mistakeCount}x missed
                                  </span>
                                )}
                              </span>
                              <span className="a-flash-word">{card.front}</span>
                              <span className="a-flip-hint">Click to flip</span>
                            </div>

                            {/* Back Face */}
                            <div className="a-flip-face a-flip-back">
                              <span className="a-flash-top">
                                <span>{FLASHCARD_SOURCE_LABELS[card.source]}</span>
                                {card.level && <span>{card.level}</span>}
                              </span>
                              <span className="a-flash-word">{card.back}</span>
                              {(card.exampleDe || card.exampleEn) && (
                                <span className="a-flip-example">
                                  {card.exampleDe && <div>{card.exampleDe}</div>}
                                  {card.exampleEn && (
                                    <div style={{ opacity: 0.72 }}>
                                      {card.exampleEn}
                                    </div>
                                  )}
                                </span>
                              )}
                              <span className="a-flip-hint">Click for front</span>
                            </div>
                          </div>
                        </div>

                        <div className="a-flash-actions">
                          <button
                            type="button"
                            onClick={() => handleToggleMastered(card)}
                            className={card.mastered ? "known" : ""}
                          >
                            {card.mastered ? "✓ Mastered" : "Mark Mastered"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFlashcard(card.id)}
                            className="remove"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="a-empty">
                  {cardStatusFilter === "mastered"
                    ? "No mastered cards in this filter yet. Mark cards mastered once you know them."
                    : flashcards.length === 0
                      ? "No flashcards yet. Complete a Grammar Sprint to capture mistakes or click ♥ in the German Dictionary to save words."
                      : "No cards match the selected filter."}
                </div>
              )}

              {pageCount > 1 && (
                <div className="a-pagination">
                  <button
                    disabled={safePage === 0}
                    onClick={() => {
                      setPage(safePage - 1);
                      setFlipped({});
                    }}
                  >
                    &larr; Previous
                  </button>
                  <span>
                    Page {safePage + 1} of {pageCount}
                  </span>
                  <button
                    disabled={safePage >= pageCount - 1}
                    onClick={() => {
                      setPage(safePage + 1);
                      setFlipped({});
                    }}
                  >
                    Next &rarr;
                  </button>
                </div>
              )}
            </>
          )}

          {/* ==================== GRAMMAR SPRINT TAB ==================== */}
          {section === "sprint" && (
            <div className="a-sprint-wrap">
              {sprintLoading ? (
                <div className="a-empty">Loading this week&apos;s Grammar Sprint...</div>
              ) : sprintError ? (
                <div className="a-empty">{sprintError}</div>
              ) : sprintResult ? (
                /* ---------- RESULTS SCREEN ---------- */
                <div className="a-sprint-card">
                  <div className="a-sprint-card-head">
                    <div>
                      <span className="a-eyebrow">
                        {sprintResult.isReplay
                          ? `Weekly Replay · ${sprintResult.weekKey}`
                          : `Weekly Sprint Complete · ${sprintResult.weekKey}`}
                      </span>
                      <h2 style={{ margin: "6px 0 0", fontSize: 24, fontWeight: 900 }}>
                        {sprintResult.accuracy >= 80
                          ? "Strong German Grammar!"
                          : "Sprint Complete — Keep Practicing!"}
                      </h2>
                    </div>

                    <span className="a-weekly-pill done">
                      Fresh batch in {countdownText}
                    </span>
                  </div>

                  <div className="a-results-kpis">
                    <div className="a-results-kpi">
                      <strong className="accent">
                        {sprintResult.isReplay
                          ? "+0 XP"
                          : `+${sprintResult.xpAwarded} XP`}
                      </strong>
                      <span>
                        {sprintResult.isReplay ? "Replay Mode" : "XP Earned"}
                      </span>
                    </div>
                    <div className="a-results-kpi">
                      <strong className="accent">{sprintResult.accuracy}%</strong>
                      <span>Accuracy</span>
                    </div>
                    <div className="a-results-kpi">
                      <strong>
                        {sprintResult.score}/{sprintResult.totalQuestions}
                      </strong>
                      <span>Correct</span>
                    </div>
                    <div className="a-results-kpi">
                      <strong>{sprintResult.bestStreak}</strong>
                      <span>Best Streak</span>
                    </div>
                  </div>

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
                        Review your mistakes ({sprintResult.mistakes.length})
                      </span>
                      {sprintResult.mistakes.length > 0 && (
                        <span style={{ fontSize: 11.5, color: "var(--accent-bright)" }}>
                          Saved automatically to Flashcards
                        </span>
                      )}
                    </div>

                    {sprintResult.mistakes.length === 0 ? (
                      <div
                        style={{
                          fontSize: 13,
                          color: "var(--accent-bright)",
                          fontWeight: 600,
                          padding: "8px 0",
                        }}
                      >
                        ✓ Perfect score! No mistakes made this sprint.
                      </div>
                    ) : (
                      <div className="a-mistakes-scroll">
                        {sprintResult.mistakes.map((m, idx) => (
                          <div className="a-mistake-card" key={`${m.questionId}-${idx}`}>
                            <div className="a-mistake-sent">{m.sentence}</div>
                            <div className="a-mistake-diff">
                              <span className="a-mistake-you">
                                You: {m.userAnswer}
                              </span>
                              <span className="a-mistake-right">
                                Correct: {m.correctAnswer}
                              </span>
                            </div>
                            <div className="a-mistake-en">{m.translation}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="a-results-actions">
                    <button
                      type="button"
                      className="a-secondary-btn"
                      onClick={() => openSection("home")}
                    >
                      &larr; Back to Overview
                    </button>

                    <button
                      type="button"
                      className="a-primary-btn"
                      onClick={() => loadGrammarSprint()}
                    >
                      Play Again (+0 XP on weekly replay) &rarr;
                    </button>
                  </div>
                </div>
              ) : !currentQuestion ? (
                <div className="a-empty">
                  No Grammar Sprint questions in database yet. Run `npm run grammar:gen` inside `frontend/` to generate questions.
                </div>
              ) : (
                /* ---------- ACTIVE 40-QUESTION RUNNER ---------- */
                <>
                  <div className="a-sprint-topbar">
                    <div className="a-sprint-progress-col">
                      <div className="a-sprint-progress-meta">
                        <span>
                          Question {sprintIndex + 1} / {sprintQuestions.length}
                          {sprintWeeklyDone ? " · Weekly Replay (+0 XP)" : ""}
                        </span>
                        <span>{sprintWeekKey}</span>
                      </div>
                      <div className="a-progress-track">
                        <div
                          className="a-progress-fill"
                          style={{
                            width: `${
                              ((sprintIndex + (selectedOption ? 1 : 0)) /
                                sprintQuestions.length) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    <span className="a-streak-pill">🔥 {sprintStreak}</span>

                    <button
                      type="button"
                      className="a-exit-btn"
                      onClick={() => openSection("home")}
                    >
                      Exit
                    </button>
                  </div>

                  <div className="a-sprint-card">
                    <div className="a-sprint-card-head">
                      <div className="a-tags">
                        <span className="a-tag level">
                          {currentQuestion.topic}
                        </span>
                        <span className="a-tag">
                          {currentQuestion.difficulty}
                        </span>
                        <span className="a-tag">{currentQuestion.level}</span>
                      </div>

                      <button
                        type="button"
                        className="a-audio-btn"
                        onClick={() =>
                          speakGermanSentence(
                            currentQuestion.sentence.replace(
                              "___",
                              currentQuestion.correctAnswer
                            )
                          )
                        }
                      >
                        🔊 Listen (de-DE)
                      </button>
                    </div>

                    <div className="a-sprint-sentence-box">
                      <p className="a-sprint-sentence">
                        {currentQuestion.sentence.split("___").map((part, idx, arr) => {
                          const hasAnswered = selectedOption !== null;
                          const isCorrectPick =
                            selectedOption === currentQuestion.correctAnswer;
                          return (
                            <Fragment key={idx}>
                              {part}
                              {idx < arr.length - 1 && (
                                <span
                                  className={`a-blank-pill ${
                                    hasAnswered
                                      ? isCorrectPick
                                        ? "filled-ok"
                                        : "filled-err"
                                      : ""
                                  }`}
                                >
                                  {hasAnswered ? selectedOption : "_____"}
                                </span>
                              )}
                            </Fragment>
                          );
                        })}
                      </p>

                      {selectedOption !== null && (
                        <p className="a-sprint-translation">
                          {currentQuestion.translation}
                        </p>
                      )}
                    </div>

                    <div className="a-options-grid">
                      {currentQuestion.options.map((opt) => {
                        const answered = selectedOption !== null;
                        const isRight = opt === currentQuestion.correctAnswer;
                        const isPicked = opt === selectedOption;
                        let cls = "a-option-btn";
                        if (answered) {
                          if (isRight) cls += " correct";
                          else if (isPicked) cls += " wrong";
                          else cls += " dimmed";
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={answered}
                            className={cls}
                            onClick={() => handleSelectOption(opt)}
                          >
                            <span>{opt}</span>
                            {answered && isRight && <span>✓</span>}
                            {answered && isPicked && !isRight && <span>✕</span>}
                          </button>
                        );
                      })}
                    </div>

                    {selectedOption !== null && (
                      <div
                        className={`a-feedback-banner ${
                          selectedOption === currentQuestion.correctAnswer
                            ? "ok"
                            : "err"
                        }`}
                      >
                        <strong>
                          {selectedOption === currentQuestion.correctAnswer
                            ? sprintWeeklyDone
                              ? "✓ Richtig! (Replay · +0 XP)"
                              : "✓ Richtig! +10 XP"
                            : `✕ Leider falsch — ${currentQuestion.sentence.replace(
                                "___",
                                currentQuestion.correctAnswer
                              )}`}
                        </strong>
                        {currentQuestion.explanation && (
                          <span className="a-feedback-rule">
                            {currentQuestion.explanation}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="a-sprint-foot">
                      {selectedOption !== null && (
                        <button
                          type="button"
                          className="a-primary-btn"
                          disabled={submittingSprint}
                          onClick={handleSprintNext}
                        >
                          {submittingSprint
                            ? "Grading Sprint..."
                            : sprintIndex === sprintQuestions.length - 1
                              ? "See Results →"
                              : "Next →"}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
