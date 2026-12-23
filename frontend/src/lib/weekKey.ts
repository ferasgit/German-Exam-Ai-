/**
 * ISO-8601 week helpers used for deterministic weekly Grammar Sprint rotation
 * and Monday 00:00 UTC reset countdowns.
 */

export function getCurrentWeekKey(date: Date = new Date()): string {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  // Shift to Thursday in current ISO week to determine the ISO week-numbering year
  const isoDay = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - isoDay);

  const isoYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7
  );

  return `${isoYear}-W${String(weekNo).padStart(2, "0")}`;
}

export function getWeekNumber(weekKey: string): number {
  const match = weekKey.match(/^\d{4}-W(\d{1,2})$/);
  if (!match) return 1;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function getNextMondayResetIso(fromDate: Date = new Date()): string {
  const isoDay = fromDate.getUTCDay() || 7; // Monday = 1 ... Sunday = 7
  const daysUntilNextMonday = 8 - isoDay;
  const nextMonday = new Date(
    Date.UTC(
      fromDate.getUTCFullYear(),
      fromDate.getUTCMonth(),
      fromDate.getUTCDate() + daysUntilNextMonday,
      0,
      0,
      0,
      0
    )
  );
  return nextMonday.toISOString();
}
