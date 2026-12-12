"use client";

/**
 * Shared level picker (A1 / A2 / B1 / B2) used by both exam boards:
 *   Mode/Goethe/Stages/page.tsx
 *   Mode/Telc/Stages/page.tsx
 *
 * Clicking a level opens a ticket confirmation popup.
 * Launching the exam uses 1 of 8 tickets.
 * The ticket count is saved in the browser (localStorage) for now.
 * Later, replace readTickets / saveTickets with your real ticket data.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./stage.css";

export type StageLevel = {
  code: "A1" | "A2" | "B1" | "B2";
  href: string;
  name: string;
  description: string;
  meta: string[];
  ready: boolean; // not used for the cards any more, kept so the Stages pages still compile
};

type Props = {
  boardName: string; // "Goethe" or "Telc"
  backHref: string;
  backLabel: string;
  levels: StageLevel[];
};

const TOTAL_TICKETS = 8;
const TICKET_KEY = "exam-tickets-left";

function readTickets(): number {
  try {
    const raw = window.localStorage.getItem(TICKET_KEY);
    if (raw === null) return TOTAL_TICKETS;
    const n = Number(raw);
    if (!Number.isFinite(n)) return TOTAL_TICKETS;
    return Math.min(TOTAL_TICKETS, Math.max(0, Math.floor(n)));
  } catch {
    return TOTAL_TICKETS;
  }
}

function saveTickets(n: number) {
  try {
    window.localStorage.setItem(TICKET_KEY, String(n));
  } catch {
    // storage blocked: the count just will not be remembered
  }
}

export default function StageSelect({ boardName, backHref, backLabel, levels }: Props) {
  const router = useRouter();

  const [tickets, setTickets] = useState(TOTAL_TICKETS);
  const [selected, setSelected] = useState<StageLevel | null>(null);
  const [launching, setLaunching] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const launchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // read the saved ticket count once, after the page has loaded in the browser
  useEffect(() => {
    setTickets(readTickets());
  }, []);

  // clean up the timer if the page is closed early
  useEffect(() => {
    return () => {
      if (launchTimer.current) clearTimeout(launchTimer.current);
    };
  }, []);

  // Escape key closes the popup
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  function openConfirm(level: StageLevel) {
    if (launching) return;
    setSelected(level);
  }

  function closeConfirm() {
    setSelected(null);
  }

  function handleLaunch() {
    if (!selected || launching || tickets < 1) return;

    const target = selected;
    const left = tickets - 1;

    setLaunching(true);
    setTickets(left);
    saveTickets(left);
    setSelected(null);
    setToast(`🎟️ 1 ticket used for ${boardName} ${target.code}. ${left} of ${TOTAL_TICKETS} tickets left.`);

    // short pause so the alert can be read, then open the exam
    launchTimer.current = setTimeout(() => {
      router.push(target.href);
    }, 1500);
  }

  return (
    <div className="st-shell">
      <header className="st-topbar">
        <div className="st-topbar-inner">
          <div className="st-brand">
            <div className="st-brand-mark">DE</div>
            <div>
              <div className="st-brand-title">German Practice Exam</div>
              <div className="st-brand-sub">{boardName} format &bull; Unofficial AI Training</div>
            </div>
          </div>

          <div className="st-topbar-right">
            <span className="st-ticket-badge" aria-label={`${tickets} of ${TOTAL_TICKETS} tickets available`}>
              🎟️ {tickets} / {TOTAL_TICKETS} tickets
            </span>
            <Link href={backHref} className="st-back">
              &larr; {backLabel}
            </Link>
          </div>
        </div>
      </header>

      <main className="st-main">
        <section className="st-hero">
          <span className="st-eyebrow">{boardName} Exam Simulator</span>
          <h1 className="st-title">TEST Choose your {boardName} level</h1>
          <p className="st-subtitle">
            Pick the CEFR level you want to practise. Each level follows the {boardName} exam format, timing and scoring.
          </p>
        </section>

        <section className="st-grid" aria-label={`${boardName} exam levels`}>
          {levels.map((s) => (
            <div
              key={s.code}
              role="button"
              tabIndex={0}
              className={`st-card is-ready accent-${s.code.toLowerCase()}`}
              onClick={() => openConfirm(s)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openConfirm(s);
                }
              }}
            >
              <div className="st-card-top">
                <span className="st-level-tag">CEFR {s.code}</span>
              </div>

              <div className="st-level-big">{s.code}</div>
              <h2 className="st-card-name">{s.name}</h2>
              <p className="st-card-desc">{s.description}</p>

              <ul className="st-meta">
                {s.meta.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>

              <div className="st-card-foot">
                <span>Start {s.code} exam</span>
                <span className="st-arrow">→</span>
              </div>
            </div>
          ))}
        </section>
      </main>

      {/* TICKET CONFIRMATION POPUP */}
      {selected && (
        <div className="st-backdrop" onClick={closeConfirm}>
          <div
            className="st-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="st-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="st-confirm-tag">
              {boardName} &bull; CEFR {selected.code}
            </span>
            <h2 id="st-confirm-title" className="st-confirm-title">
              {selected.name}
            </h2>
            <p className="st-confirm-text">Starting this exam will use 1 ticket.</p>

            <div className="st-confirm-balance">
              <span>Tickets available</span>
              <strong>
                {tickets} / {TOTAL_TICKETS}
              </strong>
            </div>

            {tickets < 1 && <p className="st-confirm-warn">You have no tickets left.</p>}

            {/* ---- your code starts here ---- */}
            <div className="exam-actions">
              <button
                type="button"
                onClick={handleLaunch}
                disabled={tickets < 1 || launching}
                className="btn-primary"
              >
                Launch Exam (1 🎟️)
              </button>
              <button
                type="button"
                onClick={() => router.push("/students")}
                className="btn-secondary"
              >
                Recent Mistakes &rarr;
              </button>
            </div>
            {/* ---- your code ends here ---- */}

            <button type="button" className="st-confirm-cancel" onClick={closeConfirm}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* SMALL ALERT */}
      {toast && (
        <div className="st-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}