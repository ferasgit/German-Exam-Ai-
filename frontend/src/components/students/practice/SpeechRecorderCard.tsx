"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface SpeechRecorderCardProps {
  transcript: string;
  onChangeTranscript: (nextText: string) => void;
  disabled: boolean;
}

function formatClock(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function subscribeNoop() {
  return () => {};
}

function getSpeechRecSupportSnapshot() {
  if (typeof window === "undefined") return true;
  const win = window as WindowWithSpeech;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

function getSpeechRecServerSnapshot() {
  return true;
}

export default function SpeechRecorderCard({
  transcript,
  onChangeTranscript,
  disabled,
}: SpeechRecorderCardProps) {
  const supported = useSyncExternalStore(
    subscribeNoop,
    getSpeechRecSupportSnapshot,
    getSpeechRecServerSnapshot
  );
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timerRef = useRef<number | null>(null);
  const transcriptRef = useRef(transcript);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  function cleanupRecorderHandles() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function stopRecording() {
    cleanupRecorderHandles();
    setIsRecording(false);
    setInterimText("");
  }

  useEffect(() => {
    return () => {
      cleanupRecorderHandles();
    };
  }, []);

  function handleToggleRecord() {
    if (disabled) return;
    if (isRecording) {
      stopRecording();
      return;
    }

    const win = window as WindowWithSpeech;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError("Speech recognition is not supported in this browser. Type your response below.");
      return;
    }

    setMicError(null);
    const recognition = new SpeechRec();
    recognition.lang = "de-DE";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalized = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const chunk = res[0]?.transcript || "";
        if (res.isFinal) {
          finalized += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      if (finalized.trim()) {
        const current = transcriptRef.current.trim();
        const next = current ? `${current} ${finalized.trim()}` : finalized.trim();
        onChangeTranscript(next);
      }
      setInterimText(interim);
    };

    recognition.onerror = (ev) => {
      setMicError(
        ev.error === "not-allowed"
          ? "Microphone permission was denied. You can still type your response below."
          : `Speech recognition error (${ev.error}). You can type or edit below.`
      );
      stopRecording();
    };

    recognition.onend = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    setIsRecording(true);
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);

    try {
      recognition.start();
    } catch {
      stopRecording();
      setMicError("Could not start microphone recognition. Use the text box below.");
    }
  }

  return (
    <div className="pr-mic-card">
      <div className="pr-mic-bar">
        <div className="pr-audio-controls">
          {supported && (
            <button
              type="button"
              disabled={disabled}
              onClick={handleToggleRecord}
              className={`pr-mic-btn ${isRecording ? "recording" : ""}`}
            >
              {isRecording ? (
                <>
                  <span className="pr-rec-dot" />
                  <span>Stop Recording</span>
                </>
              ) : (
                <>
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
                    />
                  </svg>
                  <span>Start Microphone (de-DE)</span>
                </>
              )}
            </button>
          )}

          <span className="pr-stepper-pill">{formatClock(elapsedSeconds)}</span>
        </div>

        {!disabled && transcript.trim().length > 0 && (
          <button
            type="button"
            onClick={() => {
              onChangeTranscript("");
              setElapsedSeconds(0);
            }}
            className="pr-btn-ghost"
            style={{ height: 36, padding: "0 12px", fontSize: 12 }}
          >
            Clear
          </button>
        )}
      </div>

      {!supported && (
        <div className="pr-field-hint err">
          Speech recognition is not supported in this browser — type your German spoken response below.
        </div>
      )}

      {micError && <div className="pr-field-hint err">{micError}</div>}

      {interimText && (
        <div className="pr-duration-pill">
          <span>Listening: “{interimText}”</span>
        </div>
      )}

      <div className="pr-form-field">
        <label className="pr-field-label">
          Spoken German Transcript {supported ? "(auto-captured or editable)" : "(fallback editor)"}
        </label>
        <textarea
          value={transcript}
          disabled={disabled}
          onChange={(e) => onChangeTranscript(e.target.value)}
          placeholder="Sprechen Sie auf Deutsch oder schreiben Sie Ihre Antwort hier..."
          className="pr-textarea"
          style={{ minHeight: 140 }}
        />
      </div>
    </div>
  );
}
