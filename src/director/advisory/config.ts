import type { AdvisoryPolicy, AdvisoryPricing } from "./budget";
// Verified against the authenticated Lovable AI Gateway model catalog; never exercised with a
// live request. Changing the model requires re-verification and regenerated SDK types.
export const ADVISORY_MODEL = {
  id: "openai/gpt-6.1-sol",
  surface: "responses",
  verifiedAt: "2026-12-30",
} as const;
// The catalog lists prices in Lovable credits, not USD. No verified USD price exists, so a USD
// budget cannot be enforced yet: keep null until the owner verifies one.
export const ADVISORY_PRICING: AdvisoryPricing | null = null;
// Code-level switch for the real gateway adapter. Set to true only after the owner's review.
export const ADVISORY_PROVIDER_REVIEWED: boolean = false;
export interface Prerequisite {
  id: string;
  label: string;
  met: boolean;
  detail: string;
}
export function advisoryPrerequisites(state: {
  policy: AdvisoryPolicy;
  pricing: AdvisoryPricing | null;
  reviewed: boolean;
  credentialConfigured: boolean;
}): Prerequisite[] {
  return [
    {
      id: "model",
      label: "Model verified in the AI Gateway catalog",
      met: true,
      detail: `${ADVISORY_MODEL.id} on the ${ADVISORY_MODEL.surface} surface, listed ${ADVISORY_MODEL.verifiedAt}. Not exercised with a live request.`,
    },
    {
      id: "credential",
      label: "Server-side AI Gateway credential present",
      met: state.credentialConfigured,
      detail: "Checked on the server only; the value is never read into this page.",
    },
    {
      id: "review",
      label: "Owner review of the gateway adapter",
      met: state.reviewed,
      detail: "After review, ADVISORY_PROVIDER_REVIEWED is set in src/director/advisory/config.ts.",
    },
    {
      id: "price",
      label: "Verified USD price for the model",
      met: state.pricing !== null,
      detail:
        "The catalog bills in credits. Until a USD price per token is verified and recorded, the USD budget cannot be enforced and requests stay blocked.",
    },
    {
      id: "enabled",
      label: "Advisory switched on",
      met: state.policy.advisoryEnabled,
      detail: "Locked off in the database. Unlocking needs a separately reviewed database change.",
    },
    {
      id: "budget",
      label: "Monthly advisory budget above $0",
      met: state.policy.monthlyBudgetUsd > 0,
      detail: `Active budget: $${state.policy.monthlyBudgetUsd}. Proposed future cap: $${state.policy.proposedMonthlyCapUsd} per UTC month (not activated).`,
    },
  ];
}
