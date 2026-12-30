import type { DirectorGameCapabilities } from "../types";
import type { JsonObject } from "../schemas";
export interface ValidationFeedback {
  valid: boolean;
  errors: string[];
}
export interface DirectorGameAdapter {
  readonly gameId: string;
  readonly capabilities: DirectorGameCapabilities;
  validateConfiguration?: (configuration: JsonObject) => ValidationFeedback;
  validateRules?: (rules: JsonObject) => ValidationFeedback;
  generateContent?: (configuration: JsonObject) => Promise<JsonObject[]>;
  validateContent?: (content: JsonObject) => ValidationFeedback;
  estimateDifficulty?: (content: JsonObject) => number | null;
  fingerprint?: (content: JsonObject) => string;
}
// No game-specific implementations are registered in V0.1.
