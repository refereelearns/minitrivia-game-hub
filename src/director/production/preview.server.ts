import { catalog } from "../../games/catalog";
import { adaptersFor } from "./adapters.server";
import { buildWeeklyPlan, provisionalPolicy, reconstructHistory } from "./planner";
import { nextMonday, requireMonday } from "./calendar";
export function previewWeeklyProduction(week=nextMonday(new Date())){
  requireMonday(week);
  const adapters=adaptersFor(catalog.map(g=>g.id));
  const history=reconstructHistory(week,adapters,Math.max(provisionalPolicy.exactRepeatDays,provisionalPolicy.patternWindowDays));
  const plan=buildWeeklyPlan(week,adapters,history,provisionalPolicy,"RECONSTRUCTED_SCHEDULE");
  // Return only an authenticated administrative preview. No persistence or execution.
  return { ...plan, historyEntries:history.length, productionEnabled:false as const,
    aiRequests:0, blockers:["Rules and factual content not approved","Persistent plan/approval ledger not connected",
      "Publication and scheduling remain disabled","Reconstructed schedule is not confirmed publication history"] };
}
