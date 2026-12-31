import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { catalog } from "@/games/catalog";
import { projectRegistry } from "../registry";
import { settingsSchema, policySchema, parseRuleImport } from "../schemas";
import {publishingAdapter} from "../publishing/registry";
import { checkDirectorReadiness } from "../orchestrator";
// Client is request-scoped and reads with the authenticated caller's RLS.
export async function loadDirector(client: SupabaseClient<Database>, page: number) {
  const start = (page - 1) * 25;
  const [settings, rules, audit, runs, summary] = await Promise.all([
    client.from("game_director_settings").select("*").eq("id", 1).single(),
    client
      .from("game_director_rule_versions")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 24),
    client
      .from("game_director_audit_log")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 24),
    client
      .from("game_director_runs")
      .select("*", { count: "exact" })
      .order("started_at", { ascending: false })
      .order("id")
      .range(start, start + 24),
    client.rpc("director_summary"),
  ]);
  if (settings.error || rules.error || audit.error || runs.error || summary.error)
    throw new Error("Director data is unavailable. Try again.");
  const s = settings.data;
  const config = settingsSchema.parse({
    schemaVersion: s.schema_version,
    directorStatus: s.director_status,
    aiGenerationEnabled: s.ai_generation_enabled,
    automaticSchedulingEnabled: s.automatic_scheduling_enabled,
    automaticPublishingEnabled: s.automatic_publishing_enabled,
    humanApprovalRequired: s.human_approval_required,
    aiBudgetLimitUsd: s.ai_budget_limit_usd,
    ...policySchema.parse(s.draft_policy),
  });
  const games = projectRegistry(catalog);
  const totals = summary.data as {
    draftGameIds: string[];
    draftCount: number;
    aiRequestCount: number;
    aiCostUsd: number;
  };
  return {
    games,
    manualPublishingGameIds:games.filter(g=>publishingAdapter(g.id)).map(g=>g.id),
    config,
    rules: rules.data,
    audit: audit.data,
    runs: runs.data,
    totals,
    counts: { rules: rules.count ?? 0, audit: audit.count ?? 0, runs: runs.count ?? 0 },
    readiness: checkDirectorReadiness(games, totals.draftGameIds),
  };
}
export async function saveDraft(actor: string, text: string) {
  const envelope = parseRuleImport(
    text,
    catalog.map((game) => game.id),
  );
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("director_save_draft", {
    _actor: actor,
    _game_id: envelope.gameId,
    _rules: envelope.rules as Json,
    _description: envelope.description,
  });
  if (error) throw new Error("Draft could not be saved. No partial change was committed.");
  return data;
}
export async function savePolicy(actor: string, text: string) {
  const { parseSettingsImport } = await import("../settings-import");
  const config = parseSettingsImport(text);
  const policy = policySchema.parse({
    difficultySystem: config.difficultySystem,
    worldPolicy: config.worldPolicy,
    weeklySchedule: config.weeklySchedule,
    repetitionPolicy: config.repetitionPolicy,
  });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("director_save_policy", {
    _actor: actor,
    _policy: policy as Json,
  });
  if (error) throw new Error("Draft policy could not be saved.");
  return { saved: true };
}
export async function recordReadiness(client: SupabaseClient<Database>, actor: string) {
  const loaded = await loadDirector(client, 1);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("director_record_readiness", {
    _actor: actor,
    _results: loaded.readiness as unknown as Json,
  });
  if (error) throw new Error("Readiness check could not be recorded.");
  return { id: data, ...loaded.readiness };
}
export async function exportDirector(
  client: SupabaseClient<Database>,
  actor: string,
  id: string | null,
) {
  let payload: unknown;
  if (id) {
    const result = await client
      .from("game_director_rule_versions")
      .select("game_id,description,rules")
      .eq("id", id)
      .single();
    if (result.error) throw new Error("Draft not found.");
    payload = {
      schemaVersion: 1,
      kind: "game-rule-draft",
      gameId: result.data.game_id,
      description: result.data.description,
      rules: result.data.rules,
    };
  } else {
    payload = {
      schemaVersion: 1,
      kind: "director-settings-draft",
      settings: (await loadDirector(client, 1)).config,
    };
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.rpc("director_record_export", {
    _actor: actor,
    ...(id ? { _entity_id: id } : {}),
  });
  if (result.error) throw new Error("Export could not be audited.");
  return JSON.stringify(payload, null, 2);
}
