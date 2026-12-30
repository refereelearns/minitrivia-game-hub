import { z } from "zod";
import { maxJsonBytes, settingsSchema, validateJson } from "./schemas";
const envelope = z
  .object({
    schemaVersion: z.literal(1),
    kind: z.literal("director-settings-draft"),
    settings: settingsSchema,
  })
  .strict();
export function parseSettingsImport(text: string) {
  if (new TextEncoder().encode(text).length > maxJsonBytes) throw new Error("JSON exceeds 64 KiB.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Malformed JSON.");
  }
  validateJson(value);
  return envelope.parse(value).settings;
}
