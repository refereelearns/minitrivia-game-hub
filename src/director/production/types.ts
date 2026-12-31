/** Offline production contracts. Nothing here authorizes public serving. */
export type Evidence = "COMPUTED" | "EXISTING_BANK_UNVERIFIED";
export interface Candidate {
  readonly gameId: string;
  readonly id: string;
  readonly fingerprint: string;
  readonly pattern: string;
  readonly topic: string;
  readonly difficulty: number | null;
  readonly evidence: Evidence;
  readonly source: string;
  readonly payload: unknown;
  readonly answerSide?: 0 | 1;
}
export interface GameAdapter {
  readonly gameId: string;
  readonly dailyCount: number;
  readonly uniqueTopicsPerDay: boolean;
  readonly maxPatternPerDay: number;
  readonly balanceSides?: boolean;
  readonly neverRepeat?: boolean;
  pool(week: string): Candidate[];
  validate(candidate: Candidate): string[];
  legacy(day: string): Candidate[];
}
export interface HistoryEntry {
  gameId: string;
  day: string;
  fingerprint: string;
  pattern: string;
}
export interface PlanningPolicy {
  exactRepeatDays: number;
  patternWindowDays: number;
  reservePerGame: number;
  difficultyTargets: readonly (number | null)[];
}
export interface PlannedDay {
  day: string;
  games: { gameId: string; items: Candidate[]; missing: number }[];
}
export interface WeeklyPlan {
  schemaVersion: 1;
  status: "DRAFT" | "BLOCKED";
  week: string;
  policy: PlanningPolicy;
  days: PlannedDay[];
  reserves: { gameId: string; items: Candidate[]; missing: number }[];
  issues: string[];
  reviewRequired: string[];
  historyBasis: "RECONSTRUCTED_SCHEDULE" | "SUPPLIED_HISTORY";
}
