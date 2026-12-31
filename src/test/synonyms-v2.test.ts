import {describe,it,expect} from "vitest";
import {synonymsPublishingAdapter,sourceItem,synonymFingerprint,synonymReviewComplete,SynonymsSourceShortage} from "@/director/publishing/synonyms-adapter";
import {synonymSourceBank} from "@/director/publishing/synonyms-source-bank";
import {runContentQuality} from "@/director/publishing/quality";
import {parseSnapshot} from "@/director/publishing/contracts";
import {challenges} from "@/games/synonyms/questions";
import {synonymsDaySchema,synonymChallengeSchema,frequencyTier} from "@/games/synonyms/v2-contract";
import {scoreV2Answer,beginV2Run,advanceV2Run,finishV2Round,totalV2Score,runV2Schema} from "@/games/synonyms/v2-run";
import {synonymsV2Rules as rules} from "./fixtures/synonyms-v2-rules";
const legacy=challenges.map(c=>synonymFingerprint(c.word));
const week=()=>synonymsPublishingAdapter.generate("2027-01-04",1,rules,legacy,"test");
const day=()=>synonymsDaySchema.parse(week().days[0]!.items.map(i=>i.payload));
describe("Synonyms v2 source-backed publishing",()=>{
 it("validates every pinned source row with actual corpus and word-class evidence",()=>{
  expect(synonymSourceBank.length).toBeGreaterThanOrEqual(24);
  for(const row of synonymSourceBank){const i=sourceItem(row);expect(synonymChallengeSchema.safeParse(i.payload).success).toBe(true);expect(row.revision).toBeGreaterThan(0);}
 });
 it("generates 21 words plus 3 reserves; excludes legacy and scheduled words and balances semantic groups",()=>{
  const plan=parseSnapshot(JSON.stringify(week()));
  const all=[...plan.days.flatMap(d=>d.items),...plan.reserves];
  expect(all).toHaveLength(24);expect(new Set(all.map(i=>i.fingerprint)).size).toBe(24);
  expect(plan.days.map(d=>d.day)).toEqual(["2027-01-04","2027-01-05","2027-01-06","2027-01-07","2027-01-08","2027-01-09","2027-01-10"]);
  for(const d of plan.days)expect(new Set(d.items.map(i=>i.metadata["meaningGroup"])).size).toBe(3);
  const quality=runContentQuality(plan,synonymsPublishingAdapter,rules,new Set(legacy));expect(quality.passed).toBe(true);
  expect(quality.warnings.join(" ")).toContain("not independent semantic verification");
  expect(all.some(i=>legacy.includes(i.fingerprint))).toBe(false);
  const regenerated=synonymsPublishingAdapter.generate("2027-01-04",1,rules,[...legacy,all[0]!.fingerprint],"another");
  expect([...regenerated.days.flatMap(d=>d.items),...regenerated.reserves].some(i=>i.fingerprint===all[0]!.fingerprint)).toBe(false);
 });
 it("fails closed for missing evidence, unsupported rules and exhausted history",()=>{
  const plan=week();plan.days[0]!.items[0]!.metadata["sourceRevision"]=1;
  expect(runContentQuality(plan,synonymsPublishingAdapter,rules,new Set()).passed).toBe(false);
  const corrupt=week();corrupt.days[0]!.items[0]!.payload["answers"]=[];
  expect(runContentQuality(corrupt,synonymsPublishingAdapter,rules,new Set()).passed).toBe(false);
  expect(()=>synonymsPublishingAdapter.generate("2027-01-04",1,{...rules,gameplay:{...rules.gameplay,timeMsPerWord:40000}},legacy,"test")).toThrow();
  expect(()=>synonymsPublishingAdapter.generate("2027-01-11",1,rules,synonymSourceBank.map(r=>synonymFingerprint(r.word)),"test")).toThrow(SynonymsSourceShortage);
 });
 it("requires distinct personal review confirmations for every daily word and reserve",()=>{
  const plan=week(),ids=[...plan.days.flatMap(d=>d.items),...plan.reserves].map(i=>i.id);
  expect(synonymReviewComplete(plan,undefined)).toBe(false);expect(synonymReviewComplete(plan,ids.slice(1))).toBe(false);
  expect(synonymReviewComplete(plan,[...ids.slice(1),ids[1]!])).toBe(false);expect(synonymReviewComplete(plan,ids)).toBe(true);
 });
});
describe("Synonyms v2 scoring and saved runs",()=>{
 it("derives rarity deterministically, awards only accepted answers a decreasing speed bonus",()=>{
  const q=day()[0],answer=q.answers[0]!;
  expect(frequencyTier(5)).toBe("Common");expect(frequencyTier(4)).toBe("Familiar");expect(frequencyTier(3.3)).toBe("Uncommon");expect(frequencyTier(2.6)).toBe("Rare");expect(frequencyTier(2.59)).toBe("Exceptional");
  expect(scoreV2Answer(q,answer.term.toUpperCase(),0)).toMatchObject({basePoints:answer.points,speedBonus:10,timedOut:false});
  expect(scoreV2Answer(q,answer.term,15000)).toMatchObject({basePoints:answer.points,speedBonus:5});
  expect(scoreV2Answer(q,answer.term,30000)).toMatchObject({basePoints:0,speedBonus:0,timedOut:true});
  for(const input of [q.word,"zzzzzz","two words",answer.term+"s"])if(!q.answers.some(a=>a.term===input||a.aliases.includes(input)))expect(scoreV2Answer(q,input,0)).toMatchObject({basePoints:0,speedBonus:0});
 });
 it("accepts explicitly sourced UK/US aliases at the same score",()=>{
  const q=synonymChallengeSchema.parse(sourceItem(synonymSourceBank.find(r=>r.word==="courage")!).payload);
  expect(scoreV2Answer(q,"valor",1000).basePoints).toBeGreaterThan(0);expect(scoreV2Answer(q,"valour",1000)).toMatchObject({basePoints:scoreV2Answer(q,"valor",1000).basePoints,matched:"valor"});
 });
 it("pins each round, rejects retries, and validates reloads and stored scores",()=>{
  const challenges=day();let run=beginV2Run("2027-01-04",challenges,1000);
  run=finishV2Round(run,"invalid",2000);expect(run.answers).toHaveLength(1);expect(totalV2Score(run)).toBe(0);
  expect(finishV2Round(run,challenges[0].answers[0]!.term,3000)).toEqual(run);
  run=advanceV2Run(run,4000);run=finishV2Round(run,challenges[1].answers[0]!.term,34000);expect(run.answers[1]?.timedOut).toBe(true);
  run=advanceV2Run(run,35000);run=finishV2Round(run,challenges[2].answers[0]!.term,36000);
  expect(run.answers).toHaveLength(3);expect(advanceV2Run(run,37000)).toEqual(run);
  expect(runV2Schema.safeParse(JSON.parse(JSON.stringify(run))).success).toBe(true);
  run.answers[0]!.basePoints=100;expect(runV2Schema.safeParse(run).success).toBe(false);
 });
});
