"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface BatchRow {
  id: string;
  name: string;
  inviteCode: string;
  maxSeats: number;
  studentCount: number;
  isLocked: boolean;
}

export default function ExaminerDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [teacher, setTeacher] = useState({ name: "", email: "" });
  const [institute, setInstitute] = useState({ name: "", code: "" });
  const [stats, setStats] = useState({ batchesCount: 0, totalStudents: 0 });
  const [batches, setBatches] = useState<BatchRow[]>([]);

  // Create Batch Modal
  const [showModal, setShowModal] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [maxSeats, setMaxSeats] = useState("40");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const loadBatches = async () => {
      try {
        const res = await fetch("/api/examiner/batches");
        if (res.status === 401) {
          router.push("/login/examiner");
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        setTeacher(data.teacher);
        setInstitute(data.institute);
        setStats(data.stats);
        setBatches(data.batches || []);
      } finally {
        setLoading(false);
      }
    };
    loadBatches();
  }, [router]);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/examiner/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: batchName.trim(),
          maxSeats: Number(maxSeats) || 40,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create batch.");

      setBatches((prev) => [data.batch, ...prev]);
      setStats((prev) => ({ ...prev, batchesCount: prev.batchesCount + 1 }));
      setShowModal(false);
      setBatchName("");
      setMaxSeats("40");
      setFeedback("Batch created! Copy the invite link to share with your students.");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Error creating batch.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async (batch: BatchRow) => {
    try {
      const res = await fetch("/api/examiner/batches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: batch.id, isLocked: !batch.isLocked }),
      });

      if (!res.ok) return;
      setBatches((prev) =>
        prev.map((b) =>
          b.id === batch.id ? { ...b, isLocked: !batch.isLocked } : b
        )
      );
    } catch {
      // Ignore network error
    }
  };

  const handleCopyInviteLink = (batch: BatchRow) => {
    const link = `${window.location.origin}/join/${batch.inviteCode}`;
    navigator.clipboard.writeText(link);
    setCopiedId(batch.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login/examiner");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#07090e] text-neutral-400 flex items-center justify-center text-sm">
        Loading Teacher Console...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07090e] text-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-[#0b0e17] p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400">
              TC
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">{teacher.name}</div>
              <div className="text-[11px] text-emerald-400 truncate">
                {institute.name}
              </div>
            </div>
          </div>

          <div className="text-[11px] uppercase tracking-widest text-neutral-500 mb-3">
            Workspace
          </div>
          <nav className="space-y-1.5">
            <div className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              My Batches
            </div>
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
            <span className="text-[11px] uppercase tracking-widest text-emerald-400 font-semibold">
              Teacher Console · {institute.code}
            </span>
            <h1 className="text-lg font-bold">Batch Management</h1>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-4 py-2 text-sm transition cursor-pointer"
          >
            + Create Batch
          </button>
        </header>

        <div className="p-8 space-y-6">
          {feedback && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {feedback}
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17] p-5">
              <div className="text-2xl font-bold">{stats.batchesCount}</div>
              <div className="text-xs text-neutral-400 mt-1">Active Batches</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17] p-5">
              <div className="text-2xl font-bold">{stats.totalStudents}</div>
              <div className="text-xs text-neutral-400 mt-1">
                Enrolled Students
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17] p-5">
              <div className="text-2xl font-bold text-emerald-400">Live</div>
              <div className="text-xs text-neutral-400 mt-1">
                Invite Link System
              </div>
            </div>
          </div>

          {/* Batches Table */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0e17] overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="font-semibold text-sm">Your Batches</h2>
              <span className="text-xs text-neutral-400">
                {batches.length} total
              </span>
            </div>

            {batches.length === 0 ? (
              <div className="p-10 text-center text-sm text-neutral-400">
                No batches created yet. Click{" "}
                <span className="text-emerald-400">+ Create Batch</span> to generate your first student invite link.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs text-neutral-400 bg-white/[0.02]">
                  <tr>
                    <th className="px-6 py-3">Batch Name</th>
                    <th className="px-6 py-3">Invite Code</th>
                    <th className="px-6 py-3">Seats</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {batches.map((b) => (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-medium">{b.name}</td>
                      <td className="px-6 py-4 font-mono text-emerald-400">
                        {b.inviteCode}
                      </td>
                      <td className="px-6 py-4 text-neutral-300">
                        {b.studentCount} / {b.maxSeats}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs ${
                            b.isLocked
                              ? "bg-red-500/15 text-red-400"
                              : "bg-emerald-500/15 text-emerald-400"
                          }`}
                        >
                          {b.isLocked ? "Locked" : "Open"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleCopyInviteLink(b)}
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 px-3 py-1.5 text-xs font-medium transition cursor-pointer"
                        >
                          {copiedId === b.id ? "Copied!" : "Copy Invite Link"}
                        </button>
                        <button
                          onClick={() => handleToggleLock(b)}
                          className="rounded-lg border border-white/10 hover:bg-white/5 text-neutral-300 px-3 py-1.5 text-xs transition cursor-pointer"
                        >
                          {b.isLocked ? "Unlock" : "Lock"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      {/* Create Batch Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b0e17] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">Create New Batch</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-neutral-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">
                  Batch Name
                </label>
                <input
                  required
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g., B1 Morning Batch"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">
                  Maximum Seats
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={maxSeats}
                  onChange={(e) => setMaxSeats(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-neutral-300 hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-5 py-2 text-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}