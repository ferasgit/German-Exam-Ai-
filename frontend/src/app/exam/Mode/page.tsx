"use client";

import Link from "next/link";
import "./mode.css";

type Board = {
  id: "goethe" | "telc";
  name: string;
  org: string;
  href: string;
  description: string;
  levels: string[];
  meta: string[];
  statusLabel: string;
  ready: boolean;
};

const BOARDS: Board[] = [
  {
    id: "goethe",
    name: "Goethe",
    org: "Goethe-Institut",
    href: "/exam/Mode/Goethe/Stages",
    description:
      "The Goethe-Zertifikat exams from the Goethe-Institut, the most widely recognised German certificates worldwide.",
    levels: ["A1", "A2", "B1", "B2"],
    meta: ["Start Deutsch 1 speaking format for A1", "Pair speaking exams", "A1 and B2 ready to practise"],
    statusLabel: "Available",
    ready: true,
  },
  {
    id: "telc",
    name: "Telc",
    org: "telc gGmbH",
    href: "/exam/Mode/Telc/Stages",
    description:
      "The telc Deutsch exams, including the nursing-specific B1·B2 Pflege exam used by many healthcare applicants.",
    levels: ["A1", "A2", "B1", "B2"],
    meta: ["Pair speaking exams", "Nursing exam (Pflege) also offered by telc", "Level formats coming soon"],
    statusLabel: "Levels coming soon",
    ready: true,
  },
];

export default function ExamModePage() {
  return (
    <div className="mo-shell">
      <header className="mo-topbar">
        <div className="mo-topbar-inner">
          <div className="mo-brand">
            <div className="mo-brand-mark">DE</div>
            <div>
              <div className="mo-brand-title">German Practice Exam</div>
              <div className="mo-brand-sub">Unofficial AI Training Environment</div>
            </div>
          </div>
          <Link href="/students" className="mo-back">
            &larr; Back to Hub
          </Link>
        </div>
      </header>

      <main className="mo-main">
        <section className="mo-hero">
          <span className="mo-eyebrow">Exam Simulator</span>
          <h1 className="mo-title">Choose your exam board</h1>
          <p className="mo-subtitle">
            Goethe and telc use different exam formats, even at the same level. Pick the board your institute prepares you for.
          </p>
        </section>

        <section className="mo-grid" aria-label="Exam boards">
          {BOARDS.map((b) => (
            <Link key={b.id} href={b.href} className={`mo-card ${b.id}`}>
              <div className="mo-card-top">
                <span className="mo-tag">{b.org}</span>
                <span className={`mo-status ${b.ready ? "ready" : ""}`}>{b.statusLabel}</span>
              </div>

              <h2 className="mo-name">{b.name}</h2>
              <p className="mo-org">{b.org}</p>
              <p className="mo-desc">{b.description}</p>

              <div className="mo-levels">
                {b.levels.map((l) => (
                  <span key={l} className="mo-level-chip">
                    {l}
                  </span>
                ))}
              </div>

              <ul className="mo-meta">
                {b.meta.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>

              <div className="mo-card-foot">
                <span>Choose {b.name}</span>
                <span className="mo-arrow">&rarr;</span>
              </div>
            </Link>
          ))}
        </section>

        <p className="mo-note">Not sure which one to pick? Ask your institute which exam board your certificate will come from.</p>
      </main>
    </div>
  );
}
