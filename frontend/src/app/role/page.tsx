// frontend/src/app/role/page.tsx
"use client";

import Link from "next/link";

export default function RoleSelectionPage() {
  return (
    <div className="min-h-screen bg-[#07090e] flex flex-col items-center justify-center p-6 selection:bg-amber-500/30">
      <div className="w-full max-w-6xl">
        <Link
          href="/"
          className="text-xs font-bold text-neutral-500 hover:text-white mb-8 inline-block transition-colors"
        >
          &larr; Back to Home
        </Link>

        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-2">
            Select Your Portal
          </h1>
          <p className="text-sm text-neutral-400">
            Choose your workspace to sign in and continue to the German Exam AI platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* STUDENT PORTAL CARD */}
          <Link
            href="/login/student"
            className="group relative flex flex-col bg-[#0b0e17] border border-neutral-800/80 hover:border-amber-500/50 rounded-3xl p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-amber-500/10 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-36 h-36 bg-amber-500/10 blur-[65px] rounded-full group-hover:bg-amber-500/20 transition-all" />

            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-white mb-6 shadow-lg shadow-amber-500/20">
              <svg
                className="w-7 h-7"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 14l9-5-9-5-9 5 9 5z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 14l6.16-3.422A12.083 12.083 0 0118 20.055M12 14L5.84 10.578A12.083 12.083 0 006 20.055M12 14v7"
                />
              </svg>
            </div>

            <h2 className="text-2xl font-black text-white mb-2 group-hover:text-amber-400 transition-colors">
              Student Portal
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed mb-8">
              Practice A1–C1 reading, writing, and speaking drills, review smart flashcards, and track your exam readiness.
            </p>

            <span className="mt-auto text-xs font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
              Student Login
              <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
            </span>
          </Link>

          {/* TEACHER CONSOLE CARD */}
          <Link
            href="/login/examiner"
            className="group relative flex flex-col bg-[#0b0e17] border border-neutral-800/80 hover:border-emerald-500/50 rounded-3xl p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-500/10 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 blur-[65px] rounded-full group-hover:bg-emerald-500/20 transition-all" />

            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white mb-6 shadow-lg shadow-emerald-500/20">
              <svg
                className="w-7 h-7"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>

            <h2 className="text-2xl font-black text-white mb-2 group-hover:text-emerald-400 transition-colors">
              Teacher Console
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed mb-8">
              Create student batches, share invite links, review AI mock exam transcripts, and monitor class performance.
            </p>

            <span className="mt-auto text-xs font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-2">
              Teacher Login
              <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
            </span>
          </Link>

          {/* INSTITUTE PORTAL CARD */}
          <Link
            href="/login/institute"
            className="group relative flex flex-col bg-[#0b0e17] border border-neutral-800/80 hover:border-blue-500/50 rounded-3xl p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-500/10 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-36 h-36 bg-blue-500/10 blur-[65px] rounded-full group-hover:bg-blue-500/20 transition-all" />

            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white mb-6 shadow-lg shadow-blue-500/20">
              <svg
                className="w-7 h-7"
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

            <h2 className="text-2xl font-black text-white mb-2 group-hover:text-blue-400 transition-colors">
              Institute Portal
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed mb-8">
              Manage faculty accounts, allocate AI exam tokens, and oversee institute-wide analytics and student rosters.
            </p>

            <span className="mt-auto text-xs font-bold text-blue-400 uppercase tracking-widest flex items-center gap-2">
              Institute Login
              <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}