import type { DirectorGame, GameMetadata } from "./types";
// Input comes exclusively from the existing catalog; never persist these names or worlds.
export function projectRegistry(entries: readonly GameMetadata[]): DirectorGame[] {
  return entries.map(({ id, name, description, category, world }) => ({
    id,
    name,
    description,
    category,
    world,
    playable: true,
    integrationEnabled: false,
    capabilities: {
      configuration: "UNCONFIGURED",
      ruleValidation: "NOT_IMPLEMENTED",
      contentGeneration: "NOT_IMPLEMENTED",
      contentValidation: "NOT_IMPLEMENTED",
      difficultyEstimation: "NOT_IMPLEMENTED",
      fingerprinting: "NOT_IMPLEMENTED",
      analytics: "NOT_IMPLEMENTED",
    },
  }));
}
