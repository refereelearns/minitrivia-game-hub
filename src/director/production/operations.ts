import { addDays, dayNumber, requireMonday } from "./calendar";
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
  if(plan.status!=="DRAFT" || plan.issues.length || plan.days.length!==7 || !actor ||
    plan.days.some((d,i)=>d.day!==addDays(plan.week,i)||d.games.some(g=>g.missing!==0)) ||
    plan.reserves.some(g=>g.missing!==0))throw new Error("Incomplete plan");
  const required=new Set(plan.reviewRequired);const actual=new Set(reviewedIds);
  if(required.size!==actual.size || [...required].some(id=>!actual.has(id)))throw new Error("Evidence review incomplete");
  return {week:plan.week,digest:await planDigest(plan),approvedAt:now.toISOString(),reviewerId:actor};
}
/** Not a publishing API. A future trusted publisher must also check persisted approval and active configuration. */
export async function eligibleApprovedDay(plan:WeeklyPlan,approval:ApprovedPlan,day:string){
  if(plan.status!=="DRAFT"||plan.issues.length||approval.week!==plan.week||
    !approval.reviewerId||!Number.isFinite(Date.parse(approval.approvedAt))||
    Date.parse(approval.approvedAt)>=dayNumber(day)*86_400_000||
    approval.digest!==await planDigest(plan))return null;
  return plan.days.find(d=>d.day===day)??null;
}
