"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface BatchInfo {
  name: string;
  inviteCode: string;
  instituteName: string;
  seatsLeft: number;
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
  const [targetLevel, setTargetLevel] = useState("B1");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const verifyCode = async () => {
      try {
        const res = await fetch(`/api/batches/${code}`);
        const data = await res.json();
        if (!res.ok) {
          setInvalidError(data.error || "This invite link is not valid.");
          return;
        }
        setBatch(data.batch);
      } catch {
        setInvalidError("Unable to verify invite link right now.");
      } finally {
        setChecking(false);
      }
    };
    if (code) verifyCode();
  }, [code]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          inviteCode: code,
          targetLevel,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      router.push("/students");
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <main className="min-h-screen bg-[#07090e] text-neutral-400 flex items-center justify-center text-sm">
        Verifying batch invite link...
      </main>
    );
  }

  if (invalidError || !batch) {
    return (
      <main className="min-h-screen bg-[#07090e] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl border border-red-500/30 bg-[#0b0e17] p-8 text-center">
          <h1 className="text-xl font-black text-red-400 mb-2">
            Invite Link Unavailable
          </h1>
          <p className="text-sm text-neutral-400 mb-6">{invalidError}</p>
          <Link
            href="/login/student"
            className="inline-block rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold px-5 py-2.5 text-sm transition"
          >
            Go to Student Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07090e] text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-neutral-800/80 bg-[#0b0e17] p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />

        <div className="mb-6">
          <span className="text-[11px] uppercase tracking-widest text-amber-400 font-bold">
            Batch Registration
          </span>
          <h1 className="text-2xl font-black tracking-tight mt-1">
            Create Student Account
          </h1>
          <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            Joining <span className="font-bold text-white">{batch.instituteName}</span> —{" "}
            <span className="font-semibold text-amber-400">{batch.name}</span>
          </div>
        </div>

        {formError && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {formError}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Full Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Full Name"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-neutral-600 outline-none focus:border-amber-500/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@email.com"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-neutral-600 outline-none focus:border-amber-500/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Target German Level
            </label>
            <select
              value={targetLevel}
              onChange={(e) => setTargetLevel(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#07090e] px-4 py-3 text-sm text-white outline-none focus:border-amber-500/60"
            >
              <option value="A1">A1 — Beginner</option>
              <option value="A2">A2 — Elementary</option>
              <option value="B1">B1 — Intermediate</option>
              <option value="B2">B2 — Upper Intermediate</option>
              <option value="C1">C1 — Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Create Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-neutral-600 outline-none focus:border-amber-500/60"
            />
            <p
              className={`mt-1.5 text-[11px] ${
                password.length > 0 && password.length < 6
                  ? "text-red-400"
                  : "text-neutral-500"
              }`}
            >
              Password must contain a minimum of 6 characters.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-semibold py-3 text-sm transition cursor-pointer"
          >
            {submitting ? "Creating Account..." : "Join Batch & Continue →"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-neutral-500">
          Already registered?{" "}
          <Link href="/login/student" className="text-amber-400 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </main>
  );
}