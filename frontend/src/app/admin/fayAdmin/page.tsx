"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Tab = "overview" | "institutes" | "developers";

interface InstituteRow {
  id: string;
  name: string;
  code: string;
  directorEmail: string;
  studentsCount: number;
  tokenBalance: number;
  status: "active" | "suspended";
}

export default function FayAdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form state for onboarding a new Institute + Director
  const [instName, setInstName] = useState("");
  const [instCode, setInstCode] = useState("");
  const [directorName, setDirectorName] = useState("");
  const [directorEmail, setDirectorEmail] = useState("");
  const [directorPassword, setDirectorPassword] = useState("");
  const [initialTokens, setInitialTokens] = useState("500");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Placeholder until connected to GET /api/admin/institutes
  const [institutes, setInstitutes] = useState<InstituteRow[]>([]);

  useEffect(() => {
  const loadInstitutes = async () => {
    try {
      const res = await fetch("/api/admin/institutes");
      if (res.status === 401) {
        router.push("/login/fayAdmin");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setInstitutes(data.institutes || []);
    } catch {
      // Ignore network errors
    }
  };
  loadInstitutes();
}, [router]);

  const handleCreateInstitute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/institutes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: instName.trim(),
          code: instCode.trim().toUpperCase(),
          directorName: directorName.trim(),
          directorEmail: directorEmail.trim().toLowerCase(),
          directorPassword,
          tokenBalance: Number(initialTokens) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create institute");

      setInstitutes((prev) => [data.institute, ...prev]);
      setShowCreateModal(false);
      setInstName("");
      setInstCode("");
      setDirectorName("");
      setDirectorEmail("");
      setDirectorPassword("");
      setFeedback("Institute & Director created successfully.");
    } catch (err: unknown) {
      setFeedback(
        err instanceof Error ? err.message : "Could not connect to backend API yet."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login/fayAdmin");
  };

  return (
    <main className="min-h-screen bg-[#07080a] text-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-[#0b0d12] p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400">
              FD
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight">fayAdmin</div>
              <div className="text-[11px] text-zinc-400">Developer Console</div>
            </div>
          </div>

          <div className="text-[11px] uppercase tracking-widest text-zinc-500 mb-3">
            Platform Control
          </div>
          <nav className="space-y-1.5">
            {(
              [
                ["overview", "Overview"],
                ["institutes", "Institutes"],
                ["developers", "Developers & Access"],
              ] as [Tab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  activeTab === key
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
            <div className="text-xs font-medium text-emerald-400">
              Authorized Dev Access
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Full database &amp; institute provisioning privileges.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full rounded-xl border border-white/10 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 py-2 text-xs text-zinc-400 transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <section className="flex-1 flex flex-col">
        <header className="h-16 border-b border-white/10 px-8 flex items-center justify-between bg-[#0a0c10]">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-emerald-400">
              German-Exam-Ai · Super Admin
            </span>
            <h1 className="text-lg font-bold capitalize">{activeTab}</h1>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-4 py-2 text-sm transition cursor-pointer"
          >
            + Onboard Institute
          </button>
        </header>

        <div className="p-8 space-y-6">
          {feedback && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {feedback}
            </div>
          )}

          {activeTab === "overview" && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { label: "Partner Institutes", value: String(institutes.length) },
                  { label: "Total Students", value: "0" },
                  { label: "Cached Dictionary Words", value: "Live" },
                  { label: "System Status", value: "Online" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-[#0d1015] p-5"
                  >
                    <div className="text-2xl font-bold text-white">{stat.value}</div>
                    <div className="text-xs text-zinc-400 mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0d1015] p-6">
                <h2 className="text-base font-semibold mb-1">
                  Quick Start for Developers
                </h2>
                <p className="text-sm text-zinc-400">
                  Use <span className="text-white font-medium">+ Onboard Institute</span> to create a coaching center (e.g., Los Andes) and generate its Director credentials. Once created, the Director logs in to add Examiners and Batches.
                </p>
              </div>
            </>
          )}

          {activeTab === "institutes" && (
            <div className="rounded-2xl border border-white/10 bg-[#0d1015] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <h2 className="font-semibold text-sm">Registered Institutes</h2>
                <span className="text-xs text-zinc-400">
                  {institutes.length} total
                </span>
              </div>

              {institutes.length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-400">
                  No institutes onboarded yet. Click{" "}
                  <span className="text-emerald-400">+ Onboard Institute</span> to
                  add your first partner institute.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs text-zinc-400 bg-white/[0.02]">
                    <tr>
                      <th className="px-6 py-3">Institute</th>
                      <th className="px-6 py-3">Code</th>
                      <th className="px-6 py-3">Director Email</th>
                      <th className="px-6 py-3">Tokens</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {institutes.map((inst) => (
                      <tr key={inst.id} className="hover:bg-white/[0.02]">
                        <td className="px-6 py-4 font-medium">{inst.name}</td>
                        <td className="px-6 py-4 font-mono text-emerald-400">
                          {inst.code}
                        </td>
                        <td className="px-6 py-4 text-zinc-300">
                          {inst.directorEmail}
                        </td>
                        <td className="px-6 py-4">{inst.tokenBalance}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-400">
                            {inst.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === "developers" && (
            <div className="rounded-2xl border border-white/10 bg-[#0d1015] p-6 space-y-3">
              <h2 className="font-semibold text-base">
                Developer &amp; Super Admin Accounts
              </h2>
              <p className="text-sm text-zinc-400">
                All users with <code className="text-emerald-400">role: &quot;admin&quot;</code> in MongoDB can sign in via{" "}
                <code className="text-zinc-200">/login/fayAdmin</code>. Keep developer accounts seeded directly in MongoDB—never expose a public signup for this role.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Create Institute Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0d1015] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">Onboard New Institute</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-zinc-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateInstitute} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Institute Name
                  </label>
                  <input
                    required
                    value={instName}
                    onChange={(e) => setInstName(e.target.value)}
                    placeholder="Los Andes Academy"
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Institute Code
                  </label>
                  <input
                    required
                    value={instCode}
                    onChange={(e) => setInstCode(e.target.value)}
                    placeholder="LOS-ANDES"
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm uppercase font-mono outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Director Full Name
                  </label>
                  <input
                    required
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    placeholder="Director Name"
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Initial Token Balance
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={initialTokens}
                    onChange={(e) => setInitialTokens(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Director Login Email
                </label>
                <input
                  type="email"
                  required
                  value={directorEmail}
                  onChange={(e) => setDirectorEmail(e.target.value)}
                  placeholder="director@losandes.edu"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  value={directorPassword}
                  onChange={(e) => setDirectorPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-5 py-2 text-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Institute"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}