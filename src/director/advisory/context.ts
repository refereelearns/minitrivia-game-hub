import type { DirectorGame, ReadinessResult } from "../types";
import { advisoryLimits, GLOBAL_SCOPE, type ContextLabel } from "./schemas";
export interface ContextItem {
  ref: string;
  label: ContextLabel;
  provenance: string;
  content: string;
}
export interface AdvisoryContext {
  scope: string;
  items: ContextItem[];
  notices: string[];
  totalChars: number;
}
export interface ContextSources {
  games: readonly DirectorGame[];
  // At most the selected (latest) draft version per game.
  ruleDrafts: readonly { gameId: string; version: number; description: string; rules: unknown }[];
  draftPolicy: Readonly<Record<string, unknown>>;
  readiness: readonly ReadinessResult[];
  decisions: readonly {
    decisionKey: string;
    version: number;
    scope: string;
    title: string;
    statement: string;
    status: string;
    provenance: string;
  }[];
}
const policyKeys = ["difficultySystem", "worldPolicy", "weeklySchedule", "repetitionPolicy"];
// Deterministic and explicit: only the named fields below ever reach the advisor. Identities,
// audit payloads, timestamps, credentials and player data are never read here.
export function buildAdvisoryContext(scope: string, sources: ContextSources): AdvisoryContext {
  const notices: string[] = [];
  const sorted = [...sources.games].sort((a, b) => a.id.localeCompare(b.id));
  let games = scope === GLOBAL_SCOPE ? sorted : sorted.filter((game) => game.id === scope);
  if (games.length === 0) throw new Error("Unknown scope.");
  if (games.length > advisoryLimits.maxGames) {
    notices.push(
      `${games.length - advisoryLimits.maxGames} games omitted (limit ${advisoryLimits.maxGames}).`,
    );
    games = games.slice(0, advisoryLimits.maxGames);
  }
  const candidates: ContextItem[] = [];
  for (const game of games) {
    candidates.push({
      ref: `catalog:${game.id}`,
      label: "VERIFIED_IMPLEMENTATION_FACT",
      provenance: "Game catalog (src/games/catalog.ts), projected by the Director registry",
      content: JSON.stringify({
        id: game.id,
        name: game.name,
        description: game.description,
        category: game.category,
        currentWorld: game.world,
        worldNote: "Catalog placement only; not a difficulty or design decision.",
        playable: game.playable,
        directorIntegrationEnabled: game.integrationEnabled,
        capabilities: game.capabilities,
      }),
    });
    if(game.id==="math-decide") candidates.push({
      ref:"preview:math-decide-v1",
      label:"VERIFIED_IMPLEMENTATION_FACT",
      provenance:"Math Decide v1 generator and universal publishing workflow",
      content:"Administrator may generate and save an immutable Math Decide draft in Production → Generate Math Decide week. The Quality Engine checks exact template comparisons, displayed values, quotas and scheduled fingerprints. Only an explicit administrator Approve & Schedule action after revalidation releases future daily content. Current and past days are immutable. Other games need content/delivery adapters. No automated weekly job or semantic historical uniqueness proof exists.",
    });
    if(game.id==="synonyms") candidates.push({ref:"preview:synonyms-v2",label:"VERIFIED_IMPLEMENTATION_FACT",provenance:"Synonyms v2 source-backed publishing adapter and delivery contract",content:"Production → Generate Synonyms week selects 21 words plus 3 reserves from a finite bank of dictionary-backed candidates with recorded corpus frequencies and WordNet word classes. The owner must independently review each word and answer before scheduling. No AI call, automatic replenishment or automatic approval is performed. V2 is delivered on scheduled dates; missing dates use legacy V1."});
    const readiness = sources.readiness.find((result) => result.gameId === game.id);
    if (readiness)
      candidates.push({
        ref: `readiness:${game.id}`,
        label: "VERIFIED_IMPLEMENTATION_FACT",
        provenance: "Deterministic Director readiness evaluation",
        content: JSON.stringify({ status: readiness.status, missing: readiness.missing }),
      });
    const draft = sources.ruleDrafts.find((item) => item.gameId === game.id);
    candidates.push(
      draft
        ? {
            ref: `rule-draft:${game.id}:v${draft.version}`,
            label: "DRAFT",
            provenance: `Stored rule draft version ${draft.version}; unapproved and non-executable`,
            content: JSON.stringify({ description: draft.description, rules: draft.rules }),
          }
        : {
            ref: `rule-draft:${game.id}`,
            label: "MISSING_INFORMATION",
            provenance: "Director rule versions",
            content: "No rule draft is stored for this game.",
          },
    );
  }
  for (const key of policyKeys) {
    const value = sources.draftPolicy[key] ?? null;
    candidates.push(
      value === null
        ? {
            ref: `policy:${key}`,
            label: "MISSING_INFORMATION",
            provenance: "Director draft policy",
            content: "Not configured. This matter is unresolved.",
          }
        : {
            ref: `policy:${key}`,
            label: "DRAFT",
            provenance: "Director draft policy; unapproved and non-executable",
            content: JSON.stringify(value),
          },
    );
  }
  const gameIds = new Set(games.map((game) => game.id));
  const approved = sources.decisions
    .filter(
      (decision) =>
        decision.status === "APPROVED" &&
        (decision.scope === GLOBAL_SCOPE || gameIds.has(decision.scope)),
    )
    .sort((a, b) => a.decisionKey.localeCompare(b.decisionKey));
  if (approved.length > advisoryLimits.maxDecisions)
    notices.push(
      `${approved.length - advisoryLimits.maxDecisions} approved decisions omitted (limit ${advisoryLimits.maxDecisions}).`,
    );
  for (const decision of approved.slice(0, advisoryLimits.maxDecisions))
    candidates.push({
      ref: `decision:${decision.decisionKey}:v${decision.version}`,
      label: "APPROVED_DECISION",
      provenance: `Manually recorded decision, scope ${decision.scope}. Stated provenance: ${decision.provenance}`,
      content: JSON.stringify({ title: decision.title, statement: decision.statement }),
    });
  if (approved.length === 0)
    candidates.push({
      ref: "decisions:none",
      label: "MISSING_INFORMATION",
      provenance: "Director decision memory",
      content: "No approved decisions are recorded for this scope.",
    });
  candidates.push(
    {
      ref: "missing:player-analytics",
      label: "MISSING_INFORMATION",
      provenance: "Director integration status",
      content: "Player analytics are not connected. No player metrics exist.",
    },
    {
      ref: "missing:external-sources",
      label: "MISSING_INFORMATION",
      provenance: "Director integration status",
      content: "The advisor has no access to the repository, the live web or other sources.",
    },
  );
  const items: ContextItem[] = [];
  let totalChars = 0;
  let omitted = 0;
  for (const candidate of candidates) {
    let item = candidate;
    if (item.content.length > advisoryLimits.itemChars) {
      notices.push(`${item.ref} truncated to ${advisoryLimits.itemChars} characters.`);
      item = { ...item, content: item.content.slice(0, advisoryLimits.itemChars) };
    }
    const provenance = item.provenance.slice(0, 400);
    item = { ...item, provenance };
    const size = item.content.length + provenance.length + item.ref.length;
    if (
      items.length >= advisoryLimits.maxItems ||
      totalChars + size > advisoryLimits.contextChars
    ) {
      omitted += 1;
      continue;
    }
    totalChars += size;
    items.push(item);
  }
  if (omitted > 0) notices.push(`${omitted} context items omitted (context size limit).`);
  return { scope, items, notices, totalChars };
}
export function contextRefs(context: AdvisoryContext): Map<string, ContextLabel> {
  return new Map(context.items.map((item) => [item.ref, item.label]));
}
