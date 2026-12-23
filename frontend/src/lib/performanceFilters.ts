import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
} from "@/models/PracticeQuestion";

export type PerformanceCategory = "practice" | "activity" | "exam";
export type SkillFilter = "all" | PracticeSkill;
export type BoardFilter = "all" | ExamBoard;
export type LevelFilter = "all" | CefrLevel;
export type ResultFilter = "all" | "mistakes" | "correct";
export type SortOrder = "newest" | "oldest";

export interface ActivityAttemptMeta {
  levelResults?: { level: number }[];
  totalMoves?: number;
  totalTimeSeconds?: number;
  isNewHighScore?: boolean;
}

export function formatDurationCompact(seconds?: number | null): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return "—";
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export const SKILL_FILTERS: readonly { id: SkillFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "lesen", label: "Lesen" },
  { id: "hoeren", label: "Hören" },
  { id: "schreiben", label: "Schreiben" },
  { id: "sprechen", label: "Sprechen" },
];

export const SKILL_DISPLAY_LABEL: Record<PracticeSkill, string> = {
  lesen: "Lesen",
  hoeren: "Hören",
  schreiben: "Schreiben",
  sprechen: "Sprechen",
};

export const BOARD_FILTERS: readonly { id: BoardFilter; label: string }[] = [
  { id: "all", label: "All Boards" },
  { id: "goethe", label: "Goethe" },
  { id: "telc", label: "telc" },
];

export const LEVEL_FILTERS: readonly { id: LevelFilter; label: string }[] = [
  { id: "all", label: "All Levels" },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
];

export const RESULT_FILTERS: readonly { id: ResultFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "mistakes", label: "Needs Review (Mistakes)" },
  { id: "correct", label: "Correct" },
];

export const SORT_OPTIONS: readonly { id: SortOrder; label: string }[] = [
  { id: "newest", label: "Newest First" },
  { id: "oldest", label: "Oldest First" },
];

/** Formats an ISO timestamp string into a compact localized date/time label. */
export function formatPerformanceDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Formats stored user or expected answers (booleans, strings, transcripts, or form objects). */
export function formatAttemptAnswer(ans: unknown): string | null {
  if (ans === null || ans === undefined) return null;
  if (typeof ans === "boolean") {
    return ans ? "Richtig (True)" : "Falsch (False)";
  }
  if (typeof ans === "string") {
    return ans.trim() || null;
  }
  if (typeof ans === "object" && !Array.isArray(ans)) {
    const obj = ans as Record<string, unknown>;
    if (typeof obj.text === "string" && obj.text.trim()) {
      return obj.text.trim();
    }
    if (typeof obj.transcript === "string" && obj.transcript.trim()) {
      return obj.transcript.trim();
    }
    const entries = Object.entries(obj)
      .filter(([, v]) => typeof v === "string" && v.trim())
      .map(([k, v]) => `${k}: ${String(v)}`);
    if (entries.length > 0) return entries.join(" · ");
  }
  return null;
}

export interface AttemptFilterParams {
  skill?: SkillFilter;
  board: BoardFilter;
  level: LevelFilter;
  result: ResultFilter;
  sort: SortOrder;
}

/** Filters practice attempts by skill, exam board, CEFR level, and result, then sorts by createdAt. */
export function filterAndSortAttempts<
  T extends {
    examBoard: ExamBoard;
    level: CefrLevel;
    skill: PracticeSkill;
    isCorrect: boolean;
    createdAt: string;
  },
>(items: readonly T[], filters: AttemptFilterParams): T[] {
  const filtered = items.filter((item) => {
    if (filters.skill && filters.skill !== "all" && item.skill !== filters.skill) {
      return false;
    }
    if (filters.board !== "all" && item.examBoard !== filters.board) {
      return false;
    }
    if (filters.level !== "all" && item.level !== filters.level) {
      return false;
    }
    if (filters.result === "mistakes" && item.isCorrect) {
      return false;
    }
    if (filters.result === "correct" && !item.isCorrect) {
      return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return filters.sort === "oldest" ? ta - tb : tb - ta;
  });
}
