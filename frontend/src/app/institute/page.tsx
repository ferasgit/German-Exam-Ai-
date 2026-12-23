"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

type TeacherBatch = {
  _id: string;
  name: string;
  level: string;
  studentCount: number;
  batchXp: number;
};

type TeacherItem = {
  _id: string;
  name: string;
  email: string;
  status: string;
  batchCount: number;
  studentCount: number;
  teacherXp: number;
  batches: TeacherBatch[];
  students: { _id: string; name: string; email: string; batchName: string; xp: number }[];
};

type StudentItem = {
  _id: string;
  name: string;
  email: string;
  status: string;
  xp: number;
  batchId: string | null;
  batchName: string;
  batchLevel: string;
  teacherId: string | null;
  teacherName: string;
  teacherEmail: string;
};

type InstituteDashboardData = {
  institute: {
    _id: string;
    name: string;
    code: string;
    packageName: string;
    tokenBalance: number;
    status: string;
  };
  stats: {
    tokens: number;
    teachers: number;
    batches: number;
    students: number;
    totalXp: number;
  };
  teachers: TeacherItem[];
  students: StudentItem[];
};

export default function InstitutePortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "teachers" | "students">("overview");
  const [data, setData] = useState<InstituteDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const [teacherSearch, setTeacherSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  // Centered detail modals (no right-side panel)
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherItem | null>(null);

  // Add teacher modal
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [teacherForm, setTeacherForm] = useState({ name: "", email: "", password: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/institute/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login/institute");
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTeachers = (data?.teachers || []).filter(
    (t) =>
      t.name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
      t.email.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const filteredStudents = (data?.students || []).filter(
    (s) =>
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.email.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.batchName.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.teacherName.toLowerCase().includes(studentSearch.toLowerCase())
  );

  async function handleAddTeacher(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const res = await fetch("/api/institute/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(teacherForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Failed to add teacher");
      } else {
        setShowAddTeacher(false);
        setTeacherForm({ name: "", email: "", password: "" });
        setShowPassword(false);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login/institute");
    router.refresh();
  }

  const initials = (data?.institute.name || "IP")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#090d16] text-zinc-100 flex relative overflow-hidden">
      {/* Subtle blue ambient glow */}
      <div className="pointer-events-none fixed -top-40 right-[-8%] w-[520px] h-[520px] rounded-full bg-blue-600/12 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-[-20%] left-[14%] w-[420px] h-[420px] rounded-full bg-indigo-600/10 blur-[140px]" />

      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-white/[0.07] bg-[#0c1220]/85 backdrop-blur-xl flex flex-col justify-between p-5 z-10">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-white/[0.07]">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center font-bold text-sm tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.35)]">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm tracking-tight truncate">
                {data?.institute.name || "Institute"}
              </div>
              <div className="text-[11px] font-mono text-blue-400">
                {data?.institute.code || "—"}
              </div>
            </div>
          </div>

          <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-semibold px-3 mb-2">
            Management
          </div>

          <nav className="space-y-1.5">
            {[
              { id: "overview", label: "Overview", count: null },
              { id: "teachers", label: "Teachers", count: data?.stats.teachers ?? 0 },
              { id: "students", label: "Students", count: data?.stats.students ?? 0 },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as any)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? "bg-blue-500/15 text-white border border-blue-500/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count !== null && (
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-md ${
                        active
                          ? "bg-blue-500/20 text-blue-300"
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
            <span className="text-zinc-400">Plan</span>
            <span className="font-medium text-blue-400 capitalize">
              {data?.institute.packageName || "Starter"}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-2.5 rounded-xl text-xs font-medium text-zinc-300 border border-white/[0.08] bg-white/[0.02] hover:border-blue-500/40 hover:text-white transition"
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
            <div className="text-[11px] uppercase tracking-[0.2em] text-blue-400 font-semibold">
              Director Console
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
              onClick={() => setShowAddTeacher(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] transition"
            >
              + Add Teacher
            </button>
          </div>
        </header>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                {
                  label: "AI Tokens",
                  value: (data?.stats.tokens ?? 0).toLocaleString(),
                  accent: true,
                },
                {
                  label: "Institute XP",
                  value: (data?.stats.totalXp ?? 0).toLocaleString(),
                },
                { label: "Teachers", value: data?.stats.teachers ?? 0 },
                { label: "Batches", value: data?.stats.batches ?? 0 },
                { label: "Students", value: data?.stats.students ?? 0 },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] backdrop-blur-md hover:border-blue-500/35 transition"
                >
                  <div className="text-xs text-zinc-400">{kpi.label}</div>
                  <div
                    className={`text-3xl font-semibold tracking-tight mt-2 font-mono ${
                      kpi.accent ? "text-blue-400" : "text-white"
                    }`}
                  >
                    {loading ? "—" : kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Teachers Performance Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-200">
                  Teachers ({data?.stats.teachers ?? 0})
                </h2>
                <button
                  onClick={() => setTab("students")}
                  className="text-xs text-blue-400 hover:text-blue-300 transition"
                >
                  View All Students →
                </button>
              </div>
              <TeachersTable
                teachers={data?.teachers || []}
                loading={loading}
                onSelect={(t) => setSelectedTeacher(t)}
              />
            </div>
          </div>
        )}

        {/* TEACHERS TAB */}
        {tab === "teachers" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Search teacher name or email..."
                className="w-full max-w-md px-4 py-2.5 rounded-xl text-sm bg-white/[0.03] border border-white/[0.08] focus:outline-none focus:border-blue-500/60 placeholder:text-zinc-500"
              />
              <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
                <span>
                  Teachers:{" "}
                  <strong className="text-white">{data?.stats.teachers ?? 0}</strong>
                </span>
                <span className="text-zinc-700">•</span>
                <span>
                  Batches:{" "}
                  <strong className="text-white">{data?.stats.batches ?? 0}</strong>
                </span>
                <span className="text-zinc-700">•</span>
                <span>
                  Total XP:{" "}
                  <strong className="text-blue-400">
                    {(data?.stats.totalXp ?? 0).toLocaleString()}
                  </strong>
                </span>
              </div>
            </div>

            <TeachersTable
              teachers={filteredTeachers}
              loading={loading}
              onSelect={(t) => setSelectedTeacher(t)}
            />
          </div>
        )}

        {/* STUDENTS TAB */}
        {tab === "students" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student, batch, or teacher..."
                className="w-full max-w-md px-4 py-2.5 rounded-xl text-sm bg-white/[0.03] border border-white/[0.08] focus:outline-none focus:border-blue-500/60 placeholder:text-zinc-500"
              />
              <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
                <span>
                  Students:{" "}
                  <strong className="text-white">{data?.stats.students ?? 0}</strong>
                </span>
                <span className="text-zinc-700">•</span>
                <span>
                  Total XP:{" "}
                  <strong className="text-blue-400">
                    {(data?.stats.totalXp ?? 0).toLocaleString()}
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
                    <th className="px-5 py-3.5">Teacher</th>
                    <th className="px-5 py-3.5">XP</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {loading && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-zinc-500">
                        Loading...
                      </td>
                    </tr>
                  )}
                  {!loading && filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-zinc-500">
                        No students found
                      </td>
                    </tr>
                  )}
                  {filteredStudents.map((s) => (
                    <tr
                      key={s._id}
                      onClick={() => setSelectedStudent(s)}
                      className="cursor-pointer hover:bg-blue-500/[0.07] transition"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-white">{s.name}</div>
                        <div className="text-[11px] text-zinc-500 font-mono">{s.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-zinc-200">{s.batchName}</span>
                        {s.batchLevel !== "—" && (
                          <span className="ml-2 text-[11px] font-mono px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300">
                            {s.batchLevel}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-zinc-300">{s.teacherName}</td>
                      <td className="px-5 py-3.5 font-mono text-blue-400 font-semibold">
                        {s.xp.toLocaleString()} XP
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize ${
                            s.status === "active"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-zinc-500/15 text-zinc-400"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* CENTERED STUDENT DETAIL MODAL */}
      {selectedStudent && (
        <div
          onClick={() => setSelectedStudent(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[#0e1526] border border-white/[0.09] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.07]">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold text-white truncate">
                    {selectedStudent.name}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                      selectedStudent.status === "active"
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30"
                    }`}
                  >
                    {selectedStudent.status}
                  </span>
                </div>
                <div className="text-xs font-mono text-zinc-400 mt-1 truncate">
                  {selectedStudent.email}
                </div>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs text-zinc-400 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] transition"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-[11px] text-zinc-400">Student XP</div>
                <div className="text-xl font-semibold font-mono text-blue-400 mt-1.5">
                  {selectedStudent.xp.toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-[11px] text-zinc-400">Batch</div>
                <div className="text-sm font-semibold text-white mt-2 truncate">
                  {selectedStudent.batchName}
                </div>
                {selectedStudent.batchLevel !== "—" && (
                  <div className="text-[11px] font-mono text-blue-400 mt-0.5">
                    {selectedStudent.batchLevel}
                  </div>
                )}
              </div>
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-[11px] text-zinc-400">Teacher</div>
                <div className="text-sm font-semibold text-white mt-2 truncate">
                  {selectedStudent.teacherName}
                </div>
                <div className="text-[11px] font-mono text-zinc-500 mt-0.5 truncate">
                  {selectedStudent.teacherEmail}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CENTERED TEACHER DETAIL MODAL */}
      {selectedTeacher && (
        <div
          onClick={() => setSelectedTeacher(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-[#0e1526] border border-white/[0.09] p-6 space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.07]">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-white truncate">
                  {selectedTeacher.name}
                </h2>
                <div className="text-xs font-mono text-zinc-400 mt-1 truncate">
                  {selectedTeacher.email}
                </div>
              </div>
              <button
                onClick={() => setSelectedTeacher(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs text-zinc-400 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] transition"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-[11px] text-zinc-400">Batches</div>
                <div className="text-xl font-semibold font-mono mt-1">
                  {selectedTeacher.batchCount}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-[11px] text-zinc-400">Students</div>
                <div className="text-xl font-semibold font-mono mt-1">
                  {selectedTeacher.studentCount}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-[11px] text-zinc-400">Teacher XP</div>
                <div className="text-xl font-semibold font-mono text-blue-400 mt-1">
                  {selectedTeacher.teacherXp.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-zinc-300">
                Batches ({selectedTeacher.batches.length})
              </div>
              {selectedTeacher.batches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.08] py-5 text-center text-xs text-zinc-500">
                  No batches yet
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedTeacher.batches.map((b) => (
                    <div
                      key={b._id}
                      className="px-4 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white text-sm">{b.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 font-mono">
                          {b.level}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 font-mono">
                        <span className="text-zinc-400">{b.studentCount} students</span>
                        <span className="text-blue-400 font-semibold">
                          {b.batchXp.toLocaleString()} XP
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD TEACHER MODAL */}
      {showAddTeacher && (
        <div
          onClick={() => setShowAddTeacher(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddTeacher}
            className="w-full max-w-md rounded-2xl bg-[#0e1526] border border-white/[0.09] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add Teacher</h2>
              <button
                type="button"
                onClick={() => setShowAddTeacher(false)}
                className="text-zinc-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">
                {formError}
              </div>
            )}

            <div className="space-y-3">
              <input
                required
                placeholder="Teacher Name"
                value={teacherForm.name}
                onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#090d16] border border-white/[0.09] focus:outline-none focus:border-blue-500"
              />
              <input
                type="email"
                required
                placeholder="Teacher Email"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#090d16] border border-white/[0.09] focus:outline-none focus:border-blue-500"
              />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Password"
                  value={teacherForm.password}
                  onChange={(e) =>
                    setTeacherForm({ ...teacherForm, password: e.target.value })
                  }
                  className="w-full pr-16 px-3.5 py-2.5 rounded-xl text-sm bg-[#090d16] border border-white/[0.09] focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-white transition"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.35)] disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Teacher"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function TeachersTable({
  teachers,
  loading,
  onSelect,
}: {
  teachers: TeacherItem[];
  loading: boolean;
  onSelect: (teacher: TeacherItem) => void;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] overflow-hidden backdrop-blur-md">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
          <tr>
            <th className="px-5 py-3.5">Teacher</th>
            <th className="px-5 py-3.5">Batches</th>
            <th className="px-5 py-3.5">Students</th>
            <th className="px-5 py-3.5">Teacher XP</th>
            <th className="px-5 py-3.5">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {loading && (
            <tr>
              <td colSpan={5} className="px-5 py-8 text-center text-xs text-zinc-500">
                Loading...
              </td>
            </tr>
          )}
          {!loading && teachers.length === 0 && (
            <tr>
              <td colSpan={5} className="px-5 py-8 text-center text-xs text-zinc-500">
                No teachers yet
              </td>
            </tr>
          )}
          {teachers.map((t) => (
            <tr
              key={t._id}
              onClick={() => onSelect(t)}
              className="cursor-pointer hover:bg-blue-500/[0.07] transition"
            >
              <td className="px-5 py-3.5">
                <div className="font-medium text-white">{t.name}</div>
                <div className="text-[11px] text-zinc-500 font-mono">{t.email}</div>
              </td>
              <td className="px-5 py-3.5 font-mono text-zinc-200">{t.batchCount}</td>
              <td className="px-5 py-3.5 font-mono text-zinc-200">{t.studentCount}</td>
              <td className="px-5 py-3.5 font-mono text-blue-400 font-semibold">
                {t.teacherXp.toLocaleString()} XP
              </td>
              <td className="px-5 py-3.5">
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize ${
                    t.status === "active"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-zinc-500/15 text-zinc-400"
                  }`}
                >
                  {t.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}