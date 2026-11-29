"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import "./Practice.css";

type PracticeTab = "reading" | "listening" | "writing";
type ReadingStatus = "correct" | "wrong" | "current" | "pending";

interface ReadingPassage {
  id: string;
  level: string;
  title: string;
  text: string;
}

interface ListeningClip {
  id: string;
  category: "Announcement" | "News report" | "Weather" | "Voice message";
  level: string;
  title: string;
  german: string;
  english: string;
  accepted: string[];
}

interface WritingPrompt {
  id: string;
  kind: "Essay" | "Story" | "Leave letter" | "Request letter";
  level: string;
  title: string;
  instruction: string;
  minimumWords: number;
}

interface WritingMatch {
  message: string;
  offset: number;
  length: number;
  replacements: { value: string }[];
  rule?: { issueType?: string; category?: { name?: string } };
}

const READING_PASSAGES: ReadingPassage[] = [
  {
    id: "morning-routine",
    level: "A1",
    title: "Mein Tagesablauf",
    text: "Ich stehe jeden Morgen um sieben Uhr auf. Danach frühstücke ich mit meiner Familie. Um acht Uhr fahre ich mit dem Bus zur Arbeit. Am Abend lerne ich Deutsch und lese ein Buch. Um zehn Uhr gehe ich schlafen.",
  },
  {
    id: "weekend-trip",
    level: "A2",
    title: "Ein Ausflug am Wochenende",
    text: "Am letzten Samstag habe ich mit meinen Freunden einen Ausflug gemacht. Wir sind früh mit dem Zug nach Köln gefahren. Dort haben wir den Dom besucht und viele Fotos gemacht. Zum Mittagessen haben wir in einem kleinen Restaurant gesessen. Das Wetter war schön und alle hatten viel Spaß.",
  },
  {
    id: "city-transport",
    level: "B1",
    title: "Öffentliche Verkehrsmittel in der Stadt",
    text: "Viele Menschen benutzen täglich öffentliche Verkehrsmittel, weil sie damit Zeit und Geld sparen können. Busse und Bahnen reduzieren außerdem den Verkehr und die Luftverschmutzung. Damit mehr Menschen auf das Auto verzichten, müssen die Verbindungen zuverlässig und bezahlbar sein. Eine gute Planung macht das Leben in der Stadt einfacher.",
  },
];

const LISTENING_LIBRARY: ListeningClip[] = [
  {
    id: "station-platform",
    category: "Announcement",
    level: "A1",
    title: "At the train station",
    german: "Achtung, eine wichtige Durchsage. Der Zug nach München fährt heute zehn Minuten später ab. Bitte warten Sie am Gleis drei. Wir bitten um Entschuldigung.",
    english: "Attention, an important announcement. The train to Munich is departing ten minutes late today. Please wait at platform three. We apologise for the inconvenience.",
    accepted: [
      "Attention, an important announcement. The train to Munich is leaving ten minutes late today. Please wait at platform three. We apologise.",
      "The train to Munich will depart ten minutes late today. Passengers should wait at platform three. We are sorry for the inconvenience.",
    ],
  },
  {
    id: "airport-gate",
    category: "Announcement",
    level: "A2",
    title: "Airport gate change",
    german: "Der Flug LH 204 nach Berlin hat ein neues Abfluggate. Bitte gehen Sie jetzt zu Gate zwölf. Das Boarding beginnt in zwanzig Minuten.",
    english: "Flight LH 204 to Berlin has a new departure gate. Please go to Gate 12 now. Boarding begins in twenty minutes.",
    accepted: ["The departure gate for flight LH 204 to Berlin has changed. Please proceed to gate twelve. Boarding will start in twenty minutes."],
  },
  {
    id: "local-news",
    category: "News report",
    level: "B1",
    title: "A new public library",
    german: "In der Innenstadt wurde heute eine neue öffentliche Bibliothek eröffnet. Besucher können dort Bücher ausleihen, kostenlos das Internet nutzen und an Sprachkursen teilnehmen. Die Bibliothek ist von Montag bis Samstag geöffnet.",
    english: "A new public library was opened in the city centre today. Visitors can borrow books, use the internet for free and take part in language courses there. The library is open from Monday to Saturday.",
    accepted: ["Today a new public library opened downtown. Visitors can borrow books, use free internet and attend language classes. It is open Monday through Saturday."],
  },
  {
    id: "sports-news",
    category: "News report",
    level: "B1",
    title: "Community sports centre",
    german: "Die Stadt hat beschlossen, ein neues Sportzentrum im Süden zu bauen. Das Projekt soll im nächsten Frühjahr beginnen. Neben einem Schwimmbad wird es mehrere Hallen für verschiedene Sportarten geben.",
    english: "The city has decided to build a new sports centre in the south. The project is due to begin next spring. In addition to a swimming pool, there will be several halls for different sports.",
    accepted: ["The city decided to construct a new sports centre in the southern area. Work should start next spring. It will include a swimming pool and several sports halls."],
  },
  {
    id: "weather-berlin",
    category: "Weather",
    level: "A1",
    title: "Weather in Berlin",
    german: "Guten Morgen. In Berlin ist es heute kühl und windig. Am Nachmittag kommt die Sonne heraus. Die Temperatur liegt bei sechzehn Grad. Nehmen Sie am Abend eine Jacke mit.",
    english: "Good morning. It is cool and windy in Berlin today. The sun will come out in the afternoon. The temperature is sixteen degrees. Take a jacket with you this evening.",
    accepted: ["Good morning. Berlin is cool and windy today. It will become sunny in the afternoon. It is sixteen degrees. Bring a jacket this evening."],
  },
  {
    id: "weather-hamburg",
    category: "Weather",
    level: "B1",
    title: "Weekend forecast for Hamburg",
    german: "Am Wochenende bleibt das Wetter in Hamburg wechselhaft. Am Samstag kann es vormittags regnen, später wird es jedoch trockener. Am Sonntag erwarten wir längere sonnige Abschnitte und Temperaturen bis zu zwanzig Grad.",
    english: "The weather in Hamburg will remain changeable this weekend. It may rain on Saturday morning, but it will become drier later. On Sunday, we expect longer sunny periods and temperatures of up to twenty degrees.",
    accepted: ["Hamburg will have changeable weather this weekend. There may be rain on Saturday morning, followed by drier weather. Sunday should be sunnier, with temperatures reaching twenty degrees."],
  },
  {
    id: "friend-voicemail",
    category: "Voice message",
    level: "A2",
    title: "A message from a friend",
    german: "Hallo Anna, hier ist Maria. Ich kann heute leider nicht zum Deutschkurs kommen, weil ich einen Arzttermin habe. Kannst du mir bitte später die Hausaufgaben schicken? Vielen Dank und bis morgen!",
    english: "Hello Anna, this is Maria. Unfortunately, I cannot come to German class today because I have a doctor's appointment. Could you please send me the homework later? Thank you very much and see you tomorrow!",
    accepted: ["Hi Anna, it's Maria. I can't attend German class today because I have a doctor's appointment. Could you send me the homework later? Thanks and see you tomorrow."],
  },
  {
    id: "doctor-appointment",
    category: "Voice message",
    level: "B1",
    title: "Changing an appointment",
    german: "Guten Tag, hier spricht die Praxis Schneider. Ihr Termin am Donnerstag muss leider verschoben werden. Wir können Ihnen stattdessen Freitag um halb elf anbieten. Bitte rufen Sie uns zurück, um den neuen Termin zu bestätigen.",
    english: "Hello, this is Schneider Medical Practice. Unfortunately, your appointment on Thursday has to be rescheduled. We can offer you Friday at 10:30 instead. Please call us back to confirm the new appointment.",
    accepted: ["Good day, this is the Schneider clinic. Your Thursday appointment needs to be changed. We can offer Friday at ten thirty instead. Please call back to confirm."],
  },
];

const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: "essay-education",
    kind: "Essay",
    level: "B1",
    title: "Online lernen oder im Klassenzimmer?",
    instruction: "Schreiben Sie einen kurzen Aufsatz über Online-Unterricht. Nennen Sie zwei Vorteile und einen Nachteil. Schreiben Sie auch Ihre eigene Meinung und begründen Sie sie.",
    minimumWords: 100,
  },
  {
    id: "essay-environment",
    kind: "Essay",
    level: "B1",
    title: "Umweltschutz im Alltag",
    instruction: "Erklären Sie, wie Menschen im Alltag die Umwelt schützen können. Nennen Sie konkrete Beispiele und beschreiben Sie, was Sie persönlich tun.",
    minimumWords: 100,
  },
  {
    id: "story-holiday",
    kind: "Story",
    level: "A2",
    title: "Ein unerwarteter Tag",
    instruction: "Schreiben Sie eine kurze Geschichte über einen Tag, an dem etwas Unerwartetes passiert ist. Was ist passiert? Wer war dabei? Wie endete der Tag?",
    minimumWords: 70,
  },
  {
    id: "story-travel",
    kind: "Story",
    level: "B1",
    title: "Meine erste Reise allein",
    instruction: "Erzählen Sie von Ihrer ersten Reise allein oder erfinden Sie eine Geschichte. Beschreiben Sie die Vorbereitung, ein Problem unterwegs und Ihre Gefühle.",
    minimumWords: 100,
  },
  {
    id: "leave-letter",
    kind: "Leave letter",
    level: "A2",
    title: "Entschuldigung wegen Krankheit",
    instruction: "Schreiben Sie eine höfliche Nachricht an Ihre Lehrerin oder Ihren Lehrer. Erklären Sie, dass Sie krank sind, heute nicht am Unterricht teilnehmen können und fragen Sie nach den Hausaufgaben.",
    minimumWords: 60,
  },
  {
    id: "leave-work",
    kind: "Leave letter",
    level: "B1",
    title: "Urlaubsantrag an den Arbeitgeber",
    instruction: "Schreiben Sie eine formelle E-Mail an Ihre Vorgesetzte oder Ihren Vorgesetzten. Bitten Sie um drei Urlaubstage, nennen Sie die gewünschten Daten und erklären Sie kurz den Grund.",
    minimumWords: 80,
  },
  {
    id: "request-appointment",
    kind: "Request letter",
    level: "A2",
    title: "Einen Termin vereinbaren",
    instruction: "Schreiben Sie eine E-Mail an eine Arztpraxis. Bitten Sie um einen Termin, beschreiben Sie kurz Ihr Anliegen und nennen Sie Ihre verfügbaren Tage.",
    minimumWords: 60,
  },
  {
    id: "request-information",
    kind: "Request letter",
    level: "B1",
    title: "Informationen über einen Sprachkurs",
    instruction: "Schreiben Sie an eine Sprachschule. Fragen Sie nach Kurszeiten, Gebühren, Unterrichtsmaterialien und dem nächsten Starttermin.",
    minimumWords: 80,
  },
];

function normalizeWord(word: string): string {
  return word.toLocaleLowerCase("de-DE").replace(/[.,!?;:"„“()]/g, "").replace(/ß/g, "ss").trim();
}

function similarityScore(userText: string, references: string[]): number {
  const tokenize = (value: string) =>
    value.toLocaleLowerCase("en-US").replace(/[^a-z0-9\s']/g, " ").split(/\s+/).filter(Boolean);
  const userWords = new Set(tokenize(userText));
  if (userWords.size === 0) return 0;

  return Math.max(
    ...references.map((reference) => {
      const expectedWords = new Set(tokenize(reference));
      const overlap = [...userWords].filter((word) => expectedWords.has(word)).length;
      const precision = overlap / userWords.size;
      const recall = overlap / Math.max(1, expectedWords.size);
      return precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    })
  );
}

export default function PracticePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PracticeTab>("reading");

  // Reading
  const [readingId, setReadingId] = useState(READING_PASSAGES[0].id);
  const [finalSpeech, setFinalSpeech] = useState("");
  const [interimSpeech, setInterimSpeech] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [readingFinished, setReadingFinished] = useState(false);
  const [readingError, setReadingError] = useState("");
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Listening
  const [audioCategory, setAudioCategory] = useState("All topics");
  const [clipId, setClipId] = useState(LISTENING_LIBRARY[0].id);
  const [englishAnswer, setEnglishAnswer] = useState("");
  const [listeningResult, setListeningResult] = useState<{ score: number; status: "correct" | "partial" | "incorrect" } | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(0.9);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Writing
  const [promptId, setPromptId] = useState(WRITING_PROMPTS[0].id);
  const [writingText, setWritingText] = useState("");
  const [writingMatches, setWritingMatches] = useState<WritingMatch[]>([]);
  const [correctedText, setCorrectedText] = useState("");
  const [writingError, setWritingError] = useState("");
  const [isCheckingWriting, setIsCheckingWriting] = useState(false);
  const [writingChecked, setWritingChecked] = useState(false);

  const selectedReading = READING_PASSAGES.find((i) => i.id === readingId) ?? READING_PASSAGES[0];
  const selectedClip = LISTENING_LIBRARY.find((i) => i.id === clipId) ?? LISTENING_LIBRARY[0];
  const selectedPrompt = WRITING_PROMPTS.find((i) => i.id === promptId) ?? WRITING_PROMPTS[0];
  const visibleClips = audioCategory === "All topics"
    ? LISTENING_LIBRARY
    : LISTENING_LIBRARY.filter((c) => c.category === audioCategory);

  const fullSpeech = `${finalSpeech} ${interimSpeech}`.trim();
  const finalWords = finalSpeech.split(/\s+/).filter(Boolean);
  const allSpokenWords = fullSpeech.split(/\s+/).filter(Boolean);
  const readingParts = selectedReading.text.split(/(\s+)/);
  const readingProgress = Math.min(100, Math.round((finalWords.length / Math.max(1, selectedReading.text.split(/\s+/).length)) * 100));
  const writingWordCount = writingText.trim() ? writingText.trim().split(/\s+/).length : 0;

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const refreshVoices = () => setAvailableVoices(window.speechSynthesis.getVoices());
    refreshVoices();
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refreshVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  const stopReading = () => {
    recognitionRef.current?.stop();
    setIsReading(false);
    setReadingFinished(true);
  };

  const resetReading = () => {
    recognitionRef.current?.stop();
    setIsReading(false);
    setReadingFinished(false);
    setFinalSpeech("");
    setInterimSpeech("");
    setReadingError("");
  };

  const startReading = () => {
    setReadingError("");
    setReadingFinished(false);
    setFinalSpeech("");
    setInterimSpeech("");
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) {
      setReadingError("Live reading feedback requires Chrome or Edge.");
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "de-DE";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event: any) => {
      const finals: string[] = [];
      const interims: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const spoken = event.results[i][0]?.transcript?.trim();
        if (!spoken) continue;
        if (event.results[i].isFinal) finals.push(spoken);
        else interims.push(spoken);
      }
      setFinalSpeech(finals.join(" "));
      setInterimSpeech(interims.join(" "));
    };
    recognition.onerror = (e: any) => {
      setReadingError(e.error === "not-allowed" ? "Microphone permission was blocked." : `Speech error: ${e.error}`);
      setIsReading(false);
    };
    recognition.onend = () => setIsReading(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsReading(true);
    } catch {
      setReadingError("Could not start microphone.");
    }
  };

  const playGermanAudio = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(selectedClip.german);
    utterance.lang = "de-DE";
    utterance.rate = playbackRate;
    const germanVoice = availableVoices.find((v) => v.lang.toLowerCase().startsWith("de"));
    if (germanVoice) utterance.voice = germanVoice;
    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopGermanAudio = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setIsPlayingAudio(false);
  };

  const changeClipCategory = (category: string) => {
    setAudioCategory(category);
    const nextClip = category === "All topics"
      ? LISTENING_LIBRARY[0]
      : LISTENING_LIBRARY.find((c) => c.category === category) ?? LISTENING_LIBRARY[0];
    setClipId(nextClip.id);
    setEnglishAnswer("");
    setListeningResult(null);
    setShowTranscript(false);
    stopGermanAudio();
  };

  const checkListeningAnswer = () => {
    if (!englishAnswer.trim()) return;
    const score = similarityScore(englishAnswer, [selectedClip.english, ...selectedClip.accepted]);
    setListeningResult({
      score: Math.round(score * 100),
      status: score >= 0.78 ? "correct" : score >= 0.48 ? "partial" : "incorrect",
    });
    setShowTranscript(true);
  };

  const checkGermanWriting = async () => {
    if (!writingText.trim()) return;
    setIsCheckingWriting(true);
    setWritingError("");
    setWritingMatches([]);
    setCorrectedText("");
    setWritingChecked(false);
    try {
      const response = await fetch("/api/practice/writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: writingText }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not check writing.");
      setWritingMatches(payload.matches ?? []);
      setCorrectedText(payload.correctedText ?? writingText);
      setWritingChecked(true);
    } catch (err) {
      setWritingError(err instanceof Error ? err.message : "Could not connect to writing checker.");
    } finally {
      setIsCheckingWriting(false);
    }
  };

  const readingWordMarkup = useMemo(() => {
    let wordIndex = 0;
    return readingParts.map((part, index) => {
      if (/^\s+$/.test(part)) return <span key={`s-${index}`}>{part}</span>;
      const expected = normalizeWord(part);
      const finalWord = finalWords[wordIndex];
      const currentWord = allSpokenWords[wordIndex];
      let status: ReadingStatus = "pending";
      if (finalWord) status = normalizeWord(finalWord) === expected ? "correct" : "wrong";
      else if (currentWord && interimSpeech) status = "current";
      else if (readingFinished) status = "wrong";
      wordIndex += 1;
      return (
        <span key={`w-${index}`} className={`p-word ${status}`}>
          {part}
        </span>
      );
    });
  }, [readingParts, finalWords, allSpokenWords, interimSpeech, readingFinished]);

  const sectionTitle =
    activeTab === "reading" ? "Reading & Pronunciation" :
    activeTab === "listening" ? "Listening Comprehension" : "Writing Studio";

  return (
    <main className="practice-shell">
      <aside className="p-sidebar">
        <button className="p-back-btn" onClick={() => router.push("/students")}>
          &larr; Back to Hub
        </button>

        <div className="p-brand">
          <div className="p-brand-mark">DE</div>
          <div className="p-brand-text">Practice</div>
        </div>

        <div className="p-side-label">Practice Space</div>
        <button className={`p-nav-link ${activeTab === "reading" ? "active" : ""}`} onClick={() => setActiveTab("reading")}>
          <span>Reading</span>
          <span className="p-nav-sub">Speak</span>
        </button>
        <button className={`p-nav-link ${activeTab === "listening" ? "active" : ""}`} onClick={() => setActiveTab("listening")}>
          <span>Listening</span>
          <span className="p-nav-sub">Audio</span>
        </button>
        <button className={`p-nav-link ${activeTab === "writing" ? "active" : ""}`} onClick={() => setActiveTab("writing")}>
          <span>Writing</span>
          <span className="p-nav-sub">Grammar</span>
        </button>

        <div className="p-sidebar-foot">
          <span className="p-level-badge">A1 – B1</span>
          <p>Self-paced reading, listening, and writing drills.</p>
        </div>
      </aside>

      <section className="p-main">
        <header className="p-topbar">
          <div>
            <span className="p-eyebrow">Practice Space</span>
            <div className="p-top-title">{sectionTitle}</div>
          </div>
          <div className="p-sync-pill">
            <span className="p-dot" /> Live Feedback Ready
          </div>
        </header>

        <div className="p-content">
          {activeTab === "reading" && (
            <div className="p-grid">
              <div className="p-card">
                <div className="p-card-head">
                  <div>
                    <span className="p-eyebrow">Read Aloud</span>
                    <h2>Pronunciation Practice</h2>
                    <p>Speak the German paragraph clearly to check each word in real time.</p>
                  </div>
                  <span className="p-pill">{selectedReading.level}</span>
                </div>

                <div className="p-controls-row">
                  <div className="p-field">
                    <label>Choose a paragraph</label>
                    <select className="p-select" value={readingId} onChange={(e) => { resetReading(); setReadingId(e.target.value); }}>
                      {READING_PASSAGES.map((p) => (
                        <option key={p.id} value={p.id}>{p.title} · {p.level}</option>
                      ))}
                    </select>
                  </div>
                  <div className="p-btn-row">
                    {!isReading ? (
                      <button type="button" className="p-btn-primary" onClick={startReading}>🎙 Start</button>
                    ) : (
                      <button type="button" className="p-btn-danger" onClick={stopReading}>■ Stop</button>
                    )}
                    <button type="button" className="p-btn-secondary" onClick={resetReading}>Reset</button>
                  </div>
                </div>

                <div className="p-passage-box">
                  <div className="p-passage-meta">
                    <span>{selectedReading.title}</span>
                    <span className="p-eyebrow">German Text</span>
                  </div>
                  <p className="p-passage-text">{readingWordMarkup}</p>
                  <div className="p-legend">
                    <span><i className="p-swatch green" /> Correct</span>
                    <span><i className="p-swatch red" /> Not matched</span>
                    <span><i className="p-swatch sky" /> Listening</span>
                  </div>
                </div>

                {readingError && <div className="p-alert err">{readingError}</div>}

                <div className="p-progress-wrap">
                  <div className="p-progress-head">
                    <span>Recognised Progress</span>
                    <span>{readingProgress}%</span>
                  </div>
                  <div className="p-progress-track">
                    <div className="p-progress-fill" style={{ width: `${readingProgress}%` }} />
                  </div>
                  <p className="p-transcript">{fullSpeech || "Your recognised German speech will appear here..."}</p>
                </div>
              </div>

              <aside className="p-side-stack">
                <div className="p-card">
                  <span className="p-eyebrow">How it works</span>
                  <ol className="p-step-list">
                    <li><span className="p-step-num">1</span>Allow microphone access when clicking Start.</li>
                    <li><span className="p-step-num">2</span>Read at a steady, natural pace in German.</li>
                    <li><span className="p-step-num">3</span>Green words matched; red words need another try.</li>
                  </ol>
                </div>
              </aside>
            </div>
          )}

          {activeTab === "listening" && (
            <div className="p-grid">
              <div className="p-card">
                <div className="p-card-head">
                  <div>
                    <span className="p-eyebrow">Audio Library</span>
                    <h2>Listen &amp; Translate</h2>
                    <p>Play the German clip, then write what you understood in English.</p>
                  </div>
                  <span className="p-pill">{LISTENING_LIBRARY.length} Clips</span>
                </div>

                <div className="p-controls-2">
                  <div className="p-field">
                    <label>Category</label>
                    <select className="p-select" value={audioCategory} onChange={(e) => changeClipCategory(e.target.value)}>
                      {["All topics", "Announcement", "News report", "Weather", "Voice message"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="p-field">
                    <label>Voice Note</label>
                    <select
                      className="p-select"
                      value={clipId}
                      onChange={(e) => {
                        setClipId(e.target.value);
                        setEnglishAnswer("");
                        setListeningResult(null);
                        setShowTranscript(false);
                        stopGermanAudio();
                      }}
                    >
                      {visibleClips.map((c) => (
                        <option key={c.id} value={c.id}>{c.title} · {c.level}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-audio-box">
                  <div className="p-audio-icon">{isPlayingAudio ? "🔊" : "🎧"}</div>
                  <h3 style={{ margin: "0 0 12px" }}>{selectedClip.title}</h3>
                  <div className="p-btn-row" style={{ justifyContent: "center" }}>
                    <button type="button" className="p-btn-primary" onClick={playGermanAudio} disabled={isPlayingAudio}>
                      ▶ Play German Audio
                    </button>
                    <button type="button" className="p-btn-secondary" onClick={stopGermanAudio}>■ Stop</button>
                  </div>
                  <label className="p-speed-row">
                    Speed
                    <input type="range" min="0.7" max="1.1" step="0.1" value={playbackRate} onChange={(e) => setPlaybackRate(Number(e.target.value))} />
                    <span>{playbackRate.toFixed(1)}×</span>
                  </label>
                </div>

                <div className="p-field">
                  <label>Your English Answer</label>
                  <textarea
                    className="p-textarea"
                    rows={4}
                    value={englishAnswer}
                    onChange={(e) => { setEnglishAnswer(e.target.value); setListeningResult(null); }}
                    placeholder="Type the meaning in English..."
                  />
                </div>

                <div style={{ marginTop: "14px", display: "flex", justifyContent: "flex-end" }}>
                  <button type="button" className="p-btn-primary" onClick={checkListeningAnswer} disabled={!englishAnswer.trim()}>
                    Check Answer
                  </button>
                </div>

                {listeningResult && (
                  <div className={`p-alert ${listeningResult.status === "correct" ? "ok" : listeningResult.status === "partial" ? "warn" : "err"}`}>
                    <strong>Similarity: {listeningResult.score}%</strong>
                    <div style={{ marginTop: "8px" }}>
                      <button type="button" className="p-btn-secondary" onClick={() => setShowTranscript((v) => !v)}>
                        {showTranscript ? "Hide" : "Show"} Reference Translation
                      </button>
                    </div>
                    {showTranscript && <p style={{ marginTop: "10px" }}>{selectedClip.english}</p>}
                  </div>
                )}
              </div>

              <aside className="p-side-stack">
                <div className="p-card">
                  <span className="p-eyebrow">Topics</span>
                  <div className="p-cat-list">
                    {["Announcement", "News report", "Weather", "Voice message"].map((cat) => (
                      <button key={cat} className={`p-cat-btn ${audioCategory === cat ? "active" : ""}`} onClick={() => changeClipCategory(cat)}>
                        <span>{cat}</span>
                        <span>{LISTENING_LIBRARY.filter((c) => c.category === cat).length}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          )}

          {activeTab === "writing" && (
            <div className="p-grid">
              <div className="p-card">
                <div className="p-card-head">
                  <div>
                    <span className="p-eyebrow">Write in German</span>
                    <h2>Writing Correction Studio</h2>
                    <p>Select a prompt, write in German, and check grammar and spelling.</p>
                  </div>
                  <span className="p-pill">{writingWordCount} / {selectedPrompt.minimumWords} words</span>
                </div>

                <div className="p-controls-2">
                  <div className="p-field">
                    <label>Writing Type</label>
                    <select
                      className="p-select"
                      value={selectedPrompt.kind}
                      onChange={(e) => {
                        const next = WRITING_PROMPTS.find((p) => p.kind === e.target.value);
                        if (next) { setPromptId(next.id); setWritingChecked(false); }
                      }}
                    >
                      {["Essay", "Story", "Leave letter", "Request letter"].map((k) => <option key={k}>{k}</option>)}
                    </select>
                  </div>
                  <div className="p-field">
                    <label>Topic</label>
                    <select className="p-select" value={promptId} onChange={(e) => { setPromptId(e.target.value); setWritingChecked(false); }}>
                      {WRITING_PROMPTS.filter((p) => p.kind === selectedPrompt.kind).map((p) => (
                        <option key={p.id} value={p.id}>{p.title} · {p.level}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-prompt-box">
                  <span className="p-eyebrow">{selectedPrompt.kind} · {selectedPrompt.level}</span>
                  <h3>{selectedPrompt.title}</h3>
                  <p>{selectedPrompt.instruction}</p>
                </div>

                <div className="p-field">
                  <label>Your German Response</label>
                  <textarea
                    className="p-textarea"
                    rows={10}
                    value={writingText}
                    onChange={(e) => { setWritingText(e.target.value); setWritingChecked(false); }}
                    placeholder="Schreiben Sie Ihre Antwort auf Deutsch..."
                  />
                </div>

                <div style={{ marginTop: "14px", display: "flex", justifyContent: "flex-end" }}>
                  <button type="button" className="p-btn-primary" onClick={checkGermanWriting} disabled={isCheckingWriting || !writingText.trim()}>
                    {isCheckingWriting ? "Checking..." : "Check My German"}
                  </button>
                </div>

                {writingError && <div className="p-alert err">{writingError}</div>}

                {writingChecked && (
                  <div style={{ marginTop: "20px" }}>
                    <span className="p-eyebrow">{writingMatches.length} {writingMatches.length === 1 ? "Issue" : "Issues"} Found</span>
                    {writingMatches.length === 0 ? (
                      <div className="p-alert ok">No grammar or spelling issues found.</div>
                    ) : (
                      writingMatches.map((m, idx) => (
                        <div className="p-issue-card" key={`${m.offset}-${idx}`}>
                          <div style={{ fontSize: "12px", color: "#d1d5db" }}>{m.message}</div>
                          <div className="p-chip-row">
                            <span className="p-chip-bad">{writingText.slice(m.offset, m.offset + m.length) || "(missing)"}</span>
                            {m.replacements.slice(0, 3).map((r) => (
                              <span key={r.value} className="p-chip-good">{r.value || "(delete)"}</span>
                            ))}
                          </div>
                        </div>
                      ))
                    )}

                    {correctedText && correctedText !== writingText && (
                      <div className="p-alert ok" style={{ marginTop: "14px" }}>
                        <strong>Suggested Correction:</strong>
                        <p style={{ margin: "8px 0 12px", whiteSpace: "pre-wrap" }}>{correctedText}</p>
                        <button type="button" className="p-btn-secondary" onClick={() => setWritingText(correctedText)}>
                          Apply Correction
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <aside className="p-side-stack">
                <div className="p-card">
                  <span className="p-eyebrow">Writing Checklist</span>
                  <ol className="p-step-list">
                    <li><span className="p-step-num">1</span>Use capital letters for all German nouns.</li>
                    <li><span className="p-step-num">2</span>Keep the conjugated verb in the right position.</li>
                    <li><span className="p-step-num">3</span>Check articles, cases, and verb endings.</li>
                    <li><span className="p-step-num">4</span>Include a clear greeting and closing for letters.</li>
                  </ol>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}