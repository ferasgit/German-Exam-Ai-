"use client";

// Teacher's report for the result window (A1, A2, B1, B2). Works with the "report" the backend sends.
// Styles are inline so the component looks right inside every level's own modal.
import type { CSSProperties } from "react";
import type { VoiceScores } from "./useVoiceExam";

const box: CSSProperties = { border: "1px solid rgba(128,128,128,0.35)", borderRadius: 10, padding: "10px 12px", marginTop: 10 };
const small: CSSProperties = { fontSize: 12, opacity: 0.75 };
const AREA: Record<string, string> = {
  task: "Task",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  interaction: "Interaction",
  pronunciation: "Pronunciation",
  fluency: "Fluency",
  language: "Language",
};

export default function TeacherReport({ scores }: { scores: VoiceScores }) {
  const r = scores.report;
  if (!r) return null;
  const f = r.facts;
  const parts = scores.official?.parts || [];
  const major = r.problems.filter((p) => p.severity === "major");
  const minor = r.problems.filter((p) => p.severity === "minor");

  const Problem = ({ p }: { p: (typeof r.problems)[number] }) => (
    <div style={{ ...box, borderLeft: `4px solid ${p.severity === "major" ? "#e5484d" : "#f5a524"}` }}>
      <div style={{ fontWeight: 600, fontSize: 13 }}>
        {AREA[p.area] || p.area}
        {p.stage ? <span style={{ ...small, fontWeight: 400 }}> · {p.stage}</span> : null}
      </div>
      {p.quote && (
        <div style={{ marginTop: 4 }}>
          You said: <em>&ldquo;{p.quote}&rdquo;</em>
        </div>
      )}
      <div style={{ marginTop: 4 }}>{p.issue}</div>
      {p.better && (
        <div style={{ marginTop: 4 }}>
          Better: <strong>{p.better}</strong>
        </div>
      )}
      {p.tip && <div style={{ ...small, marginTop: 4 }}>Practise: {p.tip}</div>}
    </div>
  );

  return (
    <div style={{ maxHeight: "52vh", overflowY: "auto", textAlign: "left", paddingRight: 4 }}>
      <div style={{ ...box, borderColor: scores.passed ? "#30a46c" : "#e5484d" }}>
        <div style={{ fontWeight: 700 }}>{r.verdict}</div>
        <div style={{ marginTop: 6 }}>{r.summary}</div>
      </div>

      <div style={box}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>What I measured in your speech</div>
        <div style={small}>
          {f.totalWords} words in total · {f.secondsOfAudio}s of audio
          {f.wordsPerMinute !== null ? ` · about ${f.wordsPerMinute} words per minute` : ""}
          {f.clarityPercent !== null ? ` · recognition confidence ${f.clarityPercent}% (a rough sign of clear pronunciation)` : ""}
          {f.englishPercent > 5 ? ` · ${f.englishPercent}% English words` : ""}
        </div>
        {f.stages.map((s) => (
          <div key={s.label} style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 13 }}>
            <span>{s.label}</span>
            <span style={{ color: s.done ? "#30a46c" : "#e5484d" }}>
              {s.words} / ~{s.minWords} words · {s.done ? "done" : "not done"}
            </span>
          </div>
        ))}
      </div>

      {parts.some((p) => p.comment || p.cappedBy) && (
        <div style={box}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Why these points</div>
          {parts.map((p) => (
            <div key={p.key} style={{ marginTop: 6, fontSize: 13 }}>
              <strong>
                {p.label}: {p.points} / {p.max}
              </strong>
              {p.comment ? <div>{p.comment}</div> : null}
              {p.cappedBy ? <div style={{ color: "#e5484d" }}>Limited because {p.cappedBy}.</div> : null}
            </div>
          ))}
        </div>
      )}

      {major.length > 0 && <div style={{ fontWeight: 600, marginTop: 14 }}>Main problems (these cost points)</div>}
      {major.map((p, i) => (
        <Problem key={"M" + i} p={p} />
      ))}
      {minor.length > 0 && <div style={{ fontWeight: 600, marginTop: 14 }}>Smaller problems</div>}
      {minor.map((p, i) => (
        <Problem key={"m" + i} p={p} />
      ))}

      {r.strengths.length > 0 && (
        <div style={box}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>What was good</div>
          {r.strengths.map((s, i) => (
            <div key={i} style={{ marginTop: 4, fontSize: 13 }}>
              {s.text} — <em>&ldquo;{s.quote}&rdquo;</em>
            </div>
          ))}
        </div>
      )}

      {f.unclearTurns.length > 0 && (
        <div style={box}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Sentences the recognizer was unsure about</div>
          <div style={small}>These may be pronunciation problems (or noise). Say them again slowly and check them.</div>
          {f.unclearTurns.map((u, i) => (
            <div key={i} style={{ marginTop: 4, fontSize: 13 }}>
              <em>&ldquo;{u.text}&rdquo;</em> <span style={small}>({u.stage})</span>
            </div>
          ))}
        </div>
      )}

      {r.nextSteps.length > 0 && (
        <div style={box}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Practise this week</div>
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
            {r.nextSteps.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}