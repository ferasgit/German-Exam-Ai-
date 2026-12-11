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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/institute/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instituteCode: instituteCode.trim().toUpperCase(),
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed.");
      }

      router.push("/institute");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07090e] text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link
          href="/role"
          className="inline-flex items-center text-xs font-bold text-neutral-500 hover:text-white transition mb-8"
        >
          &larr; Back to Portal Selection
        </Link>

        <div className="rounded-3xl border border-neutral-800/80 bg-[#0b0e17] p-8 shadow-2xl">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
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
                  d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1m4 0h1M9 13h1m4 0h1M9 17h6"
                />
              </svg>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-widest text-blue-400 font-bold">
                Institute Portal
              </span>
              <h1 className="text-xl font-black tracking-tight">
                Director Sign In
              </h1>
            </div>
          </div>

          <p className="text-sm text-neutral-400 mb-6">
            Sign in with your assigned institute code and director credentials to manage teachers and tokens.
          </p>

          {error && (
            <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Institute Code
              </label>
              <input
                type="text"
                required
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value)}
                placeholder="INST-CODE"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm uppercase font-mono text-white placeholder-neutral-600 outline-none focus:border-blue-500/60 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Director Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="director@institute.edu"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-neutral-600 outline-none focus:border-blue-500/60 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 pr-16 text-sm text-white placeholder-neutral-600 outline-none focus:border-blue-500/60 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-white font-semibold py-3 text-sm transition cursor-pointer"
            >
              {loading ? "Signing In..." : "Access Institute Portal →"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}