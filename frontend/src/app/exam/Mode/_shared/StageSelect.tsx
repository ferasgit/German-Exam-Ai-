"use client";

/**
 * Shared level picker (A1 / A2 / B1 / B2) used by both exam boards:
 *   Mode/Goethe/Stages/page.tsx
 *   Mode/Telc/Stages/page.tsx
 * The folder name starts with "_" so Next.js does not treat it as a route.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import "./stage.css";

export type StageLevel = {
  code: "A1" | "A2" | "B1" | "B2";
  href: string;
  name: string;
  description: string;
  meta: string[];
  ready: boolean; // set to true when the page for that level is built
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
          <span className="st-eyebrow">{boardName} Exam Simulator</span>
          <h1 className="st-title">Choose your {boardName} level</h1>
          <p className="st-subtitle">
            Pick the CEFR level you want to practise. Each level follows the {boardName} exam format, timing and scoring.
          </p>
        </section>

        <section className="st-grid" aria-label={`${boardName} exam levels`}>
          {levels.map((s) => {
            const accent = `accent-${s.code.toLowerCase()}`;
            const inner = (
              <>
                <div className="st-card-top">
                  <span className="st-level-tag">CEFR {s.code}</span>
                  <span className={`st-status ${s.ready ? "ready" : ""}`}>
                    {s.ready ? "Available" : "Coming soon"}
                  </span>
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
                  <span>{s.ready ? `Start ${s.code} exam` : "Not available yet"}</span>
                  <span className="st-arrow">{s.ready ? "→" : "🔒"}</span>
                </div>
              </>
            );

            return s.ready ? (
              <Link key={s.code} href={s.href} className={`st-card is-ready ${accent}`}>
                {inner}
              </Link>
            ) : (
              <div key={s.code} className={`st-card is-locked ${accent}`} aria-disabled="true">
                {inner}
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}