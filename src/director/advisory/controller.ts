import {
  actualCostUsd,
  estimateInputTokens,
  maxRequestCostUsd,
  type AdvisoryPolicy,
  type AdvisoryPricing,
  type ReservationResult,
} from "./budget";
import { contextRefs, type AdvisoryContext } from "./context";
import { buildAdvisoryPrompt } from "./prompt";
import { AdvisoryProviderError, type AdvisoryProvider, type AdvisoryUsage } from "./provider";
import { advisoryLimits, parseAdvisoryResponse, type AdvisoryResponse } from "./schemas";
export interface AdvisoryLedger {
  reserve(input: {
    requestId: string;
    model: string;
    scope: string;
    reserveUsd: number;
  }): Promise<ReservationResult>;
  settle(input: {
    requestId: string;
    status: "COMPLETED" | "FAILED" | "UNKNOWN";
    actualUsd: number | null;
    usage: AdvisoryUsage | null;
  }): Promise<void>;
}
export interface AdvisoryDeps {
  policy: AdvisoryPolicy;
  reviewed: boolean;
  pricing: AdvisoryPricing | null;
  model: string;
  constitution: string;
  schemaChars: number;
  // Resolved only after every gate and the reservation have passed.
  provider: () => Promise<AdvisoryProvider>;
  ledger: AdvisoryLedger;
}
export type AdvisoryOutcome =
  | {
      status: "DISABLED" | "BLOCKED" | "DENIED" | "PROVIDER_ERROR" | "INVALID_RESPONSE";
      reason: string;
    }
  | {
      status: "OK";
      response: AdvisoryResponse;
      usage: AdvisoryUsage | null;
      costUsd: number | null;
      costCredits?: number;
    };
// One attempt, never retried. Order matters: gates, then atomic reservation, then the network.
export async function runAdvisory(
  deps: AdvisoryDeps,
  context: AdvisoryContext,
  question: string,
  requestId: string,
): Promise<AdvisoryOutcome> {
  if (!deps.reviewed || !deps.policy.advisoryEnabled || !(deps.policy.monthlyBudgetUsd > 0))
    return { status: "DISABLED", reason: "ADVISORY_DISABLED" };
  const prompt = buildAdvisoryPrompt(deps.constitution, context, question);
  const reserveUsd = maxRequestCostUsd(
    deps.pricing,
    estimateInputTokens(prompt, deps.schemaChars),
    advisoryLimits.maxOutputTokens,
  );
  if (reserveUsd === null) return { status: "BLOCKED", reason: "PRICE_UNKNOWN" };
  const reservation = await deps.ledger.reserve({
    requestId,
    model: deps.model,
    scope: context.scope,
    reserveUsd,
  });
  if (!reservation.granted) return { status: "DENIED", reason: reservation.reason };
  let result;
  try {
    const provider = await deps.provider();
    result = await provider.complete({
      requestId,
      model: deps.model,
      instructions: prompt.instructions,
      input: prompt.input,
      maxOutputTokens: advisoryLimits.maxOutputTokens,
    });
  } catch (error) {
    const notBilled = error instanceof AdvisoryProviderError && error.billing === "NOT_BILLED";
    await deps.ledger.settle({
      requestId,
      status: notBilled ? "FAILED" : "UNKNOWN",
      actualUsd: null,
      usage: null,
    });
    return { status: "PROVIDER_ERROR", reason: notBilled ? "REQUEST_REJECTED" : "OUTCOME_UNKNOWN" };
  }
  // Unknown usage keeps the full reservation charged.
  const costUsd = actualCostUsd(deps.pricing, result.usage);
  await deps.ledger.settle({
    requestId,
    status: costUsd === null ? "UNKNOWN" : "COMPLETED",
    actualUsd: costUsd,
    usage: result.usage,
  });
  const parsed = parseAdvisoryResponse(result.text, contextRefs(context));
  if (!parsed.ok) return { status: "INVALID_RESPONSE", reason: parsed.error };
  return { status: "OK", response: parsed.value, usage: result.usage, costUsd };
}
