"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

type Person = { _id: string; name: string; email: string; xp?: number; status: string };

type InstituteItem = {
  _id: string;
  name: string;
  code: string;
  directorEmail: string;
  packageName: string;
  availableTokens: number;
  usedTokens: number;
  status: string;
  studentCount: number;
  teacherCount: number;
  batchCount: number;
  totalXp: number;
  students: Person[];
  teachers: Person[];
};

type AdminItem = { _id: string; name: string; email: string; role: string; createdAt?: string };

type DashboardData = {
  stats: {
    institutes: number;
    students: number;
    teachers: number;
    tokens: number;
    platformXp: number;
    wordCount: number;
    dbLatencyMs: number;
  };
  institutes: InstituteItem[];
  admins: AdminItem[];
};

export default function FayAdminConsole() {
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "institutes" | "access">("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Selected institute drawer
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"students" | "teachers">("students");
  const [topUpAmount, setTopUpAmount] = useState("500");
  const [savingAction, setSavingAction] = useState(false);

  // Onboard modal
  const [showOnboard, setShowOnboard] = useState(false);
  const [showDirectorPass, setShowDirectorPass] = useState(false);
  const [form, setForm] = useState({
    name: "",
    code: "",
    directorName: "",
    directorEmail: "",
    directorPassword: "",
    package: "Pro",
    tokens: "1000",
  });
  const [onboardError, setOnboardError] = useState("");

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedInstitute =
    data?.institutes.find((i) => i._id === selectedId) || null;

  const filteredInstitutes = (data?.institutes || []).filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.code.toLowerCase().includes(search.toLowerCase()) ||
      i.directorEmail.toLowerCase().includes(search.toLowerCase())
  );

  async function handleInstitutePatch(payload: Record<string, any>) {
    if (!selectedInstitute) return;
    setSavingAction(true);
    try {
      await fetch("/api/admin/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instituteId: selectedInstitute._id, ...payload }),
      });
      await loadData();
    } finally {
      setSavingAction(false);
    }
  }

  async function handleOnboard(e: React.FormEvent) {
    e.preventDefault();
    setOnboardError("");
    setSavingAction(true);
    try {
      const res = await fetch("/api/admin/institutes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          code: form.code.trim(),
          directorName: form.directorName.trim(),
          directorEmail: form.directorEmail.trim(),
          directorPassword: form.directorPassword,
          tokenBalance: Number(form.tokens) || 0,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setOnboardError(json.error || "Failed to onboard institute");
      } else {
        setShowOnboard(false);
        setForm({
          name: "",
          code: "",
          directorName: "",
          directorEmail: "",
          directorPassword: "",
          package: "Pro",
          tokens: "1000",
        });
        await loadData();
      }
    } finally {
      setSavingAction(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login/fayAdmin");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#0b0e17] text-zinc-100 flex relative overflow-hidden">
      {/* Subtle burgundy ambient glow */}
      <div className="pointer-events-none fixed -top-40 right-[-10%] w-[520px] h-[520px] rounded-full bg-[#e04845]/10 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-[-20%] left-[12%] w-[420px] h-[420px] rounded-full bg-[#7a1622]/15 blur-[140px]" />

      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-white/[0.07] bg-[#0d111c]/80 backdrop-blur-xl flex flex-col justify-between p-5 z-10">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-white/[0.07]">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#e04845] to-[#7a1622] flex items-center justify-center font-bold text-sm tracking-wide shadow-[0_0_20px_rgba(224,72,69,0.35)]">
              FD
            </div>
            <div>
              <div className="font-semibold text-sm tracking-tight">fayAdmin</div>
              <div className="text-[11px] text-zinc-500">Super Console</div>
            </div>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: "overview", label: "Overview" },
              { id: "institutes", label: "Institutes" },
              { id: "access", label: "Developers" },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as any)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? "bg-[#e04845]/15 text-white border border-[#e04845]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === "institutes" && data && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-white/[0.06] text-zinc-300">
                      {data.stats.institutes}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              DB Live
            </span>
            <span className="font-mono text-zinc-300">
              {data ? `${data.stats.dbLatencyMs}ms` : "—"}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-2.5 rounded-xl text-xs font-medium text-zinc-300 border border-white/[0.08] bg-white/[0.02] hover:border-[#e04845]/40 hover:text-white transition"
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
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#e04845] font-semibold">
              German-Exam-AI
            </div>
            <h1 className="text-2xl font-semibold tracking-tight mt-0.5 capitalize">
              {tab === "access" ? "Developers & Access" : tab}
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
              onClick={() => setShowOnboard(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#e04845] hover:bg-[#eb5754] text-white shadow-[0_0_24px_rgba(224,72,69,0.35)] transition"
            >
              + Onboard Institute
            </button>
          </div>
        </header>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: "Institutes", value: data?.stats.institutes ?? 0 },
                { label: "Students", value: data?.stats.students ?? 0 },
                { label: "Teachers", value: data?.stats.teachers ?? 0 },
                { label: "Tokens Pool", value: (data?.stats.tokens ?? 0).toLocaleString(), accent: true },
                { label: "Platform XP", value: (data?.stats.platformXp ?? 0).toLocaleString() },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] backdrop-blur-md hover:border-[#e04845]/30 transition"
                >
                  <div className="text-xs text-zinc-400">{kpi.label}</div>
                  <div
                    className={`text-3xl font-semibold tracking-tight mt-2 ${
                      kpi.accent ? "text-[#e04845]" : "text-white"
                    }`}
                  >
                    {loading ? "—" : kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Secondary Telemetry Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="px-5 py-4 rounded-2xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between">
                <span className="text-xs text-zinc-400">Dictionary Cache</span>
                <span className="text-sm font-semibold font-mono">
                  {data?.stats.wordCount ?? 0} words
                </span>
              </div>
              <div className="px-5 py-4 rounded-2xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between">
                <span className="text-xs text-zinc-400">Active Admins</span>
                <span className="text-sm font-semibold font-mono">
                  {data?.admins.length ?? 0}
                </span>
              </div>
              <div className="px-5 py-4 rounded-2xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between">
                <span className="text-xs text-zinc-400">API Latency</span>
                <span className="text-sm font-semibold font-mono text-emerald-400">
                  {data ? `${data.stats.dbLatencyMs} ms` : "—"}
                </span>
              </div>
            </div>

            {/* Compact Institutes Table */}
            <InstituteTable
              institutes={data?.institutes || []}
              onSelect={(id) => setSelectedId(id)}
              loading={loading}
            />
          </div>
        )}

        {/* INSTITUTES TAB */}
        {tab === "institutes" && (
          <div className="space-y-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search institute, code, or director email..."
              className="w-full max-w-md px-4 py-2.5 rounded-xl text-sm bg-white/[0.03] border border-white/[0.08] focus:outline-none focus:border-[#e04845]/60 placeholder:text-zinc-500"
            />
            <InstituteTable
              institutes={filteredInstitutes}
              onSelect={(id) => setSelectedId(id)}
              loading={loading}
            />
          </div>
        )}

        {/* DEVELOPERS TAB */}
        {tab === "access" && (
          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-5 py-3.5">Developer</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {(data?.admins || []).map((admin) => (
                  <tr key={admin._id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium">{admin.name}</td>
                    <td className="px-5 py-3.5 text-zinc-400 font-mono text-xs">{admin.email}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#e04845]/15 text-[#e04845] border border-[#e04845]/30">
                        {admin.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* INSTITUTE DETAIL SLIDE-OVER DRAWER */}
      {selectedInstitute && (
        <div
          onClick={() => setSelectedId(null)}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] h-full bg-[#0d111c] border-l border-white/[0.08] px-7 py-6 overflow-y-auto flex flex-col gap-6 shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.07]">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl font-semibold tracking-tight text-white truncate">
                    {selectedInstitute.name}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                      selectedInstitute.status === "active"
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-[#e04845]/15 text-[#e04845] border border-[#e04845]/30"
                    }`}
                  >
                    {selectedInstitute.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono mt-1.5 flex-wrap">
                  <span>{selectedInstitute.code}</span>
                  <span className="text-zinc-600">•</span>
                  <span className="truncate">{selectedInstitute.directorEmail}</span>
                </div>
              </div>

              <button
                onClick={() => setSelectedId(null)}
                aria-label="Close drawer"
                className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-xs text-zinc-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] transition"
              >
                ✕
              </button>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3.5">
              {[
                { label: "Students", val: selectedInstitute.studentCount },
                { label: "Teachers", val: selectedInstitute.teacherCount },
                {
                  label: "Available Tokens",
                  val: selectedInstitute.availableTokens.toLocaleString(),
                  accent: true,
                },
                { label: "Total XP", val: selectedInstitute.totalXp.toLocaleString() },
                {
                  label: "Package",
                  val:
                    selectedInstitute.packageName.charAt(0).toUpperCase() +
                    selectedInstitute.packageName.slice(1),
                },
                { label: "Batches", val: selectedInstitute.batchCount },
              ].map((m) => (
                <div
                  key={m.label}
                  className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] flex flex-col justify-between min-h-[84px]"
                >
                  <span className="text-xs text-zinc-400">{m.label}</span>
                  <span
                    className={`text-xl font-semibold tracking-tight mt-2 ${
                      m.accent ? "text-[#e04845] font-mono" : "text-white"
                    }`}
                  >
                    {m.val}
                  </span>
                </div>
              ))}
            </div>

            {/* Token & Access Control */}
            <div className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.07] space-y-3.5">
              <div className="text-xs font-medium text-zinc-300">
                Token &amp; Access Control
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  type="number"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  className="flex-1 h-10 px-3.5 rounded-lg text-sm bg-[#0b0e17] border border-white/[0.1] font-mono text-white focus:outline-none focus:border-[#e04845]"
                />
                <button
                  disabled={savingAction}
                  onClick={() =>
                    handleInstitutePatch({ addTokens: Number(topUpAmount) || 0 })
                  }
                  className="h-10 px-4 shrink-0 rounded-lg text-xs font-semibold bg-[#e04845] hover:bg-[#eb5754] text-white transition disabled:opacity-50"
                >
                  + Add Tokens
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {["Starter", "Pro", "Enterprise"].map((pkg) => {
                  const isCurrent =
                    selectedInstitute.packageName.toLowerCase() === pkg.toLowerCase();
                  return (
                    <button
                      key={pkg}
                      disabled={savingAction}
                      onClick={() => handleInstitutePatch({ packageName: pkg })}
                      className={`h-9 rounded-lg text-xs font-medium border transition ${
                        isCurrent
                          ? "bg-[#e04845]/15 border-[#e04845]/45 text-white"
                          : "bg-[#0b0e17]/70 border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/[0.16]"
                      }`}
                    >
                      {pkg}
                    </button>
                  );
                })}
              </div>

              <button
                disabled={savingAction}
                onClick={() =>
                  handleInstitutePatch({
                    status: selectedInstitute.status === "active" ? "suspended" : "active",
                  })
                }
                className="w-full h-9 rounded-lg text-xs font-medium border border-white/[0.09] bg-white/[0.02] hover:border-[#e04845]/45 text-zinc-300 hover:text-white transition"
              >
                {selectedInstitute.status === "active"
                  ? "Suspend Institute"
                  : "Activate Institute"}
              </button>
            </div>

            {/* Roster Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 border-b border-white/[0.07] pb-2.5">
                <button
                  onClick={() => setDrawerTab("students")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    drawerTab === "students"
                      ? "bg-[#e04845]/15 text-white border border-[#e04845]/35"
                      : "text-zinc-400 hover:text-white border border-transparent"
                  }`}
                >
                  Students ({selectedInstitute.studentCount})
                </button>
                <button
                  onClick={() => setDrawerTab("teachers")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    drawerTab === "teachers"
                      ? "bg-[#e04845]/15 text-white border border-[#e04845]/35"
                      : "text-zinc-400 hover:text-white border border-transparent"
                  }`}
                >
                  Teachers ({selectedInstitute.teacherCount})
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(drawerTab === "students"
                  ? selectedInstitute.students
                  : selectedInstitute.teachers
                ).map((p) => (
                  <div
                    key={p._id}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{p.name}</div>
                      <div className="text-[11px] text-zinc-500 font-mono truncate">
                        {p.email}
                      </div>
                    </div>
                    {drawerTab === "students" && (
                      <span className="text-xs font-mono text-[#e04845] font-semibold shrink-0">
                        {(p.xp ?? 0).toLocaleString()} XP
                      </span>
                    )}
                  </div>
                ))}

                {(drawerTab === "students"
                  ? selectedInstitute.students
                  : selectedInstitute.teachers
                ).length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] py-7 text-center text-xs text-zinc-500">
                    No records yet
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ONBOARD INSTITUTE MODAL */}
      {showOnboard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleOnboard}
            className="w-full max-w-md rounded-2xl bg-[#0e1320] border border-white/[0.09] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Onboard Institute</h2>
              <button
                type="button"
                onClick={() => setShowOnboard(false)}
                className="text-zinc-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {onboardError && (
              <div className="text-xs text-[#e04845] bg-[#e04845]/10 border border-[#e04845]/30 px-3 py-2 rounded-lg">
                {onboardError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Institute Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="col-span-2 px-3.5 py-2.5 rounded-xl text-sm bg-[#0b0e17] border border-white/[0.09] focus:outline-none focus:border-[#e04845]"
              />
              <input
                required
                placeholder="Code (e.g. INS-ABC)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="px-3.5 py-2.5 rounded-xl text-sm font-mono bg-[#0b0e17] border border-white/[0.09] focus:outline-none focus:border-[#e04845]"
              />
              <input
                type="number"
                required
                placeholder="Initial Tokens"
                value={form.tokens}
                onChange={(e) => setForm({ ...form, tokens: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl text-sm font-mono bg-[#0b0e17] border border-white/[0.09] focus:outline-none focus:border-[#e04845]"
              />
              <input
                required
                placeholder="Director Name"
                value={form.directorName}
                onChange={(e) => setForm({ ...form, directorName: e.target.value })}
                className="col-span-2 px-3.5 py-2.5 rounded-xl text-sm bg-[#0b0e17] border border-white/[0.09] focus:outline-none focus:border-[#e04845]"
              />
              <input
                type="email"
                required
                placeholder="Director Email"
                value={form.directorEmail}
                onChange={(e) => setForm({ ...form, directorEmail: e.target.value })}
                className="col-span-2 px-3.5 py-2.5 rounded-xl text-sm bg-[#0b0e17] border border-white/[0.09] focus:outline-none focus:border-[#e04845]"
              />
              <div className="col-span-2 relative">
                <input
                  type={showDirectorPass ? "text" : "password"}
                  required
                  placeholder="Director Password"
                  value={form.directorPassword}
                  onChange={(e) => setForm({ ...form, directorPassword: e.target.value })}
                  className="w-full pr-16 px-3.5 py-2.5 rounded-xl text-sm bg-[#0b0e17] border border-white/[0.09] focus:outline-none focus:border-[#e04845]"
                />
                <button
                  type="button"
                  onClick={() => setShowDirectorPass((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-white transition"
                >
                  {showDirectorPass ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingAction}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-[#e04845] hover:bg-[#eb5754] text-white shadow-[0_0_20px_rgba(224,72,69,0.3)] disabled:opacity-50"
            >
              {savingAction ? "Creating..." : "Create Institute"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function InstituteTable({
  institutes,
  onSelect,
  loading,
}: {
  institutes: InstituteItem[];
  onSelect: (id: string) => void;
  loading: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] overflow-hidden backdrop-blur-md">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
          <tr>
            <th className="px-5 py-3.5">Institute</th>
            <th className="px-5 py-3.5">Package</th>
            <th className="px-5 py-3.5">Students</th>
            <th className="px-5 py-3.5">Teachers</th>
            <th className="px-5 py-3.5">Tokens</th>
            <th className="px-5 py-3.5">Total XP</th>
            <th className="px-5 py-3.5">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {loading && (
            <tr>
              <td colSpan={7} className="px-5 py-8 text-center text-xs text-zinc-500">
                Loading...
              </td>
            </tr>
          )}
          {!loading && institutes.length === 0 && (
            <tr>
              <td colSpan={7} className="px-5 py-8 text-center text-xs text-zinc-500">
                No institutes onboarded yet
              </td>
            </tr>
          )}
          {institutes.map((inst) => (
            <tr
              key={inst._id}
              onClick={() => onSelect(inst._id)}
              className="cursor-pointer hover:bg-[#e04845]/[0.06] transition"
            >
              <td className="px-5 py-3.5">
                <div className="font-medium text-white">{inst.name}</div>
                <div className="text-[11px] text-zinc-500 font-mono">{inst.code}</div>
              </td>
              <td className="px-5 py-3.5 text-xs text-zinc-300">{inst.packageName}</td>
              <td className="px-5 py-3.5 font-mono text-zinc-200">{inst.studentCount}</td>
              <td className="px-5 py-3.5 font-mono text-zinc-200">{inst.teacherCount}</td>
              <td className="px-5 py-3.5 font-mono text-[#e04845] font-semibold">
                {inst.availableTokens.toLocaleString()}
              </td>
              <td className="px-5 py-3.5 font-mono text-zinc-300">
                {inst.totalXp.toLocaleString()}
              </td>
              <td className="px-5 py-3.5">
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                    inst.status === "active"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-[#e04845]/15 text-[#e04845]"
                  }`}
                >
                  {inst.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}