"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

type BatchItem = {
  _id: string;
  name: string;
  code: string;
  level: string;
  maxCapacity: number;
  studentCount: number;
  batchXp: number;
  avgXp: number;
};

function getLevelBadgeStyle(level: string) {
  switch (level.toUpperCase()) {
    case "A1":
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/35";
    case "A2":
      return "bg-sky-500/15 text-sky-400 border-sky-500/35";
    case "B1":
      return "bg-orange-500/15 text-orange-400 border-orange-500/35";
    case "B2":
      return "bg-rose-500/15 text-rose-400 border-rose-500/35";
    case "C1":
      return "bg-violet-500/15 text-violet-400 border-violet-500/35";
    default:
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/35";
  }
}
type StudentRow = {
  _id: string;
  name: string;
  email: string;
  avatar: string | null;
  xp: number;
  streak: number;
  sessions: number;
  lastActive: string | null;
  engagement: "active" | "inactive";
  batchId: string | null;
  batchName: string;
  batchCode: string;
  batchLevel: string;
  instituteRank: number;
  isMyStudent: boolean;
};

type ExaminerDashboardData = {
  teacher: {
    name: string;
    email: string;
    instituteName: string;
    instituteCode: string;
  };
  stats: {
    batches: number;
    students: number;
    totalXp: number;
    avgXp: number;
    activeStudents: number;
    instituteStudents: number;
  };
  batches: BatchItem[];
  students: StudentRow[];
  instituteLeaderboard: StudentRow[];
};

function Avatar({
  name,
  src,
  size = "sm",
}: {
  name: string;
  src: string | null;
  size?: "sm" | "md";
}) {
  const initials = (name || "ST")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const dim = size === "md" ? "w-10 h-10 text-xs" : "w-8 h-8 text-[11px]";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${dim} rounded-full object-cover border border-emerald-500/30 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dim} rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold flex items-center justify-center shrink-0`}
    >
      {initials}
    </div>
  );
}

export default function ExaminerConsolePage() {
  const router = useRouter();
  const [tab, setTab] = useState<"batches" | "students" | "leaderboard">(
    "batches",
  );
  const [data, setData] = useState<ExaminerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // Copy link state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Students filters
  const [studentSearch, setStudentSearch] = useState("");
  const [studentBatchFilter, setStudentBatchFilter] = useState("all");

  // Leaderboard mode & batch filter
  const [lbMode, setLbMode] = useState<"institute" | "batch">("institute");
  const [lbBatchId, setLbBatchId] = useState<string>("");

  // Create Batch Modal
  const [showCreateBatch, setShowCreateBatch] = useState(false);
  const [batchForm, setBatchForm] = useState({
    name: "",
    level: "A1",
    maxCapacity: "30",
  });
  const [batchError, setBatchError] = useState("");
  const [saving, setSaving] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<StudentRow | null>(null);
  const [deletingStudent, setDeletingStudent] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/examiner/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login/examiner");
        return;
      }
      if (res.ok) {
        const json: ExaminerDashboardData = await res.json();
        setData(json);
        setLbBatchId((prev) => prev || json.batches[0]?._id || "");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function copyInviteLink(batch: BatchItem) {
    const url = `${window.location.origin}/join/${encodeURIComponent(batch.code)}`;
    navigator.clipboard.writeText(url);
    setCopiedId(batch._id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    setBatchError("");
    setSaving(true);
    try {
      const res = await fetch("/api/examiner/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: batchForm.name,
          level: batchForm.level,
          maxCapacity: Number(batchForm.maxCapacity) || 30,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBatchError(json.error || "Failed to create batch");
      } else {
        setShowCreateBatch(false);
        setBatchForm({ name: "", level: "A1", maxCapacity: "30" });
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveStudent() {
    if (!studentToDelete) return;
    setDeletingStudent(true);
    try {
      const res = await fetch(`/api/examiner/students/${studentToDelete._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setStudentToDelete(null);
        await loadData();
      }
    } finally {
      setDeletingStudent(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login/examiner");
    router.refresh();
  }

  const filteredStudents = (data?.students || []).filter((s) => {
    const matchesBatch =
      studentBatchFilter === "all" || s.batchId === studentBatchFilter;
    const q = studentSearch.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.batchCode.toLowerCase().includes(q) ||
      s.batchName.toLowerCase().includes(q);
    return matchesBatch && matchesSearch;
  });

  const activeLeaderboard =
    lbMode === "institute"
      ? data?.instituteLeaderboard || []
      : (data?.instituteLeaderboard || [])
          .filter((s) => s.batchId === lbBatchId)
          .sort((a, b) => b.xp - a.xp);

  return (
    <div className="min-h-screen bg-[#060c0a] text-zinc-100 flex relative overflow-hidden">
      {/* Subtle emerald ambient glows */}
      <div className="pointer-events-none fixed -top-40 right-[-8%] w-[520px] h-[520px] rounded-full bg-emerald-500/12 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-[-20%] left-[14%] w-[420px] h-[420px] rounded-full bg-teal-600/10 blur-[140px]" />

      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-white/[0.07] bg-[#09120f]/85 backdrop-blur-xl flex flex-col justify-between p-5 z-10">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-white/[0.07]">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-[#04140e] flex items-center justify-center font-bold text-sm shadow-[0_0_20px_rgba(16,185,129,0.35)]">
              TC
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm tracking-tight truncate">
                {data?.teacher.name || "Teacher"}
              </div>
              <div className="text-[11px] text-emerald-400 truncate">
                {data?.teacher.instituteName || "Institute"}
              </div>
            </div>
          </div>

          <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-semibold px-3 mb-2">
            Workspace
          </div>

          <nav className="space-y-1.5">
            {[
              {
                id: "batches",
                label: "Batches",
                count: data?.stats.batches ?? 0,
              },
              {
                id: "students",
                label: "Students",
                count: data?.stats.students ?? 0,
              },
              { id: "leaderboard", label: "Leaderboard", count: null },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as any)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? "bg-emerald-500/15 text-white border border-emerald-500/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count !== null && (
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-md ${
                        active
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/[0.06] text-zinc-400"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between text-xs">
            <span className="text-zinc-400">Code</span>
            <span className="font-mono text-emerald-400">
              {data?.teacher.instituteCode || "—"}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-2.5 rounded-xl text-xs font-medium text-zinc-300 border border-white/[0.08] bg-white/[0.02] hover:border-emerald-500/40 hover:text-white transition"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto z-10">
        {/* Top Bar */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-semibold font-mono">
              Teacher Console · {data?.teacher.instituteCode || "—"}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight mt-0.5 capitalize">
              {tab}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/[0.04] border border-white/[0.08] text-zinc-300 hover:bg-white/[0.08] transition"
            >
              Refresh
            </button>
            <button
              onClick={() => setShowCreateBatch(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#04140e] shadow-[0_0_24px_rgba(16,185,129,0.35)] transition"
            >
              + Create Batch
            </button>
          </div>
        </header>

        {/* BATCHES TAB */}
        {tab === "batches" && (
          <div className="space-y-6">
            {/* KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Active Batches", value: data?.stats.batches ?? 0 },
                { label: "Students", value: data?.stats.students ?? 0 },
                {
                  label: "Total Batch XP",
                  value: (data?.stats.totalXp ?? 0).toLocaleString(),
                  accent: true,
                },
                {
                  label: "Active (7d)",
                  value: `${data?.stats.activeStudents ?? 0}/${data?.stats.students ?? 0}`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] backdrop-blur-md hover:border-emerald-500/35 transition"
                >
                  <div className="text-xs text-zinc-400">{kpi.label}</div>
                  <div
                    className={`text-3xl font-semibold tracking-tight mt-2 font-mono ${
                      kpi.accent ? "text-emerald-400" : "text-white"
                    }`}
                  >
                    {loading ? "—" : kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Batches Grid */}
            {loading ? (
              <div className="text-xs text-zinc-500 py-10 text-center">
                Loading...
              </div>
            ) : (data?.batches || []).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.09] bg-white/[0.015] py-12 text-center text-xs text-zinc-500">
                No batches yet
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {(data?.batches || []).map((b) => (
                  <div
                    key={b._id}
                    className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-emerald-500/35 transition flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-base text-white truncate">
                            {b.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border ${getLevelBadgeStyle(
                              b.level,
                            )}`}
                          >
                            {b.level}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-zinc-400 mt-1">
                          {b.code}
                        </div>
                      </div>

                      <button
                        onClick={() => copyInviteLink(b)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition shrink-0 ${
                          copiedId === b._id
                            ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                            : "bg-white/[0.04] border-white/[0.09] text-zinc-300 hover:border-emerald-500/40 hover:text-white"
                        }`}
                      >
                        {copiedId === b._id ? "Copied ✓" : "Copy Link"}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.06] text-xs">
                      <div>
                        <div className="text-zinc-500 text-[11px]">
                          Students
                        </div>
                        <div className="font-mono font-semibold text-white mt-0.5">
                          {b.studentCount}
                          <span className="text-zinc-500 font-normal">
                            {" "}
                            / {b.maxCapacity}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-500 text-[11px]">
                          Batch XP
                        </div>
                        <div className="font-mono font-semibold text-emerald-400 mt-0.5">
                          {b.batchXp.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-500 text-[11px]">Avg XP</div>
                        <div className="font-mono font-semibold text-zinc-200 mt-0.5">
                          {b.avgXp.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STUDENTS TAB */}
        {tab === "students" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 flex-1 min-w-[260px]">
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search name, email, or batch code..."
                  className="w-full max-w-sm px-4 py-2.5 rounded-xl text-sm bg-white/[0.03] border border-white/[0.08] focus:outline-none focus:border-emerald-500/60 placeholder:text-zinc-500"
                />

                <select
                  value={studentBatchFilter}
                  onChange={(e) => setStudentBatchFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl text-xs bg-[#0b1512] border border-white/[0.08] text-zinc-200 focus:outline-none focus:border-emerald-500/60"
                >
                  <option value="all">All Batches</option>
                  {(data?.batches || []).map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
                <span>
                  Showing:{" "}
                  <strong className="text-white">
                    {filteredStudents.length}
                  </strong>
                </span>
                <span className="text-zinc-700">•</span>
                <span>
                  Avg XP:{" "}
                  <strong className="text-emerald-400">
                    {(data?.stats.avgXp ?? 0).toLocaleString()}
                  </strong>
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] overflow-hidden backdrop-blur-md">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Inst. Rank</th>
                    <th className="px-5 py-3.5">XP</th>
                    <th className="px-5 py-3.5">Activity</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {loading && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-8 text-center text-xs text-zinc-500"
                      >
                        Loading...
                      </td>
                    </tr>
                  )}
                  {!loading && filteredStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-8 text-center text-xs text-zinc-500"
                      >
                        No students found
                      </td>
                    </tr>
                  )}
                  {filteredStudents.map((s) => (
                    <tr
                      key={s._id}
                      onClick={() => router.push(`/examiner/students/${s._id}`)}
                      className="cursor-pointer hover:bg-emerald-500/[0.07] transition"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={s.name} src={s.avatar} />
                          <div className="min-w-0">
                            <div className="font-medium text-white truncate">
                              {s.name}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono truncate">
                              {s.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-zinc-200 text-xs font-medium">
                          {s.batchName}
                        </div>
                        <div className="text-[11px] text-zinc-500 font-mono">
                          {s.batchCode}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-zinc-300">
                        #{s.instituteRank}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-emerald-400 font-semibold">
                        {s.xp.toLocaleString()} XP
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize ${
                            s.engagement === "active"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-amber-500/15 text-amber-400"
                          }`}
                        >
                          {s.engagement === "active" ? "Active" : "Needs Focus"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setStudentToDelete(s);
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-red-400 bg-red-500/10 border border-red-500/25 hover:bg-red-500/20 hover:text-red-300 transition"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LEADERBOARD TAB */}
        {tab === "leaderboard" && (
          <div className="space-y-5">
            {/* Switcher Bar */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="inline-flex p-1 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <button
                  onClick={() => setLbMode("institute")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition ${
                    lbMode === "institute"
                      ? "bg-emerald-500 text-[#04140e] font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Institute ({data?.stats.instituteStudents ?? 0})
                </button>
                <button
                  onClick={() => setLbMode("batch")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition ${
                    lbMode === "batch"
                      ? "bg-emerald-500 text-[#04140e] font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Batch-wise
                </button>
              </div>

              {lbMode === "batch" && (
                <select
                  value={lbBatchId}
                  onChange={(e) => setLbBatchId(e.target.value)}
                  className="px-3.5 py-2 rounded-xl text-xs bg-[#0b1512] border border-white/[0.08] text-zinc-200 focus:outline-none focus:border-emerald-500/60"
                >
                  {(data?.batches || []).map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Leaderboard Table */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] overflow-hidden backdrop-blur-md">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5 w-20">Rank</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Streak</th>
                    <th className="px-5 py-3.5 text-right">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {activeLeaderboard.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-8 text-center text-xs text-zinc-500"
                      >
                        No rankings yet
                      </td>
                    </tr>
                  )}
                  {activeLeaderboard.map((s, idx) => {
                    const rank = idx + 1;
                    const rankBadge =
                      rank === 1
                        ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
                        : rank === 2
                          ? "bg-zinc-300/15 text-zinc-200 border-zinc-300/35"
                          : rank === 3
                            ? "bg-orange-400/15 text-orange-300 border-orange-400/35"
                            : "bg-white/[0.04] text-zinc-400 border-white/[0.07]";

                    return (
                      <tr
                        key={s._id}
                        onClick={() =>
                          router.push(`/examiner/students/${s._id}`)
                        }
                        className="cursor-pointer hover:bg-emerald-500/[0.07] transition"
                      >
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center justify-center w-8 h-7 rounded-lg text-xs font-mono font-semibold border ${rankBadge}`}
                          >
                            #{rank}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar name={s.name} src={s.avatar} />
                            <div className="min-w-0">
                              <div className="font-medium text-white truncate flex items-center gap-2">
                                <span>{s.name}</span>
                                {lbMode === "institute" && s.isMyStudent && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono">
                                    My Batch
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-500 font-mono truncate">
                                {s.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-zinc-300">
                          {s.batchCode}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-zinc-400">
                          {s.streak}d
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-emerald-400 font-semibold">
                          {s.xp.toLocaleString()} XP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* CREATE BATCH MODAL */}
      {showCreateBatch && (
        <div
          onClick={() => setShowCreateBatch(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateBatch}
            className="w-full max-w-md rounded-2xl bg-[#0b1613] border border-white/[0.09] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Batch</h2>
              <button
                type="button"
                onClick={() => setShowCreateBatch(false)}
                className="text-zinc-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {batchError && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">
                {batchError}
              </div>
            )}

            <div className="space-y-3">
              <input
                required
                placeholder="Batch Name (e.g. Morning B1)"
                value={batchForm.name}
                onChange={(e) =>
                  setBatchForm({ ...batchForm, name: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#060c0a] border border-white/[0.09] focus:outline-none focus:border-emerald-500"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={batchForm.level}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, level: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl text-sm bg-[#060c0a] border border-white/[0.09] focus:outline-none focus:border-emerald-500"
                >
                  {["A1", "A2", "B1", "B2", "C1"].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level {lvl}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Max Capacity (e.g. 30)"
                  value={batchForm.maxCapacity}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, maxCapacity: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl text-sm font-mono bg-[#060c0a] border border-white/[0.09] focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#04140e] shadow-[0_0_20px_rgba(16,185,129,0.35)] disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Batch"}
            </button>
          </form>
        </div>
      )}
      {/* REMOVE STUDENT CONFIRM MODAL */}
      {studentToDelete && (
        <div
          onClick={() => !deletingStudent && setStudentToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#0b1613] border border-red-500/25 p-6 space-y-4 shadow-2xl"
          >
            <div>
              <h2 className="text-base font-semibold text-white">Remove Student</h2>
              <p className="text-xs text-zinc-400 mt-1.5">
                Delete <span className="text-white font-medium">{studentToDelete.name}</span>{" "}
                ({studentToDelete.email}) from{" "}
                <span className="font-mono text-emerald-400">{studentToDelete.batchCode}</span>?
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingStudent}
                onClick={() => setStudentToDelete(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingStudent}
                onClick={handleRemoveStudent}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-500 hover:bg-red-400 text-white transition disabled:opacity-50"
              >
                {deletingStudent ? "Removing..." : "Delete Student"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
