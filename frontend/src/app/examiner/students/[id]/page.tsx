"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type StudentDetailResponse = {
  student: {
    _id: string;
    name: string;
    email: string;
    avatar: string | null;
    status: string;
    xp: number;
    streak: number;
    batchName: string;
    batchCode: string;
    batchLevel: string;
  };
  ranks: {
    instituteRank: number;
    instituteTotal: number;
    batchRank: number | null;
    batchTotal: number;
  };
  practiceActivities: {
    _id: string;
    title: string;
    xp: number;
    durationMin: number;
    date: string | null;
  }[];
  examResults: {
    _id: string;
    title: string;
    level: string;
    score: number;
    maxScore: number;
    status: string;
    date: string | null;
  }[];
};

export default function ExaminerStudentDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/examiner/students/${params.id}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login/examiner");
          return;
        }
        const json = await res.json();
        if (!res.ok) setError(json.error || "Unable to load student");
        else setData(json);
      })
      .finally(() => setLoading(false));
  }, [params?.id, router]);

  const initials = (data?.student.name || "ST")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#060c0a] text-zinc-100 p-8 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-40 right-[-10%] w-[520px] h-[520px] rounded-full bg-emerald-500/12 blur-[140px]" />

      <div className="max-w-5xl mx-auto relative z-10 space-y-6">
        <button
          onClick={() => router.push("/examiner")}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-emerald-300 transition"
        >
          <span>←</span>
          <span>Back to Teacher Console</span>
        </button>

        {loading && (
          <div className="py-16 text-center text-xs text-zinc-500">Loading...</div>
        )}

        {error && !loading && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* Profile Header */}
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                {data.student.avatar ? (
                  <img
                    src={data.student.avatar}
                    alt={data.student.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-emerald-500/35"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold text-lg flex items-center justify-center">
                    {initials}
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-xl font-semibold text-white">
                      {data.student.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {data.student.batchLevel}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-zinc-400 mt-1">
                    {data.student.email} · {data.student.batchName} ({data.student.batchCode})
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                  Total XP
                </div>
                <div className="text-2xl font-mono font-semibold text-emerald-400">
                  {data.student.xp.toLocaleString()} XP
                </div>
              </div>
            </div>

            {/* Ranks & Performance KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs text-zinc-400">Institute Rank</div>
                <div className="text-2xl font-mono font-semibold text-emerald-400 mt-1.5">
                  #{data.ranks.instituteRank}
                  <span className="text-xs text-zinc-500 font-normal">
                    {" "}
                    / {data.ranks.instituteTotal}
                  </span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs text-zinc-400">Batch Rank</div>
                <div className="text-2xl font-mono font-semibold text-white mt-1.5">
                  {data.ranks.batchRank ? `#${data.ranks.batchRank}` : "—"}
                  {data.ranks.batchTotal > 0 && (
                    <span className="text-xs text-zinc-500 font-normal">
                      {" "}
                      / {data.ranks.batchTotal}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs text-zinc-400">Practice Sessions</div>
                <div className="text-2xl font-mono font-semibold text-white mt-1.5">
                  {data.practiceActivities.length}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <div className="text-xs text-zinc-400">Exams Completed</div>
                <div className="text-2xl font-mono font-semibold text-white mt-1.5">
                  {data.examResults.length}
                </div>
              </div>
            </div>

            {/* Practice Activity & Exam Results */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Practice Activity */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-5 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold text-white">Practice Activity</h2>
                  <span className="text-xs font-mono text-zinc-500">
                    {data.practiceActivities.length} logged
                  </span>
                </div>

                {data.practiceActivities.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.08] py-8 text-center text-xs text-zinc-500">
                    No practice activity yet
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {data.practiceActivities.map((act) => (
                      <div
                        key={act._id}
                        className="px-4 py-3 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-white">{act.title}</div>
                          <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                            {act.date ? new Date(act.date).toLocaleDateString() : "—"}
                            {act.durationMin > 0 ? ` · ${act.durationMin} min` : ""}
                          </div>
                        </div>
                        <span className="text-xs font-mono font-semibold text-emerald-400">
                          +{act.xp} XP
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Exam Results */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-5 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold text-white">Exam Results</h2>
                  <span className="text-xs font-mono text-zinc-500">
                    {data.examResults.length} exams
                  </span>
                </div>

                {data.examResults.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.08] py-8 text-center text-xs text-zinc-500">
                    No exam results recorded yet
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {data.examResults.map((ex) => (
                      <div
                        key={ex._id}
                        className="px-4 py-3 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-white">{ex.title}</div>
                          <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                            {ex.level} ·{" "}
                            {ex.date ? new Date(ex.date).toLocaleDateString() : "—"}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-mono font-semibold text-emerald-400">
                            {ex.score}/{ex.maxScore}
                          </div>
                          <div className="text-[10px] text-zinc-400">{ex.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}