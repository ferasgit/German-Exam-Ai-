"use client";

import { useEffect, useMemo, useState } from "react";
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

type ActivitySection = "home" | "dictionary" | "cards" | "sprint";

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

export default function ActivityPage() {
  const router = useRouter();
  const [section, setSection] = useState<ActivitySection>("home");

  // Filters & Pagination
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(0);
  const [showFavorites, setShowFavorites] = useState(false);

  // Live MongoDB Data
  const [words, setWords] = useState<DictionaryWord[]>([]);
  const [deck, setDeck] = useState<DictionaryWord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // User Progress (Persisted in localStorage)
  const [flipped, setFlipped] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [known, setKnown] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Article Sprint State
  const [sprintIndex, setSprintIndex] = useState(0);
  const [sprintXp, setSprintXp] = useState(0);
  const [sprintFeedback, setSprintFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  // Load saved progress from localStorage
  useEffect(() => {
    try {
      setFavorites(JSON.parse(localStorage.getItem("german-dict-favorites") || "[]"));
      setKnown(JSON.parse(localStorage.getItem("german-dict-known") || "[]"));
      setRecentSearches(JSON.parse(localStorage.getItem("german-dict-recent") || "[]"));
      setSprintXp(Number(localStorage.getItem("german-activity-xp") || "0"));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("german-dict-favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("german-dict-known", JSON.stringify(known));
  }, [known]);

  useEffect(() => {
    localStorage.setItem("german-dict-recent", JSON.stringify(recentSearches));
  }, [recentSearches]);

  useEffect(() => {
    localStorage.setItem("german-activity-xp", String(sprintXp));
  }, [sprintXp]);

  // Live debounced fetch from MongoDB + Gemini Auto-Cache
  useEffect(() => {
    const controller = new AbortController();
    const delay = section === "dictionary" && query.trim() ? 500 : 0;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (section === "dictionary" && query.trim()) {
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

        // Sync flashcard deck when not reviewing a single pinned word
        if (section !== "cards") {
          setDeck(fetched);
        } else if (deck.length === 0) {
          setDeck(fetched);
        }

        // Save valid search term to Recent Searches
        if (section === "dictionary" && query.trim() && fetched.length > 0) {
          const term = query.trim();
          setRecentSearches((prev) => {
            const next = [term, ...prev.filter((item) => item.toLowerCase() !== term.toLowerCase())];
            return next.slice(0, 7);
          });
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setError("Could not load words from database. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [section, query, level]);

  // Filtered Dictionary List
  const filteredDict = useMemo(() => {
    return words.filter((word) => {
      const matchesCategory =
        category === "All" ||
        word.partOfSpeech.toLowerCase() === category.toLowerCase() ||
        word.category.toLowerCase() === category.toLowerCase();
      const matchesFav = !showFavorites || favorites.includes(word._id);
      return matchesCategory && matchesFav;
    });
  }, [words, category, showFavorites, favorites]);

  // Filtered Flashcards
  const cardWords = useMemo(() => {
    return deck.filter((word) => {
      const matchesLevel = level === "All" || word.level === level;
      const matchesCategory =
        category === "All" ||
        word.partOfSpeech.toLowerCase() === category.toLowerCase() ||
        word.category.toLowerCase() === category.toLowerCase();
      const matchesFav = !showFavorites || favorites.includes(word._id);
      return matchesLevel && matchesCategory && matchesFav;
    });
  }, [deck, level, category, showFavorites, favorites]);

  const pageCount = Math.max(1, Math.ceil(cardWords.length / 9));
  const pageWords = cardWords.slice(page * 9, page * 9 + 9);

  // Live Nouns for Article Sprint (only words with der/die/das)
  const sprintWords = useMemo(
    () => words.filter((w) => w.article === "der" || w.article === "die" || w.article === "das"),
    [words]
  );
  const currentSprintWord = sprintWords[sprintIndex % Math.max(1, sprintWords.length)];

  const toggleFavorite = (id: string) =>
    setFavorites((old) => (old.includes(id) ? old.filter((i) => i !== id) : [...old, id]));

  const toggleKnown = (id: string) =>
    setKnown((old) => (old.includes(id) ? old.filter((i) => i !== id) : [...old, id]));

  const shuffleCards = () => {
    setDeck((old) => [...old].sort(() => Math.random() - 0.5));
    setPage(0);
    setFlipped([]);
  };

  const handleArticleGuess = (guess: string) => {
    if (!currentSprintWord) return;
    if (guess === currentSprintWord.article) {
      setSprintFeedback({ text: "✅ +15 XP", ok: true });
      setSprintXp((prev) => prev + 15);
      setTimeout(() => {
        setSprintFeedback(null);
        setSprintIndex((prev) => (prev + 1) % sprintWords.length);
      }, 800);
    } else {
      setSprintFeedback({
        text: `❌ ${currentSprintWord.article} ${currentSprintWord.word}`,
        ok: false,
      });
    }
  };

  const openSection = (next: ActivitySection) => {
    setSection(next);
    setQuery("");
    setLevel("All");
    setCategory("All");
    setPage(0);
    setShowFavorites(false);
    setFlipped([]);
    setDeck(words);
  };

  const reviewAsFlashcard = (item: DictionaryWord) => {
    setSection("cards");
    setLevel("All");
    setCategory("All");
    setShowFavorites(false);
    setDeck([item]);
    setPage(0);
    setFlipped([]);
  };

  const sectionTitle =
    section === "home"
      ? "Dashboard"
      : section === "dictionary"
      ? "German Dictionary"
      : section === "cards"
      ? "Flashcards"
      : "Article Sprint";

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
          Dashboard
        </button>
        <button
          className={`a-nav-link ${section === "dictionary" ? "active" : ""}`}
          onClick={() => openSection("dictionary")}
        >
          German Dictionary
        </button>
        <button
          className={`a-nav-link ${section === "cards" ? "active" : ""}`}
          onClick={() => openSection("cards")}
        >
          Flashcards
        </button>
        <button
          className={`a-nav-link ${section === "sprint" ? "active" : ""}`}
          onClick={() => openSection("sprint")}
        >
          Article Sprint
        </button>
        <button
          className="a-nav-link"
          onClick={() => router.push("/students/Activity/remember-me")}
        >
          Remember me
        </button>

        <div className="a-sidebar-foot">
          <span className="a-level-badge">A1 – C1</span>
          <p>Daily drills, AI-powered dictionary, and unlimited XP.</p>
        </div>
      </aside>

      <section className="a-main">
        <header className="a-topbar">
          <div>
            <span className="a-eyebrow">Activity Space</span>
            <div className="a-top-title">{sectionTitle}</div>
          </div>
          <div className="a-sync-pill">
            <span className="a-dot" /> Progress saved
          </div>
        </header>

        <div className="a-content">
          {section === "home" && (
            <>
              <div className="a-hero">
                <span className="a-eyebrow">Daily Activity</span>
                <h1>
                  Sharpen your German <span>every day.</span>
                </h1>
                <p>
                  Look up any German or English word, flip 3D flashcards for active recall, and earn unlimited XP in Article Sprint.
                </p>
                <button className="a-primary-btn" onClick={() => openSection("sprint")}>
                  Play Article Sprint &rarr;
                </button>
              </div>

              <div className="a-stats-grid">
                <div className="a-stat-card">
                  <strong>{words.length}</strong>
                  <span>Cached Words</span>
                </div>
                <div className="a-stat-card">
                  <strong>{known.length}</strong>
                  <span>Cards Mastered</span>
                </div>
                <div className="a-stat-card">
                  <strong>{favorites.length}</strong>
                  <span>Saved Favourites</span>
                </div>
                <div className="a-stat-card">
                  <strong>{sprintXp} XP</strong>
                  <span>Article Sprint XP</span>
                </div>
              </div>

              <div className="a-tool-grid">
                <button className="a-tool-card" onClick={() => openSection("dictionary")}>
                  <span className="a-eyebrow">Word Explorer</span>
                  <h3>German Dictionary</h3>
                  <p>Search any German or English word with instant AI-cached meanings, CEFR levels, and examples.</p>
                  <span className="a-card-link">Open Dictionary &rarr;</span>
                </button>

                <button className="a-tool-card" onClick={() => openSection("cards")}>
                  <span className="a-eyebrow">Active Recall</span>
                  <h3>Flashcards</h3>
                  <p>Flip live 3D German vocabulary cards from MongoDB, shuffle the deck, and mark mastered words.</p>
                  <span className="a-card-link">Start Flashcards &rarr;</span>
                </button>

                <button className="a-tool-card" onClick={() => openSection("sprint")}>
                  <span className="a-eyebrow">Der · Die · Das</span>
                  <h3>Article Sprint</h3>
                  <p>Build instant muscle memory for German noun genders with unlimited XP.</p>
                  <span className="a-card-link">Play Now &rarr;</span>
                </button>
              </div>
            </>
          )}

          {section === "dictionary" && (
            <>
              <div className="a-page-head">
                <span className="a-eyebrow">Word Explorer</span>
                <h1>German Dictionary</h1>

                {/* Recent Searches Pill Bar */}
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
                    <span className="a-recent-empty">Type a word below to start your history</span>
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
                <select className="a-select" value={level} onChange={(e) => setLevel(e.target.value)}>
                  {LEVELS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select className="a-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  className={`a-filter-btn ${showFavorites ? "active" : ""}`}
                  onClick={() => setShowFavorites(!showFavorites)}
                >
                  ♡ Favourites
                </button>
              </div>

              <div className="a-toolbar">
                <span>
                  {loading
                    ? "Searching dictionary..."
                    : `${filteredDict.length} ${filteredDict.length === 1 ? "entry" : "entries"} found`}
                </span>
              </div>

              {error && <div className="a-empty">{error}</div>}

              {!error && !loading && filteredDict.length > 0 && (
                <div className="a-dict-list">
                  {filteredDict.map((word) => (
                    <article className="a-dict-row" key={word._id}>
                      <div>
                        <div className="a-word-title">
                          {word.article && <span className="a-article">{word.article}</span>}
                          {word.word}
                        </div>
                        <div className="a-word-en">{word.english}</div>
                      </div>

                      <div className="a-tags">
                        <span className="a-tag level">{word.level}</span>
                        <span className="a-tag">{word.partOfSpeech}</span>
                      </div>

                      <button
                        className={`a-heart ${favorites.includes(word._id) ? "hearted" : ""}`}
                        onClick={() => toggleFavorite(word._id)}
                        aria-label="Toggle favourite"
                      >
                        {favorites.includes(word._id) ? "♥" : "♡"}
                      </button>

                      <details className="a-details">
                        <summary>Study details</summary>
                        <div className="a-detail-box">
                          <p><b>Category:</b> {word.category}</p>
                          {word.plural && <p><b>Plural:</b> {word.plural}</p>}
                          <p><b>Example:</b> {word.exampleDe}</p>
                          <p><b>English:</b> {word.exampleEn}</p>
                          <button
                            className="a-mini-btn"
                            onClick={() => reviewAsFlashcard(word)}
                          >
                            Review as Flashcard &rarr;
                          </button>
                        </div>
                      </details>
                    </article>
                  ))}
                </div>
              )}

              {!error && !loading && filteredDict.length === 0 && (
                <div className="a-empty">
                  No matching words found. Type any German or English word to look it up.
                </div>
              )}
            </>
          )}

          {section === "cards" && (
            <>
              <div className="a-page-head">
                <span className="a-eyebrow">Active Recall</span>
                <h1>Flashcards</h1>
                <p>Click any card to flip it in 3D and reveal its English meaning.</p>
              </div>

              <div className="a-filter-bar">
                <select
                  className="a-select"
                  value={level}
                  onChange={(e) => {
                    setLevel(e.target.value);
                    setPage(0);
                    setFlipped([]);
                  }}
                >
                  {LEVELS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select
                  className="a-select"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(0);
                    setFlipped([]);
                  }}
                >
                  {CATEGORIES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  className={`a-filter-btn ${showFavorites ? "active" : ""}`}
                  onClick={() => {
                    setShowFavorites(!showFavorites);
                    setPage(0);
                  }}
                >
                  ♡ Favourites
                </button>
                <button className="a-filter-btn" onClick={shuffleCards}>
                  Shuffle Deck
                </button>
              </div>

              <div className="a-toolbar">
                <span>{loading ? "Loading deck..." : `${cardWords.length} cards in deck`}</span>
                <span>{known.length} mastered</span>
              </div>

              {pageWords.length > 0 ? (
                <div className="a-flash-grid">
                  {pageWords.map((word) => {
                    const isFlipped = flipped.includes(word._id);
                    return (
                      <div className="a-flash-card" key={word._id}>
                        <div
                          className="a-flip-scene"
                          onClick={() =>
                            setFlipped((old) =>
                              old.includes(word._id)
                                ? old.filter((id) => id !== word._id)
                                : [...old, word._id]
                            )
                          }
                        >
                          <div className={`a-flip-inner ${isFlipped ? "is-flipped" : ""}`}>
                            {/* Front Face (German) */}
                            <div className="a-flip-face a-flip-front">
                              <span className="a-flash-top">
                                <span>{word.level}</span>
                                <span>{word.partOfSpeech}</span>
                              </span>
                              <span className="a-flash-word">
                                {word.article && <small>{word.article}</small>}
                                {word.word}
                              </span>
                              <span className="a-flip-hint">Click to flip</span>
                            </div>

                            {/* Back Face (English + Example) */}
                            <div className="a-flip-face a-flip-back">
                              <span className="a-flash-top">
                                <span>{word.level}</span>
                                <span>{word.category}</span>
                              </span>
                              <span className="a-flash-word">{word.english}</span>
                              <span className="a-flip-example">{word.exampleDe}</span>
                              <span className="a-flip-hint">Click for German</span>
                            </div>
                          </div>
                        </div>

                        <div className="a-flash-actions">
                          <button
                            onClick={() => toggleFavorite(word._id)}
                            className={favorites.includes(word._id) ? "hearted" : ""}
                          >
                            {favorites.includes(word._id) ? "♥ Saved" : "♡ Save"}
                          </button>
                          <button
                            onClick={() => toggleKnown(word._id)}
                            className={known.includes(word._id) ? "known" : ""}
                          >
                            {known.includes(word._id) ? "✓ Known" : "Mark Known"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="a-empty">
                  No cards yet. Search words in the German Dictionary to automatically build your deck.
                </div>
              )}

              <div className="a-pagination">
                <button
                  disabled={page === 0}
                  onClick={() => {
                    setPage(page - 1);
                    setFlipped([]);
                  }}
                >
                  &larr; Previous
                </button>
                <span>
                  Page {page + 1} of {pageCount}
                </span>
                <button
                  disabled={page >= pageCount - 1}
                  onClick={() => {
                    setPage(page + 1);
                    setFlipped([]);
                  }}
                >
                  Next &rarr;
                </button>
              </div>
            </>
          )}

          {section === "sprint" && (
            <>
              <div className="a-page-head">
                <span className="a-eyebrow">Der · Die · Das</span>
                <h1>Article Sprint</h1>
                <p>Pick the right German article to build muscle memory. No exam tokens required.</p>
              </div>

              {currentSprintWord ? (
                <div className="a-sprint-card">
                  <div className="a-sprint-meta">
                    <span>
                      Word {(sprintIndex % sprintWords.length) + 1} of {sprintWords.length}
                    </span>
                    <span className="a-sprint-xp">{sprintXp} XP</span>
                  </div>

                  <div className="a-sprint-prompt">
                    <p className="a-sprint-noun">___ {currentSprintWord.word}</p>
                    <p className="a-sprint-en">{currentSprintWord.english}</p>
                  </div>

                  <div
                    className={`a-sprint-feedback ${
                      sprintFeedback ? (sprintFeedback.ok ? "ok" : "err") : ""
                    }`}
                  >
                    {sprintFeedback?.text}
                  </div>

                  <div className="a-sprint-buttons">
                    {["der", "die", "das"].map((art) => (
                      <button
                        key={art}
                        className="a-sprint-btn"
                        onClick={() => handleArticleGuess(art)}
                      >
                        {art}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="a-empty">
                  No nouns in your database yet. Search a few German nouns (like Krankenhaus, Beruf, Ausbildung) in the Dictionary to unlock Article Sprint.
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}