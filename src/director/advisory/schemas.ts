import { z } from "zod";
import { validateJson } from "../schemas";
export const GLOBAL_SCOPE = "global";
export const advisoryLimits = {
  questionChars: 2000,
  itemChars: 4000,
  contextChars: 24000,
  maxItems: 60,
  maxGames: 12,
  maxDecisions: 20,
  maxOutputTokens: 2000,
  responseChars: 32000,
} as const;
export const scopeSchema = z.string().min(1).max(100);
export const askSchema = z
  .object({
    requestId: z.string().uuid(),
    scope: scopeSchema,
    question: z.string().trim().min(1).max(advisoryLimits.questionChars),
    confirmed: z.literal(true),
  })
  .strict();
export type AskInput = z.infer<typeof askSchema>;

export const contextLabels = [
  "VERIFIED_IMPLEMENTATION_FACT",
  "DRAFT",
  "APPROVED_DECISION",
  "MISSING_INFORMATION",
] as const;
export type ContextLabel = (typeof contextLabels)[number];
const classificationSchema = z.enum([...contextLabels, "ASSUMPTION"]);
const prioritySchema = z.enum([
  "CORRECTNESS",
  "APPROVED_RULES",
  "FAIRNESS",
  "DIVERSITY",
  "CHALLENGE",
  "RELIABILITY",
  "EFFICIENCY",
]);
const short = z.string().min(1).max(600);
const refs = z.array(z.string().min(1).max(160)).max(12);
export const advisoryResponseSchema = z
  .object({
    summary: z.string().min(1).max(1200),
    findings: z
      .array(
        z
          .object({ statement: short, classification: classificationSchema, evidenceRefs: refs })
          .strict(),
      )
      .max(12),
    recommendations: z
      .array(
        z
          .object({
            title: z.string().min(1).max(200),
            rationale: short,
            priority: prioritySchema,
            evidenceRefs: refs,
          })
          .strict(),
      )
      .max(8),
    assumptions: z.array(short).max(8),
    risks: z.array(short).max(8),
    openQuestions: z.array(short).max(8),
    nextAction: short,
  })
  .strict();
export type AdvisoryResponse = z.infer<typeof advisoryResponseSchema>;
export type ParsedAdvisory = { ok: true; value: AdvisoryResponse } | { ok: false; error: string };
// Provider output is untrusted: bounded, strictly shaped, and every reference must exist in the
// context that was actually sent. Anything else is rejected, never shown.
export function parseAdvisoryResponse(
  text: string,
  contextRefs: ReadonlyMap<string, ContextLabel>,
): ParsedAdvisory {
  if (text.length > advisoryLimits.responseChars)
    return { ok: false, error: "Response exceeds the size limit." };
  let value: unknown;
  try {
    value = JSON.parse(text);
    validateJson(value);
  } catch {
    return { ok: false, error: "Response is not bounded plain JSON." };
  }
  const parsed = advisoryResponseSchema.safeParse(value);
  if (!parsed.success)
    return { ok: false, error: "Response does not match the required structure." };
  const cited = [...parsed.data.findings, ...parsed.data.recommendations].flatMap(
    (entry) => entry.evidenceRefs,
  );
  if (cited.some((ref) => !contextRefs.has(ref)))
    return { ok: false, error: "Response cites evidence that was not provided." };
  for (const finding of parsed.data.findings) {
    if (finding.classification === "ASSUMPTION") continue;
    if (!finding.evidenceRefs.some((ref) => contextRefs.get(ref) === finding.classification))
      return { ok: false, error: "A finding's classification is not supported by its evidence." };
  }
  return { ok: true, value: parsed.data };
}

export const decisionStatuses = ["PROPOSED", "APPROVED", "REJECTED", "RETIRED"] as const;
export const decisionInputSchema = z
  .object({
    decisionKey: z.string().uuid().nullable(),
    scope: scopeSchema,
    title: z.string().trim().min(1).max(200),
    statement: z.string().trim().min(1).max(4000),
    status: z.enum(decisionStatuses),
    provenance: z.string().trim().min(1).max(1000),
    confirmed: z.literal(true),
  })
  .strict();
export type DecisionInput = z.infer<typeof decisionInputSchema>;
