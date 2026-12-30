import type { AdvisoryPrompt } from "./prompt";
import type { AdvisoryUsage } from "./provider";
export interface AdvisoryPricing {
  currency: "USD";
  usdPerInputToken: number;
  usdPerOutputToken: number;
  verifiedAt: string;
  source: string;
}
export interface AdvisoryPolicy {
  advisoryEnabled: boolean;
  monthlyBudgetUsd: number;
  proposedMonthlyCapUsd: number;
  maxConcurrentRequests: number;
  maxRequestsPerMinute: number;
}
export const utcPeriod = (now: Date) => now.toISOString().slice(0, 7);
const validPrice = (value: number) => Number.isFinite(value) && value > 0;
// Conservative estimate: a token is at least one UTF-8 byte; schemaChars and a fixed overhead
// cover the response format and message framing. It is an estimate, not a provider guarantee.
export function estimateInputTokens(prompt: AdvisoryPrompt, schemaChars: number): number {
  const bytes = new TextEncoder().encode(prompt.instructions + prompt.input).length;
  return bytes + schemaChars + 512;
}
// null means "unknown": callers must fail closed.
export function maxRequestCostUsd(
  pricing: AdvisoryPricing | null,
  inputTokens: number,
  maxOutputTokens: number,
): number | null {
  if (!pricing || !validPrice(pricing.usdPerInputToken) || !validPrice(pricing.usdPerOutputToken))
    return null;
  if (!Number.isSafeInteger(inputTokens) || !Number.isSafeInteger(maxOutputTokens)) return null;
  if (inputTokens <= 0 || maxOutputTokens <= 0) return null;
  return inputTokens * pricing.usdPerInputToken + maxOutputTokens * pricing.usdPerOutputToken;
}
export function actualCostUsd(
  pricing: AdvisoryPricing | null,
  usage: AdvisoryUsage | null,
): number | null {
  if (!pricing || !usage) return null;
  if (!Number.isSafeInteger(usage.inputTokens) || !Number.isSafeInteger(usage.outputTokens))
    return null;
  if (usage.inputTokens < 0 || usage.outputTokens < 0) return null;
  return maxRequestCostUsd(
    pricing,
    Math.max(1, usage.inputTokens),
    Math.max(1, usage.outputTokens),
  );
}
export type ReservationDenial =
  | "ADVISORY_DISABLED"
  | "PRICE_UNKNOWN"
  | "DUPLICATE_REQUEST"
  | "CONCURRENCY_LIMIT"
  | "RATE_LIMIT"
  | "BUDGET_EXCEEDED";
export type ReservationResult =
  { granted: true; period: string } | { granted: false; reason: ReservationDenial };
export interface LedgerRow {
  requestId: string;
  period: string;
  status: "RESERVED" | "COMPLETED" | "FAILED" | "UNKNOWN";
  reservedUsd: number;
  actualUsd: number | null;
  createdAt: number;
}
// Reference model of the database function director_advisory_reserve, which is the authority
// and runs these same checks atomically under a transaction lock. Used to test the rules.
export function evaluateReservation(
  policy: AdvisoryPolicy,
  rows: readonly LedgerRow[],
  request: { requestId: string; reserveUsd: number | null },
  now: Date,
): ReservationResult {
  const deny = (reason: ReservationDenial): ReservationResult => ({ granted: false, reason });
  if (!policy.advisoryEnabled || !(policy.monthlyBudgetUsd > 0)) return deny("ADVISORY_DISABLED");
  if (request.reserveUsd === null || !(request.reserveUsd > 0)) return deny("PRICE_UNKNOWN");
  if (rows.some((row) => row.requestId === request.requestId)) return deny("DUPLICATE_REQUEST");
  const time = now.getTime();
  const open = rows.filter((row) => row.status === "RESERVED" && row.createdAt > time - 600000);
  if (open.length >= policy.maxConcurrentRequests) return deny("CONCURRENCY_LIMIT");
  if (rows.filter((row) => row.createdAt > time - 60000).length >= policy.maxRequestsPerMinute)
    return deny("RATE_LIMIT");
  const period = utcPeriod(now);
  // Unsettled and unknown outcomes stay charged at the full reservation.
  const committed = rows
    .filter((row) => row.period === period)
    .reduce(
      (sum, row) =>
        sum +
        (row.status === "COMPLETED"
          ? (row.actualUsd ?? row.reservedUsd)
          : row.status === "FAILED"
            ? 0
            : row.reservedUsd),
      0,
    );
  if (committed + request.reserveUsd > policy.monthlyBudgetUsd) return deny("BUDGET_EXCEEDED");
  return { granted: true, period };
}
