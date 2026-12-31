import { z } from "zod";
import { mathDeliveryVersion, mathQuestionSchema } from "@/lib/content-contract";
import { planMathV1,validateMathV1Plan,checkMathV1Rules,type MathDraftItem,type MathDraftPlan } from "../production/math-v1";
import { independentMathIssues } from "./math-quality";
import type { ContentItem,ContentSnapshot } from "./contracts";
import type { PublishingAdapter } from "./quality";
const metadataSchema=z.object({family:z.string().min(1),templateId:z.string().min(1),difficulty:z.number().int().min(1).max(5),winner:z.union([z.literal(0),z.literal(1)])}).strict();
function toItem(q:MathDraftItem):ContentItem{
 return {id:q.id,fingerprint:q.fingerprint,payload:{prompt:q.prompt,labels:q.labels,values:q.values,solution:q.solution},metadata:{family:q.family,templateId:q.templateId,difficulty:q.difficulty,winner:q.winner}};
}
export function fromMathItem(item:ContentItem):MathDraftItem{
 const p=mathQuestionSchema.parse(item.payload),m=metadataSchema.parse(item.metadata);
 // Explicit insertion order matches canonical template generation (stored snapshots are immutable text).
 return {id:item.id,family:m.family,templateId:m.templateId,difficulty:m.difficulty,prompt:p.prompt,labels:p.labels,values:p.values,winner:m.winner,solution:p.solution,fingerprint:item.fingerprint};
}
export const mathPublishingAdapter:PublishingAdapter={
 gameId:"math-decide",version:mathDeliveryVersion,dailyCount:10,reserveCount:10,
 generate(week,ruleVersion,rules,history,variant){
  const draft=planMathV1(week,rules,history,variant);
  if(draft.status!=="DRAFT")throw new Error(draft.issues.join(" "));
  return {schemaVersion:1,gameId:"math-decide",week,ruleVersion,adapterVersion:mathDeliveryVersion,
   days:draft.days.map(d=>({day:d.day,items:d.items.map(toItem)})),reserves:draft.reserves.map(toItem)};
 },
 validate(snapshot:ContentSnapshot,rules,history){
  checkMathV1Rules(rules);
  const draft:MathDraftPlan={week:snapshot.week,status:"DRAFT",days:snapshot.days.map(d=>({day:d.day,items:d.items.map(fromMathItem)})),reserves:snapshot.reserves.map(fromMathItem),issues:[],historyBasis:"Scheduled ledger plus reconstructed legacy content"};
  const canonical=validateMathV1Plan(draft,history);
  const independent=[...draft.days.flatMap(d=>d.items),...draft.reserves].flatMap(independentMathIssues);
  return {checks:[
   {name:"Mathematical proof and rule quotas",passed:!canonical.length,detail:canonical.length?"Canonical comparison or rule validation failed.":"Exact supported comparisons, difficulty sequence, family/template limits and side balance passed."},
   {name:"Independent label evaluation",passed:!independent.length,detail:independent.length?"Displayed values and computed answers disagree.":"Both displayed options were separately evaluated for every main and reserve task."}
  ],issues:[...canonical,...independent],warnings:["Difficulty levels are heuristic, not calibrated on player data.","Exact scheduled fingerprints and reconstructed legacy comparisons are checked; semantic near-repeats and historical exposure outside this ledger are not proven.","Review readability, solution wording and ten-second playability before approval."]};
 }
};
