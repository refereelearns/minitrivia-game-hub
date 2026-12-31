const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = 86_400_000;
export function dayNumber(day: string): number {
  if (!datePattern.test(day)) throw new Error("Expected ISO calendar date");
  const stamp = Date.parse(day + "T00:00:00Z");
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== day)
    throw new Error("Invalid calendar date");
  return stamp / dayMs;
}
export function addDays(day: string, count: number): string {
  if (!Number.isSafeInteger(count)) throw new Error("Invalid day offset");
  return new Date((dayNumber(day) + count) * dayMs).toISOString().slice(0, 10);
}
export function weekday(day: string): number {
  return new Date(dayNumber(day) * dayMs).getUTCDay();
}
export function requireMonday(day: string): string {
  if (weekday(day) !== 1) throw new Error("Plan start must be Monday");
  return day;
}
const local = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export function berlinClock(now: Date) {
  const parts = local.formatToParts(now);
  const part = (key: string) => parts.find((p) => p.type === key)?.value ?? "";
  return { day: part("year") + "-" + part("month") + "-" + part("day"),
    hour: Number(part("hour")), minute: Number(part("minute")) };
}
/** A scheduler may call this repeatedly; persistence must claim week atomically before running. */
export function dueWeeklyPlan(now: Date): string | null {
  const { day, hour } = berlinClock(now);
  return weekday(day) === 6 && hour >= 6 ? addDays(day, 2) : null;
}
export function nextMonday(now: Date): string {
  const { day } = berlinClock(now);
  return addDays(day, (8 - weekday(day)) % 7 || 7);
}
