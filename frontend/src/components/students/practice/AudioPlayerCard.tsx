"use client";

import { useEffect, useRef, useState } from "react";

interface AudioPlayerCardProps {
  audioUrl: string | null;
  audioText: string | null;
  maxAudioPlays: number;
  submitted: boolean;
}

const WAVE_HEIGHTS = [10, 18, 13, 24, 16, 22, 11, 25, 19, 14, 23, 12, 20, 15, 22, 11];

export default function AudioPlayerCard({
  audioUrl,
  audioText,
  maxAudioPlays,
  submitted,
}: AudioPlayerCardProps) {
  const [speed, setSpeed] = useState<0.85 | 1.0>(1.0);
  const [playsUsed, setPlaysUsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ttsUnsupported, setTtsUnsupported] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  function cleanupExternalPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function stopPlayback() {
    cleanupExternalPlayback();
    setIsPlaying(false);
  }

  useEffect(() => {
    return () => {
      cleanupExternalPlayback();
    };
  }, []);

  const remaining = Math.max(0, maxAudioPlays - playsUsed);
  const isLocked = !submitted && remaining === 0 && !isPlaying;

  function pickGermanVoice(): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang.toLowerCase() === "de-de") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("de")) ||
      null
    );
  }

  function handleTogglePlay() {
    if (isPlaying) {
      stopPlayback();
      setProgress(0);
      return;
    }

    if (isLocked) return;

    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.playbackRate = speed;
      audioRef.current = audio;

      audio.ontimeupdate = () => {
        if (audio.duration > 0) {
          setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
        }
      };
      audio.onended = () => {
        setIsPlaying(false);
        setProgress(100);
        audioRef.current = null;
      };
      audio.onerror = () => {
        setIsPlaying(false);
        audioRef.current = null;
      };

      setPlaysUsed((prev) => prev + 1);
      setIsPlaying(true);
      setProgress(0);
      audio.play().catch(() => {
        setIsPlaying(false);
      });
      return;
    }

    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !audioText
    ) {
      setTtsUnsupported(true);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(audioText);
    utterance.lang = "de-DE";
    utterance.rate = speed;
    const germanVoice = pickGermanVoice();
    if (germanVoice) {
      utterance.voice = germanVoice;
    }

    // Estimate duration for smooth progress bar fallback
    const words = audioText.trim().split(/\s+/).filter(Boolean).length;
    const estimatedMs = Math.max(2500, ((words / 2.2) * 1000) / speed);
    const startTs = Date.now();

    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTs;
      const pct = Math.min(96, Math.round((elapsed / estimatedMs) * 100));
      setProgress(pct);
    }, 120);

    utterance.onboundary = (ev) => {
      if (audioText.length > 0 && typeof ev.charIndex === "number") {
        const pct = Math.min(98, Math.round((ev.charIndex / audioText.length) * 100));
        setProgress((prev) => Math.max(prev, pct));
      }
    };

    utterance.onend = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPlaying(false);
      setProgress(100);
    };

    utterance.onerror = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPlaying(false);
    };

    setPlaysUsed((prev) => prev + 1);
    setIsPlaying(true);
    setProgress(2);
    window.speechSynthesis.speak(utterance);
  }

  const ruleText = submitted
    ? "Replay unlocked after submission"
    : maxAudioPlays === 1
      ? remaining === 1
        ? "1 play left — played ONCE like the real exam"
        : "0 plays left — audio locked until you submit"
      : `${remaining} of ${maxAudioPlays} plays left`;

  return (
    <div className="pr-audio-card">
      <div className="pr-audio-top">
        <div className="pr-skill-title-wrap">
          <span className="pr-track-badge">German Audio · de-DE</span>
          <span
            className={`pr-type-pill ${
              submitted ? "emerald" : remaining === 0 ? "amber" : "cyan"
            }`}
          >
            {ruleText}
          </span>
        </div>

        <div className="pr-segmented" role="group" aria-label="Playback speed">
          {([0.85, 1.0] as const).map((rate) => (
            <button
              key={rate}
              type="button"
              disabled={isPlaying}
              onClick={() => setSpeed(rate)}
              className={`pr-seg-btn ${speed === rate ? "active" : ""}`}
            >
              {rate === 0.85 ? "0.85x" : "1.0x"}
            </button>
          ))}
        </div>
      </div>

      <div className="pr-audio-controls">
        <button
          type="button"
          onClick={handleTogglePlay}
          disabled={isLocked}
          className={`pr-play-btn ${isPlaying ? "playing" : ""}`}
        >
          {isPlaying ? (
            <>
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 6h12v12H6z" />
              </svg>
              <span>Stop</span>
            </>
          ) : (
            <>
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{isLocked ? "Play Locked" : "Play Audio"}</span>
            </>
          )}
        </button>

        <div className="pr-waveform" aria-hidden="true">
          {WAVE_HEIGHTS.map((h, i) => (
            <span
              key={i}
              className={`pr-wave-bar ${isPlaying ? "active" : ""}`}
              style={{
                height: `${h}px`,
                animationDelay: `${(i % 5) * 0.12}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="pr-audio-progress-track">
        <div className="pr-audio-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {ttsUnsupported && (
        <div className="pr-field-hint err">
          German speech synthesis is unavailable in this browser.
        </div>
      )}
    </div>
  );
}
