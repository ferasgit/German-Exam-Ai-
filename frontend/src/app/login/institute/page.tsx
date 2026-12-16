"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function InstituteLoginPage() {
  const router = useRouter();
  const [instituteCode, setInstituteCode] = useState("");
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
      const cleanCode = instituteCode.trim().toUpperCase();
      const cleanEmail = email.trim().toLowerCase();

      const res = await fetch("/api/auth/institute/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          instituteCode: cleanCode,
          email: cleanEmail,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Invalid institute credentials.");
        return;
      }

      router.push("/institute");
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full font-sans bg-gradient-to-br from-[#060913] via-[#0a1328] to-[#050811] text-zinc-100 flex items-center justify-center p-5 relative overflow-hidden">
      {/* Blue ambient gradient glows */}
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full bg-blue-600/20 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 right-[-10%] w-[460px] h-[460px] rounded-full bg-indigo-600/15 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-10 left-[-10%] w-[380px] h-[380px] rounded-full bg-sky-500/10 blur-[130px]" />

      <div className="w-full max-w-[420px] relative z-10">
        {/* Back Link */}
        <Link
          href="/role"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-blue-300 transition mb-6"
        >
          <span>←</span>
          <span>Back to Portal Selection</span>
        </Link>

        {/* Glass Card */}
        <div className="relative rounded-3xl bg-[#0c1324]/80 backdrop-blur-2xl border border-white/[0.08] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_40px_rgba(37,99,235,0.1)] overflow-hidden">
          {/* Subtle top blue accent line */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent" />

          {/* Header */}
          <div className="flex items-center gap-4 mb-7">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-[0_0_24px_rgba(37,99,235,0.45)] border border-blue-400/30">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"
                />
              </svg>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-400">
                Institute Portal
              </div>
              <h1 className="font-sans text-2xl font-semibold tracking-tight text-white mt-0.5 leading-tight">
                Director Sign In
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
                Institute Code
              </label>
              <input
                type="text"
                required
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value.toUpperCase())}
                placeholder="INST-CODE"
                className="w-full h-11 px-3.5 rounded-xl text-sm font-mono uppercase tracking-wider bg-[#070b15]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/80 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Director Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="director@institute.edu"
                className="w-full h-11 px-3.5 rounded-xl text-sm font-sans bg-[#070b15]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/80 focus:ring-2 focus:ring-blue-500/20 transition"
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
                  className="w-full h-11 pl-3.5 pr-16 rounded-xl text-sm font-sans bg-[#070b15]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/80 focus:ring-2 focus:ring-blue-500/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-blue-300 transition"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-[0_10px_28px_rgba(37,99,235,0.38)] active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Access Institute Portal →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}