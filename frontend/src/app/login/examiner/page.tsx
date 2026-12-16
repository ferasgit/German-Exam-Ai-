"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ExaminerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/examiner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Invalid teacher credentials.");
        return;
      }

      router.push("/examiner");
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full font-sans bg-gradient-to-br from-[#050b0a] via-[#071a16] to-[#050908] text-zinc-100 flex items-center justify-center p-5 relative overflow-hidden">
      {/* Emerald ambient gradient glows */}
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full bg-emerald-500/20 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 right-[-10%] w-[460px] h-[460px] rounded-full bg-teal-600/15 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-10 left-[-10%] w-[380px] h-[380px] rounded-full bg-emerald-400/10 blur-[130px]" />

      <div className="w-full max-w-[420px] relative z-10">
        {/* Back Link */}
        <Link
          href="/role"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-emerald-300 transition mb-6"
        >
          <span>←</span>
          <span>Back to Portal Selection</span>
        </Link>

        {/* Glass Card */}
        <div className="relative rounded-3xl bg-[#0a1513]/80 backdrop-blur-2xl border border-white/[0.08] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_40px_rgba(16,185,129,0.1)] overflow-hidden">
          {/* Subtle top emerald accent line */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />

          {/* Header */}
          <div className="flex items-center gap-4 mb-7">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.4)] border border-emerald-300/30">
              <svg
                className="w-6 h-6 text-[#04140e]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                />
              </svg>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
                Teacher Console
              </div>
              <h1
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                className="font-sans text-2xl font-semibold tracking-tight text-white mt-0.5 leading-tight"
              >
                Faculty Sign In
              </h1>
            </div>
          </div>

          {error && (
            <div className="mb-5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-red-300 bg-red-500/10 border border-red-500/30">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Teacher Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@institute.edu"
                className="w-full h-11 px-3.5 rounded-xl text-sm font-sans bg-[#060d0b]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/80 focus:ring-2 focus:ring-emerald-500/20 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-11 pl-3.5 pr-16 rounded-xl text-sm font-sans bg-[#060d0b]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/80 focus:ring-2 focus:ring-emerald-500/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-emerald-300 transition"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-xl text-sm font-semibold text-[#04140e] bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 shadow-[0_10px_28px_rgba(16,185,129,0.35)] active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Access Teacher Console →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}