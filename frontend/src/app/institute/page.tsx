"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Tab = "overview" | "teachers";

interface InstituteInfo {
  id: string;
  name: string;
  code: string;
  tokenBalance: number;
  plan: string;
}

interface ExaminerRow {
  id: string;
  name: string;
  email: string;
  status: "active" | "suspended" | "pending";
}

export default function InstituteDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [institute, setInstitute] = useState<InstituteInfo | null>(null);
  const [stats, setStats] = useState({
    teachersCount: 0,
    studentsCount: 0,
    batchesCount: 0,
  });
  const [examiners, setExaminers] = useState<ExaminerRow[]>([]);

  // Add Teacher Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch("/api/institute/examiners");
        if (res.status === 401) {
          router.push("/login/institute");
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        setInstitute(data.institute);
        setStats(data.stats);
        setExaminers(data.examiners || []);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [router]);

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/institute/examiners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: teacherName.trim(),
          email: teacherEmail.trim(),
          password: teacherPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add teacher.");

      setExaminers((prev) => [data.examiner, ...prev]);
      setStats((prev) => ({ ...prev, teachersCount: prev.teachersCount + 1 }));
      setShowAddModal(false);
      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");
      setFeedback("Teacher account created successfully.");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Error adding teacher.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login/institute");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#07090e] text-neutral-400 flex items-center justify-center text-sm">
        Loading Institute Portal...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07090e] text-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-[#0b0e17] p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center font-bold text-blue-400">
              IP
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">
                {institute?.name || "Institute Portal"}
              </div>
              <div className="text-[11px] font-mono text-blue-400">
                {institute?.code}
              </div>
            </div>
          </div>

          <div className="text-[11px] uppercase tracking-widest text-neutral-500 mb-3">
            Management
          </div>
          <nav className="space-y-1.5">
            {(
              [
                ["overview", "Overview"],
                ["teachers", "Teachers"],
              ] as [Tab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  activeTab === key
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                    : "text-neutral-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="w-full rounded-xl border border-white/10 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 py-2 text-xs text-neutral-400 transition cursor-pointer"
        >
          Sign Out
        </button>
      </aside>

      {/* Main Content */}
      <section className="flex-1 flex flex-col">
        <header className="h-16 border-b border-white/10 px-8 flex items-center justify-between bg-[#0a0d14]">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-blue-400 font-semibold">
              Director Console
            </span>
            <h1 className="text-lg font-bold capitalize">{activeTab}</h1>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold px-4 py-2 text-sm transition cursor-pointer"
          >
            + Add Teacher
          </button>
        </header>

        <div className="p-8 space-y-6">
          {feedback && (
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-300">
              {feedback}
            </div>
          )}

          {activeTab === "overview" && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { label: "AI Token Balance", value: String(institute?.tokenBalance ?? 0) },
                  { label: "Active Teachers", value: String(stats.teachersCount) },
                  { label: "Active Batches", value: String(stats.batchesCount) },
                  { label: "Enrolled Students", value: String(stats.studentsCount) },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-[#0b0e17] p-5"
                  >
                    <div className="text-2xl font-bold text-white">
                      {stat.value}
                    </div>
                    <div className="text-xs text-neutral-400 mt-1">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b0e17] p-6">
                <h2 className="text-base font-semibold mb-1">
                  Getting Started
                </h2>
                <p className="text-sm text-neutral-400">
                  Click <span className="text-white font-medium">+ Add Teacher</span> to create faculty accounts. Your teachers can then sign in through the Teacher Console to create batches and share student invite links.
                </p>
              </div>
            </>
          )}

          {activeTab === "teachers" && (
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <h2 className="font-semibold text-sm">Institute Teachers</h2>
                <span className="text-xs text-neutral-400">
                  {examiners.length} total
                </span>
              </div>

              {examiners.length === 0 ? (
                <div className="p-10 text-center text-sm text-neutral-400">
                  No teachers added yet. Click{" "}
                  <span className="text-blue-400">+ Add Teacher</span> to create your first faculty account.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs text-neutral-400 bg-white/[0.02]">
                    <tr>
                      <th className="px-6 py-3">Name</th>
                      <th className="px-6 py-3">Email</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {examiners.map((ex) => (
                      <tr key={ex.id} className="hover:bg-white/[0.02]">
                        <td className="px-6 py-4 font-medium">{ex.name}</td>
                        <td className="px-6 py-4 text-neutral-300">{ex.email}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-xs bg-blue-500/15 text-blue-400">
                            {ex.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Add Teacher Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b0e17] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">Add New Teacher</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-neutral-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddTeacher} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">
                  Teacher Full Name
                </label>
                <input
                  required
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500/60"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">
                  Teacher Email
                </label>
                <input
                  type="email"
                  required
                  value={teacherEmail}
                  onChange={(e) => setTeacherEmail(e.target.value)}
                  placeholder="teacher@institute.edu"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500/60"
                />
              </div>

            <div>
  <label className="block text-xs text-neutral-400 mb-1">
    Temporary Password
  </label>
  <input
    type="password"
    required
    minLength={6}
    value={teacherPassword}
    onChange={(e) => setTeacherPassword(e.target.value)}
    placeholder="Enter temporary password"
    className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500/60"
  />
  <p
    className={`mt-1.5 text-[11px] ${
      teacherPassword.length > 0 && teacherPassword.length < 6
        ? "text-red-400"
        : "text-neutral-500"
    }`}
  >
    Password must contain a minimum of 6 characters.
  </p>
</div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-neutral-300 hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold px-5 py-2 text-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Adding..." : "Create Teacher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}