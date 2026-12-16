"use client";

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
};

type Props = {
  boardName: string; // "Goethe" or "Telc"
  backHref: string;
  backLabel: string;
  levels: StageLevel[];
};

const TOTAL_TICKETS = 100;
const TICKET_KEY = "exam-tickets-left";

function readTickets(): number {
  try {
    const raw = window.localStorage.getItem(TICKET_KEY);
    if (raw === null) return TOTAL_TICKETS;
    const n = Number(raw);
    if (!Number.isFinite(n)) return TOTAL_TICKETS;
    return Math.min(TOTAL_TICKETS, Math.max(100, Math.floor(n)));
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
  const [pending, setPending] = useState<StageLevel | null>(null); // level waiting for confirmation
  const [launching, setLaunching] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const launchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // read the saved ticket count once the page has loaded in the browser
  useEffect(() => {
    setTickets(readTickets());
  }, []);

  // stop the timer if the page is closed early
  useEffect(() => {
    return () => {
      if (launchTimer.current) clearTimeout(launchTimer.current);
    };
  }, []);

  // Escape key closes the confirmation
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPending(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  function askToLaunch(level: StageLevel) {
    if (launching) return;
    setPending(level);
  }

  function confirmLaunch() {
    if (!pending || launching || tickets < 1) return;

    const target = pending;
    const left = tickets - 1;

    setLaunching(true);
    setTickets(left);
    saveTickets(left);
    setPending(null);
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
              <div className="st-brand-sub">CEFR A1 &ndash; B2</div>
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
          <h1 className="st-title">Choose your {boardName} level</h1>
          <p className="st-subtitle">Start at A1 and work up to B2. Each exam uses 1 ticket.</p>
        </section>

        <section className="st-grid" aria-label={`${boardName} exam levels`}>
          {levels.map((s, i) => (
            <article key={s.code} className={`st-card accent-${s.code.toLowerCase()}`}>
              <div className="st-card-head">
                <span className="st-level-tag">CEFR {s.code}</span>
                <span className="st-meter" role="img" aria-label={`Difficulty ${i + 1} of ${levels.length}`}>
                  {levels.map((l, d) => (
                    <i key={l.code} className={d <= i ? "on" : ""} />
                  ))}
                </span>
              </div>

              <div className="st-level-big">{s.code}</div>
              <h2 className="st-card-name">{s.name}</h2>
              <p className="st-card-desc">{s.description}</p>

              <ul className="st-chips">
                {s.meta.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>

              <div className="exam-actions">
                <button
                  type="button"
                  onClick={() => askToLaunch(s)}
                  disabled={launching}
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
            </article>
          ))}
        </section>
      </main>

      {/* CONFIRMATION ALERT */}
      {pending && (
        <div className="st-backdrop" onClick={() => setPending(null)}>
          <div
            className={`st-confirm accent-${pending.code.toLowerCase()}`}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="st-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="st-confirm-tag">
              {boardName} &bull; CEFR {pending.code}
            </span>
            <h2 id="st-confirm-title" className="st-confirm-title">
              Use 1 ticket to start?
            </h2>
            <p className="st-confirm-text">{pending.name}</p>

            <div className="st-confirm-balance">
              <span>Tickets available</span>
              <strong>
                {tickets} / {TOTAL_TICKETS}
              </strong>
            </div>

            {tickets < 1 && <p className="st-confirm-warn">You have no tickets left.</p>}

            <div className="st-confirm-actions">
              <button type="button" className="st-confirm-yes" onClick={confirmLaunch} disabled={tickets < 1 || launching}>
                Confirm &amp; start
              </button>
              <button type="button" className="st-confirm-no" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TICKET USED ALERT */}
      {toast && (
        <div className="st-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}