"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface BatchInfo {
  name: string;
  inviteCode: string;
  instituteName: string;
  seatsLeft: number;
  level?: string;
}

export default function JoinBatchPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = params.code;

  const [batch, setBatch] = useState<BatchInfo | null>(null);
  const [checking, setChecking] = useState(true);
  const [invalidError, setInvalidError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const verifyCode = async () => {
      try {
        const res = await fetch(`/api/batches/${code}`);
        const data = await res.json();
        if (!res.ok) {
          setInvalidError(data.error || "Invalid invite link.");
          return;
        }
        setBatch(data.batch);
      } catch {
        setInvalidError("Unable to verify invite link.");
      } finally {
        setChecking(false);
      }
    };
    if (code) verifyCode();
  }, [code]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (password.length < 6) {
      setFormError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          inviteCode: code,
          ...(batch?.level ? { targetLevel: batch.level } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      router.push("/students");
      router.refresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <main className="min-h-screen w-full font-sans bg-gradient-to-br from-[#0c0905] via-[#1c1307] to-[#090705] text-zinc-400 flex items-center justify-center text-xs font-mono">
        Verifying invite...
      </main>
    );
  }

  if (invalidError || !batch) {
    return (
      <main className="min-h-screen w-full font-sans bg-gradient-to-br from-[#0c0905] via-[#1c1307] to-[#090705] text-zinc-100 flex items-center justify-center p-5 relative overflow-hidden">
        <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[540px] h-[320px] rounded-full bg-amber-500/15 blur-[130px]" />

        <div className="w-full max-w-[400px] rounded-3xl bg-[#161009]/80 backdrop-blur-2xl border border-red-500/25 p-8 text-center shadow-2xl relative z-10">
          <h1
            style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            className="text-xl font-semibold text-red-400 mb-2"
          >
            Invite Unavailable
          </h1>
          <p className="text-xs text-zinc-400 mb-6">{invalidError}</p>
          <Link
            href="/login/student"
            className="inline-flex items-center justify-center w-full h-11 rounded-xl text-sm font-semibold text-[#1a0f02] bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 transition"
          >
            Student Sign In →
          </Link>
        </div>
      </main>
    );
  }

  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <main className="min-h-screen w-full font-sans bg-gradient-to-br from-[#0c0905] via-[#1c1307] to-[#090705] text-zinc-100 flex items-center justify-center p-5 relative overflow-hidden">
      {/* Yellow / Amber ambient gradient glows */}
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full bg-amber-400/20 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 right-[-10%] w-[460px] h-[460px] rounded-full bg-yellow-500/15 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-10 left-[-10%] w-[380px] h-[380px] rounded-full bg-amber-500/10 blur-[130px]" />

      <div className="w-full max-w-[430px] relative z-10">
        {/* Glass Card */}
        <div className="relative rounded-3xl bg-[#161009]/80 backdrop-blur-2xl border border-white/[0.08] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_40px_rgba(245,158,11,0.12)] overflow-hidden">
          {/* Subtle top yellow-amber accent line */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />

          {/* Header */}
          <div className="flex items-center gap-4 mb-5">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.4)] border border-yellow-300/30">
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

            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                Student Registration
              </div>
              <h1
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                className="font-sans text-2xl font-semibold tracking-tight text-white mt-0.5 leading-tight"
              >
                Create Account
              </h1>
            </div>
          </div>

          {/* Compact Batch Strip */}
          <div className="mb-6 px-3.5 py-2.5 rounded-xl bg-amber-400/[0.07] border border-amber-400/20 flex items-center justify-between gap-2 text-xs">
            <div className="truncate">
              <span className="font-semibold text-white">{batch.instituteName}</span>
              <span className="text-zinc-500 mx-1.5">·</span>
              <span className="text-amber-300 font-medium">{batch.name}</span>
            </div>
            <span className="font-mono text-[11px] text-amber-400/90 shrink-0">
              {batch.inviteCode || code}
            </span>
          </div>

          {formError && (
            <div className="mb-5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-red-300 bg-red-500/10 border border-red-500/30">
              {formError}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Full Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-11 px-3.5 rounded-xl text-sm font-sans bg-[#0e0a05]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@email.com"
                className="w-full h-11 px-3.5 rounded-xl text-sm font-sans bg-[#0e0a05]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 transition"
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
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full h-11 pl-3.5 pr-16 rounded-xl text-sm font-sans bg-[#0e0a05]/90 border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 transition"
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

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={`w-full h-11 pl-3.5 pr-16 rounded-xl text-sm font-sans bg-[#0e0a05]/90 border text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition ${
                    passwordsMismatch
                      ? "border-red-500/70 focus:border-red-500 focus:ring-red-500/20"
                      : "border-white/[0.08] focus:border-amber-400/80 focus:ring-amber-400/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-amber-300 transition"
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || passwordsMismatch}
              className="w-full h-11 mt-2 rounded-xl text-sm font-semibold text-[#1a0f02] bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 shadow-[0_10px_28px_rgba(245,158,11,0.35)] active:scale-[0.99] transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Creating Account..." : "Join Batch →"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-zinc-500">
            Already registered?{" "}
            <Link
              href="/login/student"
              className="text-amber-400 hover:text-amber-300 font-medium transition"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}