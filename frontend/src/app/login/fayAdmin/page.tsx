"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function FayAdminLoginPage() {
  const router = useRouter();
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
      const res = await fetch("/api/auth/fay-admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Invalid developer credentials.");
      }

      router.push("/admin/fayAdmin");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07080b] text-zinc-100 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-36 left-1/2 -translate-x-1/2 w-[560px] h-[300px] rounded-full bg-[#e04845]/10 blur-[130px]" />

      <div className="w-full max-w-[400px] relative z-10">
        <Link
          href="/role"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition mb-6"
        >
          <span>&larr;</span>
          <span>Back</span>
        </Link>

        <div className="relative rounded-2xl border border-white/[0.08] bg-[#0c0e14]/90 backdrop-blur-xl p-8 shadow-[0_24px_80px_rgba(0,0,0,0.7)] overflow-hidden">
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#e04845]/55 to-transparent" />

          {/* Header */}
          <div className="flex items-center gap-3.5 mb-7">
            <div className="h-10 w-10 shrink-0 rounded-xl bg-[rgba(224,72,69,0.12)] border border-[#e04845]/30 flex items-center justify-center font-semibold text-sm tracking-tight text-[#e04845]">
              FD
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Admin Sign In
            </h1>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-[#e04845]/35 bg-[rgba(224,72,69,0.1)] px-3.5 py-2.5 text-xs font-medium text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-400">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dev@faydev.hq"
                className="w-full h-11 rounded-xl border border-white/[0.08] bg-[#07080b]/90 px-3.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#e04845]/75 focus:ring-2 focus:ring-[#e04845]/20 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-400">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-11 rounded-xl border border-white/[0.08] bg-[#07080b]/90 pl-3.5 pr-16 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#e04845]/75 focus:ring-2 focus:ring-[#e04845]/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-white transition"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-xl bg-[#e04845] hover:bg-[#c93b38] disabled:opacity-50 text-white font-semibold text-sm shadow-[0_8px_24px_rgba(224,72,69,0.28)] active:scale-[0.99] transition cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}