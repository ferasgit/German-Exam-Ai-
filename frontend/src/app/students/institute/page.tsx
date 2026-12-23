"use client";

import { useStudentData } from "@/components/students/StudentContext";

export default function StudentInstitutePage() {
  const { data, loading } = useStudentData();

  const student = data?.student;
  const stats = data?.stats;
  const batchLeaderboard = data?.leaderboards.batch || [];
  const instituteLeaderboard = data?.leaderboards.institute || [];

  return (
    <div className="st-panel-stack">
      {/* Institute Summary Card */}
      <section className="st-glass-card">
        <div className="st-inst-head">
          <div>
            <span className="st-eyebrow">
              {student?.batchCode && student.batchCode !== "—"
                ? `Batch Code: ${student.batchCode}`
                : "Enrolled Workspace"}
            </span>
            <h1 className="st-page-title">
              {loading
                ? "Loading institute..."
                : student?.instituteName || "Independent Learner"}
            </h1>
            <p className="st-page-sub">
              {student?.instituteCode && student.instituteCode !== "—"
                ? `Institute Code: ${student.instituteCode} · `
                : ""}
              {student?.batchName || "General"} ({student?.batchLevel || "B1"})
            </p>
          </div>

          <span className="st-status-pill">
            <span className="st-status-dot" />
            <span>
              {student?.status === "pending"
                ? "Pending Approval"
                : "Enrolled · Active"}
            </span>
          </span>
        </div>

        <div className="st-kpi-grid">
          <div className="st-kpi-box">
            <p className="st-kpi-label">Current Batch</p>
            <p className="st-kpi-val">
              {student?.batchName || "General"}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">Target Level</p>
            <p className="st-kpi-val gold">
              {student?.targetLevel || "B1"}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">Batch Rank</p>
            <p className="st-kpi-val">
              {stats?.batchRank
                ? `#${stats.batchRank} / ${stats.batchTotal}`
                : "—"}
            </p>
          </div>

          <div className="st-kpi-box">
            <p className="st-kpi-label">Institute Rank</p>
            <p className="st-kpi-val gold">
              #{stats?.instituteRank ?? 1} / {stats?.instituteTotal ?? 1}
            </p>
          </div>
        </div>
      </section>

      {/* Live MongoDB Leaderboards */}
      <div className="st-two-col">
        <section className="st-glass-card">
          <div className="st-section-head">
            <h2 className="st-section-title">Batch Leaderboard</h2>
            <span className="st-section-tag">
              {student?.batchName || "Batch"}
            </span>
          </div>

          {loading ? (
            <div className="st-empty-state">Loading batch rankings...</div>
          ) : batchLeaderboard.length === 0 ? (
            <div className="st-empty-state">
              No batch leaderboard entries yet.
            </div>
          ) : (
            <div className="st-lb-list">
              {batchLeaderboard.map((row) => (
                <div
                  key={row.id}
                  className={`st-lb-row ${row.isCurrentUser ? "me" : ""}`}
                >
                  <div className="st-lb-left">
                    <span className={`st-lb-rank ${row.rank <= 3 ? "top" : ""}`}>
                      #{row.rank}
                    </span>
                    <span className="st-lb-name">
                      {row.name}
                      {row.isCurrentUser ? " (You)" : ""}
                    </span>
                  </div>
                  <span className="st-lb-xp">
                    {row.xp.toLocaleString()} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="st-glass-card">
          <div className="st-section-head">
            <h2 className="st-section-title">Institute Leaderboard</h2>
            <span className="st-section-tag">
              {student?.instituteCode && student.instituteCode !== "—"
                ? student.instituteCode
                : "All Students"}
            </span>
          </div>

          {loading ? (
            <div className="st-empty-state">Loading institute rankings...</div>
          ) : instituteLeaderboard.length === 0 ? (
            <div className="st-empty-state">
              No institute leaderboard entries yet.
            </div>
          ) : (
            <div className="st-lb-list">
              {instituteLeaderboard.map((row) => (
                <div
                  key={row.id}
                  className={`st-lb-row ${row.isCurrentUser ? "me" : ""}`}
                >
                  <div className="st-lb-left">
                    <span className={`st-lb-rank ${row.rank <= 3 ? "top" : ""}`}>
                      #{row.rank}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="st-lb-name">
                        {row.name}
                        {row.isCurrentUser ? " (You)" : ""}
                      </div>
                      <div className="st-lb-batch">{row.batchName}</div>
                    </div>
                  </div>
                  <span className="st-lb-xp">
                    {row.xp.toLocaleString()} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
