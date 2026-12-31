import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { catalog } from "@/games/catalog";
import { projectRegistry } from "../registry";
import { evaluateReadiness } from "../readiness";
import { policySchema } from "../schemas";
import type { AdvisoryPolicy, ReservationResult } from "../advisory/budget";
import { buildAdvisoryContext, type ContextSources } from "../advisory/context";
import {
  ADVISORY_MODEL,
  ADVISORY_PRICING,
  ADVISORY_PROVIDER_REVIEWED,
  advisoryPrerequisites,
} from "../advisory/config";
import { CONSTITUTION_VERSION, DIRECTOR_CONSTITUTION } from "../advisory/constitution.server";
import { runAdvisory } from "../advisory/controller";
import { runCreditTrial, trialAvailable } from "../advisory/credit-trial";
import { loadCreditTrialStatus, creditLedger } from "./credit-trial.server";
import { z } from "zod";
import {
  advisoryLimits,
  advisoryResponseSchema,
  GLOBAL_SCOPE,
  type AskInput,
  type DecisionInput,
} from "../advisory/schemas";
type Client = SupabaseClient<Database>;
const unavailable = () => new Error("Director advisory data is unavailable. Try again.");
function assertScope(scope: string) {
  if (scope !== GLOBAL_SCOPE && !catalog.some((game) => game.id === scope))
    throw new Error("Unknown scope.");
}
async function loadPolicy(client: Client): Promise<AdvisoryPolicy> {
  const { data, error } = await client
    .from("game_director_advisory_policy")
    .select(
      "advisory_enabled,monthly_budget_usd,proposed_monthly_cap_usd,max_concurrent_requests,max_requests_per_minute",
    )
    .eq("id", 1)
    .single();
  if (error) throw unavailable();
  return {
    advisoryEnabled: data.advisory_enabled,
    monthlyBudgetUsd: Number(data.monthly_budget_usd),
    proposedMonthlyCapUsd: Number(data.proposed_monthly_cap_usd),
    maxConcurrentRequests: data.max_concurrent_requests,
    maxRequestsPerMinute: data.max_requests_per_minute,
  };
}
// Reads with the caller's RLS. Selects only the columns the context builder may use.
async function loadContext(client: Client, scope: string) {
  assertScope(scope);
  const games = projectRegistry(catalog);
  const scoped = (scope === GLOBAL_SCOPE ? games : games.filter((game) => game.id === scope))
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, advisoryLimits.maxGames);
  const [settings, decisions, ...drafts] = await Promise.all([
    client.from("game_director_settings").select("draft_policy").eq("id", 1).single(),
    client
      .from("game_director_current_decisions")
      .select("decision_key,version,scope,title,statement,status,provenance")
      .eq("status", "APPROVED")
      .in("scope", [GLOBAL_SCOPE, ...scoped.map((game) => game.id)])
      .order("decision_key")
      .limit(advisoryLimits.maxDecisions + 1),
    ...scoped.map((game) =>
      client
        .from("game_director_rule_versions")
        .select("game_id,version,description,rules")
        .eq("game_id", game.id)
        .order("version", { ascending: false })
        .limit(1),
    ),
  ]);
  if (settings.error || decisions.error || drafts.some((draft) => draft.error)) throw unavailable();
  const ruleDrafts = drafts.flatMap((draft) =>
    (draft.data ?? []).map((row) => ({
      gameId: row.game_id,
      version: row.version,
      description: row.description,
      rules: row.rules,
    })),
  );
  const sources: ContextSources = {
    games,
    ruleDrafts,
    draftPolicy: policySchema.parse(settings.data.draft_policy),
    readiness: scoped.map((game) =>
      evaluateReadiness(
        game,
        ruleDrafts.some((draft) => draft.gameId === game.id),
      ),
    ),
    decisions: decisions.data.flatMap((row) =>
      row.decision_key && row.version && row.scope && row.title && row.statement && row.provenance
        ? [
            {
              decisionKey: row.decision_key,
              version: row.version,
              scope: row.scope,
              title: row.title,
              statement: row.statement,
              status: row.status ?? "",
              provenance: row.provenance,
            },
          ]
        : [],
    ),
  };
  return buildAdvisoryContext(scope, sources);
}
export async function loadAdvisory(client: Client, scope: string) {
  const [policy, context, usage, current, history, creditTrial] = await Promise.all([
    loadPolicy(client),
    loadContext(client, scope),
    client.rpc("director_advisory_usage_summary"),
    client
      .from("game_director_current_decisions")
      .select("id,decision_key,version,scope,title,statement,status,provenance,created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .order("id")
      .range(0, 49),
    client
      .from("game_director_decisions")
      .select("id,decision_key,version,scope,title,status,created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(0, 49),
    loadCreditTrialStatus(client),
  ]);
  if (usage.error || current.error || history.error) throw unavailable();
  return {
    scope,
    constitutionVersion: CONSTITUTION_VERSION,
    creditTrial: { ...creditTrial, ready: trialAvailable(creditTrial, Boolean(process.env["LOVABLE_API_KEY"])) },
    model: ADVISORY_MODEL,
    policy,
    prerequisites: advisoryPrerequisites({
      policy,
      pricing: ADVISORY_PRICING,
      reviewed: ADVISORY_PROVIDER_REVIEWED,
      credentialConfigured: Boolean(process.env["LOVABLE_API_KEY"]),
    }),
    context,
    usage: usage.data as {
      period: string;
      requestCount: number;
      committedUsd: number;
      settledUsd: number;
      unsettledCount: number;
    },
    decisions: {
      current: current.data,
      history: history.data,
      currentCount: current.count ?? 0,
      historyCount: history.count ?? 0,
    },
  };
}
export async function askAdvisor(client: Client, actor: string, input: AskInput) {
  const [policy, context, creditTrial] = await Promise.all([
    loadPolicy(client),
    loadContext(client, input.scope),
    loadCreditTrialStatus(client),
  ]);
  if (creditTrial.enabled) {
    return runCreditTrial({
      status:creditTrial,credentialConfigured:Boolean(process.env["LOVABLE_API_KEY"]),
      constitution:DIRECTOR_CONSTITUTION,responseSchema:JSON.stringify(z.toJSONSchema(advisoryResponseSchema)),
      provider:async ()=>(await import("../advisory/gateway.server")).gatewayAdvisoryProvider,
      ledger:creditLedger(actor),
    },context,input.question,input.requestId);
  }
  return runAdvisory(
    {
      policy,
      reviewed: ADVISORY_PROVIDER_REVIEWED,
      pricing: ADVISORY_PRICING,
      model: ADVISORY_MODEL.id,
      constitution: DIRECTOR_CONSTITUTION,
      schemaChars: 4000,
      provider: async () => (await import("../advisory/gateway.server")).gatewayAdvisoryProvider,
      ledger: {
        async reserve({ requestId, model, scope, reserveUsd }) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin.rpc("director_advisory_reserve", {
            _actor: actor,
            _request_id: requestId,
            _model: model,
            _scope: scope,
            _reserve_usd: reserveUsd,
          });
          // No confirmed reservation means no network call.
          if (error) throw new Error("Budget reservation failed. No AI request was made.");
          return data as ReservationResult;
        },
        async settle({ requestId, status, actualUsd, usage }) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.rpc("director_advisory_settle", {
            _actor: actor,
            _request_id: requestId,
            _status: status,
            // Ignored by the database unless the status is COMPLETED.
            _actual_usd: actualUsd ?? 0,
            _input_tokens: usage?.inputTokens ?? 0,
            _output_tokens: usage?.outputTokens ?? 0,
          });
          // An unsettled reservation stays charged in full.
          if (error) throw new Error("Usage could not be settled; the reservation stays charged.");
        },
      },
    },
    context,
    input.question,
    input.requestId,
  );
}
export async function recordDecision(actor: string, input: DecisionInput) {
  assertScope(input.scope);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("director_record_decision", {
    _actor: actor,
    _scope: input.scope,
    _title: input.title,
    _statement: input.statement,
    _status: input.status,
    _provenance: input.provenance,
    ...(input.decisionKey ? { _decision_key: input.decisionKey } : {}),
  });
  if (error) throw new Error("Decision could not be recorded. No partial change was committed.");
  return { decisionKey: data.decision_key, version: data.version, status: data.status };
}
