import { addDays, dayNumber, requireMonday, berlinClock } from "./calendar";
import type { WeeklyPlan } from "./types";
export interface ApprovedPlan {
  week: string; digest: string; approvedAt: string; reviewerId: string;
}
/** Call only with a fresh server-verified administrator and canonical persisted plan. */
export async function planDigest(plan:WeeklyPlan):Promise<string>{
  const bytes=new TextEncoder().encode(JSON.stringify(plan));
  const result=await crypto.subtle.digest("SHA-256",bytes);
  return [...new Uint8Array(result)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
/** Pure approval validation; persistence, authorization and atomic audit are external prerequisites. */
export async function prepareApproval(plan:WeeklyPlan, reviewedIds:readonly string[], actor:string, now:Date):Promise<ApprovedPlan>{
  requireMonday(plan.week);
  if(plan.historyBasis!=="SUPPLIED_HISTORY" || plan.status!=="DRAFT" || plan.issues.length || plan.days.length!==7 || !actor ||
    plan.days.some((d,i)=>d.day!==addDays(plan.week,i)||d.games.some(g=>g.missing!==0)) ||
    plan.reserves.some(g=>g.missing!==0))throw new Error("Incomplete plan");
  const required=new Set(plan.reviewRequired);const actual=new Set(reviewedIds);
  if(required.size!==actual.size || [...required].some(id=>!actual.has(id)))throw new Error("Evidence review incomplete");
  return {week:plan.week,digest:await planDigest(plan),approvedAt:now.toISOString(),reviewerId:actor};
}
/** Not a publishing API. A future trusted publisher must also check persisted approval and active configuration. */
export async function eligibleApprovedDay(plan:WeeklyPlan,approval:ApprovedPlan,day:string){
  // Earliest public game date boundary is Berlin midnight, before UTC midnight.
  const utc=dayNumber(day)*86_400_000;
  const firstBoundary=[utc-2*3_600_000,utc-3_600_000].find(t=>{const c=berlinClock(new Date(t));return c.day===day&&c.hour===0;});
  if(firstBoundary===undefined||plan.historyBasis!=="SUPPLIED_HISTORY"||plan.status!=="DRAFT"||plan.issues.length||approval.week!==plan.week||
    !approval.reviewerId||!Number.isFinite(Date.parse(approval.approvedAt))||
    Date.parse(approval.approvedAt)>=firstBoundary||
    approval.digest!==await planDigest(plan))return null;
  return plan.days.find(d=>d.day===day)??null;
}
