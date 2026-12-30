import { z } from "zod";
export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };
export const maxJsonBytes = 65536;
export const maxJsonDepth = 12;
const forbiddenKeys = new Set(["__proto__", "prototype", "constructor"]);
export function validateJson(value: unknown): asserts value is JsonValue {
  let nodes = 0;
  const visit = (item: unknown, depth: number) => {
    if (depth > maxJsonDepth || ++nodes > 10000)
      throw new Error("JSON exceeds structural limits (depth 12, 10000 nodes).");
    if (item === null || typeof item === "boolean" || typeof item === "string") return;
    if (typeof item === "number" && Number.isFinite(item)) return;
    if (Array.isArray(item)) {
      item.forEach((child) => visit(child, depth + 1));
      return;
    }
    if (typeof item === "object" && Object.getPrototypeOf(item) === Object.prototype) {
      for (const [key, child] of Object.entries(item)) {
        if (forbiddenKeys.has(key)) throw new Error("Unsafe JSON property.");
        visit(child, depth + 1);
      }
      return;
    }
    throw new Error("Only plain JSON data is accepted.");
  };
  visit(value, 0);
  if (new TextEncoder().encode(JSON.stringify(value)).length > maxJsonBytes)
    throw new Error("JSON exceeds 64 KiB.");
}
export const jsonObjectSchema = z.custom<JsonObject>((value) => {
  try {
    validateJson(value);
    return value !== null && typeof value === "object" && !Array.isArray(value);
  } catch {
    return false;
  }
}, "Expected a bounded plain JSON object.");
export const ruleEnvelopeSchema = z
  .object({
    schemaVersion: z.literal(1),
    kind: z.literal("game-rule-draft"),
    gameId: z.string().min(1).max(100),
    description: z.string().max(2000),
    rules: jsonObjectSchema,
  })
  .strict();
export type RuleEnvelope = z.infer<typeof ruleEnvelopeSchema>;
export const policySchema = z
  .object({
    difficultySystem: jsonObjectSchema.nullable(),
    worldPolicy: jsonObjectSchema.nullable(),
    weeklySchedule: jsonObjectSchema.nullable(),
    repetitionPolicy: jsonObjectSchema.nullable(),
  })
  .strict();
export const settingsSchema = z
  .object({
    schemaVersion: z.literal(1),
    directorStatus: z.literal("STANDBY"),
    aiGenerationEnabled: z.literal(false),
    automaticSchedulingEnabled: z.literal(false),
    automaticPublishingEnabled: z.literal(false),
    humanApprovalRequired: z.literal(true),
    aiBudgetLimitUsd: z.literal(0),
    ...policySchema.shape,
  })
  .strict();
export type DirectorSettings = z.infer<typeof settingsSchema>;
export function parseRuleImport(text: string, gameIds: readonly string[]): RuleEnvelope {
  if (new TextEncoder().encode(text).length > maxJsonBytes) throw new Error("JSON exceeds 64 KiB.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Malformed JSON.");
  }
  validateJson(value);
  const envelope = ruleEnvelopeSchema.parse(value);
  if (!gameIds.includes(envelope.gameId)) throw new Error("Unknown game ID.");
  return envelope;
}
