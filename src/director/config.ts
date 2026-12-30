import { settingsSchema, type DirectorSettings } from "./schemas";
export const defaultSettings: DirectorSettings = settingsSchema.parse({
  schemaVersion: 1,
  directorStatus: "STANDBY",
  aiGenerationEnabled: false,
  automaticSchedulingEnabled: false,
  automaticPublishingEnabled: false,
  humanApprovalRequired: true,
  aiBudgetLimitUsd: 0,
  difficultySystem: null,
  worldPolicy: null,
  weeklySchedule: null,
  repetitionPolicy: null,
});
