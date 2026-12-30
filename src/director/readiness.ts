import type { DirectorGame, ReadinessResult } from "./types";
import type { DirectorGameAdapter } from "./adapters/types";
export function evaluateReadiness(
  game: DirectorGame,
  hasDraft: boolean,
  adapter?: DirectorGameAdapter,
): ReadinessResult {
  const implementation = adapter?.gameId === game.id ? adapter : undefined;
  const missing: string[] = [];
  if (!hasDraft) missing.push("Game rules not configured");
  // Status labels are not evidence of implementations. V0.1 never approves drafts.
  if (!implementation?.validateConfiguration)
    missing.push("Game-specific configuration schema not implemented");
  if (!implementation?.validateRules) missing.push("Game-specific rule validator not implemented");
  if (!implementation?.generateContent) missing.push("Content generator not implemented");
  if (!implementation?.validateContent) missing.push("Content validator not implemented");
  if (!implementation?.estimateDifficulty) missing.push("Difficulty estimator not implemented");
  if (!implementation?.fingerprint) missing.push("Content fingerprinting not implemented");
  missing.push(
    "Game rules not approved",
    "AI provider disabled (budget $0)",
    "Scheduling unavailable",
    "Publishing unavailable",
  );
  return { gameId: game.id, status: "BLOCKED", hasDraft, missing };
}
