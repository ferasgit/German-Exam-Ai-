"use client";

/**
 * Shared level picker (A1 / A2 / B1 / B2) used by both exam boards:
 *   Mode/Goethe/Stages/page.tsx
 *   Mode/Telc/Stages/page.tsx
 * The folder name starts with "_" so Next.js does not treat it as a route.
 */

import Link from "next/link";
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

export default function StageSelect({ boardName, backHref, backLabel, levels }: Props) {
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
          <Link href={backHref} className="st-back">
            &larr; {backLabel}
          </Link>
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

        <p className="st-note">
          Locked levels are not built yet. Set <code>ready: true</code> for that level in this board&apos;s{" "}
          <code>Stages/page.tsx</code> to unlock the card.
        </p>
      </main>
    </div>
  );
}
