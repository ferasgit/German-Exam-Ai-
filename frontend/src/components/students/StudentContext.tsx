"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  targetLevel: string;
  instituteName: string;
  instituteCode: string;
  batchName: string;
  batchCode: string;
  batchLevel: string;
  status: string;
  avatar: string | null;
}

export interface StudentStats {
  totalXp: number;
  completedCount: number;
  streak: number;
  tokens: number;
  instituteRank: number;
  instituteTotal: number;
  batchRank: number | null;
  batchTotal: number;
}

export interface BatchLeaderboardRow {
  id: string;
  name: string;
  xp: number;
  rank: number;
  isCurrentUser: boolean;
}

export interface InstituteLeaderboardRow {
  id: string;
  name: string;
  batchName: string;
  xp: number;
  rank: number;
  isCurrentUser: boolean;
}

export interface StudentActivityItem {
  id: string;
  type: string;
  title: string;
  score: number;
  maxScore: number;
  xpEarned: number;
  createdAt: string;
}

export interface StudentDashboardData {
  student: StudentProfile;
  stats: StudentStats;
  leaderboards: {
    batch: BatchLeaderboardRow[];
    institute: InstituteLeaderboardRow[];
  };
  activities: StudentActivityItem[];
}

interface StudentContextValue {
  data: StudentDashboardData | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const StudentContext = createContext<StudentContextValue>({
  data: null,
  loading: true,
  refresh: async () => {},
});

export function StudentProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/student/activity", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login/student");
        return;
      }
      if (res.ok) {
        const json: StudentDashboardData = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <StudentContext.Provider value={{ data, loading, refresh }}>
      {children}
    </StudentContext.Provider>
  );
}

export function useStudentData() {
  return useContext(StudentContext);
}
