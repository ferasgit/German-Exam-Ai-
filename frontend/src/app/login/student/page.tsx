"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function StudentLoginPage() {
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
      const res = await fetch("/api/auth/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Invalid student credentials.");
        return;
      }

      router.push("/students");
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full font-sans bg-gradient-to-br from-[#0c0905] via-[#1c1307] to-[#090705] text-zinc-100 flex items-center justify-center p-5 relative overflow-hidden">
      {/* Amber ambient gradient glows */}
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full bg-amber-500/20 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 right-[-10%] w-[460px] h-[460px] rounded-full bg-orange-600/15 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-10 left-[-10%] w-[380px] h-[380px] rounded-full bg-amber-400/10 blur-[130px]" />

      <div className="w-full max-w-[420px] relative z-10">
        {/* Back Link */}
        <Link
          href="/role"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-amber-300 transition mb-6"
        >
          <span>←</span>
          <span>Back to Portal Selection</span>
        </Link>

        {/* Glass Card */}
        <div className="relative rounded-3xl bg-[#161009]/80 backdrop-blur-2xl border border-white/[0.08] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_40px_rgba(245,158,11,0.1)] overflow-hidden">
          {/* Subtle top amber accent line */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />

          {/* Header */}
          <div className="flex items-center gap-4 mb-7">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.4)] border border-amber-300/30">
              <svg
                className="w-6 h-6 text-[#1a0f02]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"
                />
              </svg>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                Student Portal
              </div>
              <h1
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                className="font-sans text-2xl font-semibold tracking-tight text-white mt-0.5 leading-tight"
              >
                Student Sign In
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
                Student Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@email.com"
                className="w-full h-11 px-3.5 rounded-xl text-sm font-sans bg-[#0e0a05]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/80 focus:ring-2 focus:ring-amber-500/20 transition"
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
                  className="w-full h-11 pl-3.5 pr-16 rounded-xl text-sm font-sans bg-[#0e0a05]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/80 focus:ring-2 focus:ring-amber-500/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-amber-300 transition"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-xl text-sm font-semibold text-[#1a0f02] bg-gradient-to-r from-amber-500 to-orange-400 hover:from-amber-400 hover:to-amber-300 shadow-[0_10px_28px_rgba(245,158,11,0.35)] active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Enter Student Portal →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}