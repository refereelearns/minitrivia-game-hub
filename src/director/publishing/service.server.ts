import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {catalog} from "@/games/catalog";
import {questionsFor} from "@/games/math-decide/daily";
import {addDays,dayNumber,nextMonday,requireMonday} from "../production/calendar";
import {checkMathV1Rules,mathV1Fingerprint} from "../production/math-v1";
import {challenges as legacySynonyms} from "@/games/synonyms/questions";
import {synonymFingerprint,synonymReviewComplete,SynonymsSourceShortage} from "./synonyms-adapter";
import {publishingAdapter} from "./registry";
import {digestSnapshot,parseSnapshot,draftStatusSchema,qualityVersion,type ContentSnapshot,type QualityReport} from "./contracts";
import {runContentQuality} from "./quality";
import {z} from "zod";
type Client=SupabaseClient<Database>;
type PlanRow=Database["public"]["Tables"]["game_director_content_plans"]["Row"];
const historySchema=z.array(z.string().min(1).max(450)).max(100000);
const scheduleSchema=z.object({id:z.string().uuid(),status:z.literal("SCHEDULED"),week:z.string()}).strict();
function requireAdapter(gameId:string){
 if(!catalog.some(g=>g.id===gameId))throw new Error("Unknown game");
 const adapter=publishingAdapter(gameId);
 if(!adapter)throw new Error("This game's publishing adapter is not yet connected.");
 return adapter;
}
function futureWeek(requested?:string){
 const next=nextMonday(new Date()),week=requested??next;
 requireMonday(week);
 if(dayNumber(week)<dayNumber(next)||dayNumber(week)>dayNumber(next)+56)throw new Error("Choose a Monday within the next eight weeks.");
 return week;
}
async function loadInputs(client:Client,gameId:string,week:string){
 const [rule,stored]=await Promise.all([
  client.from("game_director_rule_versions").select("version,rules").eq("game_id",gameId).order("version",{ascending:false}).limit(1).maybeSingle(),
  client.rpc("director_content_history",{_game_id:gameId})
 ]);
 if(rule.error||stored.error)throw new Error("Rule or publication history unavailable.");
 if(!rule.data)throw new Error("Import a supported rule draft first.");
 const history=new Set(historySchema.parse(stored.data));
 // Reconstructed legacy schedule and examples supplement the durable universal publication ledger.
 // A new game must supply its own history codec before being enabled.
 if(gameId==="math-decide"){
  const rules=checkMathV1Rules(rule.data.rules),first="2026-11-27",span=dayNumber(week)-dayNumber(first);
  if(span<0||span>3660)throw new Error("Legacy history window exceeds safe bounds.");
  for(let i=0;i<span;i++)for(const q of questionsFor(addDays(first,i)))history.add(mathV1Fingerprint(q.labels));
  for(const example of Object.values(rules.families)){const sides=example.split(" vs ");if(sides.length===2)history.add(mathV1Fingerprint(sides));}
 }
 if(gameId==="synonyms")for(const q of legacySynonyms)history.add(synonymFingerprint(q.word));
 return {ruleVersion:rule.data.version,rules:rule.data.rules,history};
}
function blockedReport(message:string):QualityReport{
 return {version:qualityVersion,passed:false,checks:[{name:"Approval eligibility",passed:false,detail:message}],issues:[message],warnings:[]};
}
export async function listPublishing(client:Client,gameId:string){
 if(!catalog.some(g=>g.id===gameId))throw new Error("Unknown game");
 const result=await client.from("game_director_content_plans").select("id,game_id,week_start,rule_version,status,created_at,approved_at,quality_version").eq("game_id",gameId).order("created_at",{ascending:false}).limit(50);
 if(result.error)throw new Error("Publishing history unavailable.");
 return {games:catalog.map(g=>({id:g.id,name:g.name,connected:!!publishingAdapter(g.id)})),plans:result.data.map(p=>({...p,status:draftStatusSchema.parse(p.status)})),nextWeek:nextMonday(new Date())};
}
async function verifiedSnapshot(row:PlanRow):Promise<ContentSnapshot>{
 const snapshot=parseSnapshot(row.snapshot_json);
 if(await digestSnapshot(row.snapshot_json)!==row.digest||snapshot.gameId!==row.game_id||snapshot.week!==row.week_start||snapshot.ruleVersion!==row.rule_version||snapshot.adapterVersion!==row.adapter_version)throw new Error("Stored content integrity check failed.");
 return snapshot;
}
async function loadPlan(client:Client,id:string){
 const result=await client.from("game_director_content_plans").select("*").eq("id",id).single();
 if(result.error)throw new Error("Draft not found.");
 return result.data;
}
async function checkDraft(client:Client,row:PlanRow,snapshot:ContentSnapshot):Promise<QualityReport>{
 if(row.status!=="DRAFT")return blockedReport("The plan has already been scheduled.");
 try{futureWeek(snapshot.week);}catch{return blockedReport("The plan is no longer within the permitted future scheduling window.");}
 const adapter=requireAdapter(snapshot.gameId);
 const [input,conflict]=await Promise.all([loadInputs(client,snapshot.gameId,snapshot.week),
  client.from("game_director_content_plans").select("id").eq("game_id",snapshot.gameId).eq("week_start",snapshot.week).eq("status","SCHEDULED").limit(1).maybeSingle()]);
 if(conflict.error)throw new Error("Unable to check schedule conflict.");
 if(conflict.data)return blockedReport("Another plan is already scheduled for this game and week.");
 if(input.ruleVersion!==snapshot.ruleVersion)return blockedReport("Rules have changed since this draft was saved. Generate a new draft.");
 return runContentQuality(snapshot,adapter,input.rules,input.history);
}
export async function getPublishingDraft(client:Client,id:string){
 const row=await loadPlan(client,id),snapshot=await verifiedSnapshot(row),status=draftStatusSchema.parse(row.status);
 return {id:row.id,status,snapshotText:row.snapshot_json,digest:row.digest,approvedAt:row.approved_at,quality:status==="DRAFT"?await checkDraft(client,row,snapshot):null};
}
export async function generatePublishingDraft(client:Client,actor:string,gameId:string,requestedWeek?:string,excludedWords:readonly string[]=[]){
 const adapter=requireAdapter(gameId),week=futureWeek(requestedWeek);
 const [input,conflict]=await Promise.all([loadInputs(client,gameId,week),client.from("game_director_content_plans").select("id").eq("game_id",gameId).eq("week_start",week).eq("status","SCHEDULED").limit(1).maybeSingle()]);
 if(conflict.error)throw new Error("Unable to check schedule conflict.");
 if(conflict.data)return {kind:"BLOCKED" as const,quality:blockedReport("A plan is already scheduled for that week.")};
 let snapshot:ContentSnapshot;
 try{snapshot=adapter.generate(week,input.ruleVersion,input.rules,[...input.history,...(gameId==='synonyms'?excludedWords.map(synonymFingerprint):[])],crypto.randomUUID());}
 catch(e){return {kind:"BLOCKED" as const,quality:blockedReport(e instanceof SynonymsSourceShortage?e.message:"Could not generate a complete draft without relaxing the required constraints.")};}
 const snapshotText=JSON.stringify(snapshot);
 snapshot=parseSnapshot(snapshotText);
 const quality=runContentQuality(snapshot,adapter,input.rules,input.history);
 if(!quality.passed)return {kind:"BLOCKED" as const,quality};
 const digest=await digestSnapshot(snapshotText);
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const saved=await supabaseAdmin.rpc("director_content_save",{_actor:actor,_snapshot:snapshotText,_digest:digest});
 if(saved.error||!saved.data)throw new Error("Draft could not be saved.");
 return {kind:"DRAFT" as const,draft:{id:saved.data,status:"DRAFT" as const,snapshotText,digest,approvedAt:null,quality}};
}
export async function approvePublishingDraft(client:Client,actor:string,input:{id:string;digest:string;confirmed:true;reviewedItemIds?:string[]|undefined}){
 const row=await loadPlan(client,input.id),snapshot=await verifiedSnapshot(row);
 if(row.digest!==input.digest)throw new Error("Review the current immutable draft before approval.");
 if(row.status==="SCHEDULED")return {kind:"SCHEDULED" as const,id:row.id,week:row.week_start,approvedAt:row.approved_at};
 if(!synonymReviewComplete(snapshot,input.reviewedItemIds))return {kind:"BLOCKED" as const,quality:blockedReport("Review and confirm all 21 daily words and three reserves, including every answer and its context, before scheduling.")};
 const quality=await checkDraft(client,row,snapshot);
 if(!quality.passed)return {kind:"BLOCKED" as const,quality};
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const scheduled=await supabaseAdmin.rpc("director_content_schedule",{_actor:actor,_plan_id:row.id,_digest:row.digest,_quality_version:quality.version,_confirmed:input.confirmed});
 if(scheduled.error)throw new Error("Approval rejected. A rule, date or fingerprint conflict may have changed; nothing was partially published.");
 const result=scheduleSchema.parse(scheduled.data);
 // Return the committed approval timestamp, not a local clock estimate.
 const committed=await loadPlan(client,result.id);
 return {kind:"SCHEDULED" as const,id:result.id,week:result.week,approvedAt:committed.approved_at};
}
