import { evaluateReadiness } from "./readiness";
import type { DirectorGame } from "./types";
export function checkDirectorReadiness(
  games: readonly DirectorGame[],
  draftGameIds: readonly string[],
) {
  return {
    status: "BLOCKED" as const,
    games: games.map((game) => evaluateReadiness(game, draftGameIds.includes(game.id))),
    stages: {
      readiness: "READY",
      historicalAnalysis: "NOT_IMPLEMENTED",
      planning: "NOT_IMPLEMENTED",
      generation: "DISABLED",
      validation: "NOT_IMPLEMENTED",
      difficulty: "NOT_IMPLEMENTED",
      repetition: "NOT_IMPLEMENTED",
      humanReview: "NOT_IMPLEMENTED",
      publishing: "DISABLED",
    },
    aiRequestCount: 0,
    aiCostUsd: 0,
  };
}
