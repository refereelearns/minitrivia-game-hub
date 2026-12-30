export type CapabilityStatus = "UNCONFIGURED" | "DISABLED" | "NOT_IMPLEMENTED" | "READY";
export type ReadinessStatus = CapabilityStatus | "BLOCKED";
export interface DirectorGameCapabilities {
  configuration: CapabilityStatus;
  ruleValidation: CapabilityStatus;
  contentGeneration: CapabilityStatus;
  contentValidation: CapabilityStatus;
  difficultyEstimation: CapabilityStatus;
  fingerprinting: CapabilityStatus;
  analytics: CapabilityStatus;
}
export interface GameMetadata {
  id: string;
  name: string;
  description: string;
  category: string;
  world: string;
}
export interface DirectorGame extends GameMetadata {
  playable: boolean;
  integrationEnabled: false;
  capabilities: DirectorGameCapabilities;
}
export interface ReadinessResult {
  gameId: string;
  status: ReadinessStatus;
  hasDraft: boolean;
  missing: string[];
}
