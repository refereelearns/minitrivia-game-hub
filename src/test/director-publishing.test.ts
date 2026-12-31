import {describe,it,expect} from "vitest";
import {mathV1Families,mathV1TemplateIds,generateMathV1Candidate} from "@/director/production/math-v1";
import {mathPublishingAdapter} from "@/director/publishing/math-adapter";
import {independentMathIssues} from "@/director/publishing/math-quality";
import {runContentQuality} from "@/director/publishing/quality";
import {parseSnapshot,digestSnapshot} from "@/director/publishing/contracts";
import {publishingAdapter} from "@/director/publishing/registry";
const rules={version:"math-decide-v1",gameplay:{language:"en",dailyQuestions:10,timeMs:10000,correctBasePoints:75,maxSpeedBonus:25,wrongOrTimeoutPoints:0,maxDailyScore:1000},
 families:Object.fromEntries(mathV1Families.map(f=>[f,"example"])),diversity:{minFamiliesPerDay:7,maxSameFamilyPerDay:2,minFamiliesPerWeek:14,maxSameFamilyPerWeek:7,maxPowerRootLogSquareGroupPerDay:2,maxSameTemplatePerDay:1,maxSameTemplatePer7Days:2,nearRepeatCooldownDays:30},
 difficulty:{dailyTargets:[1,2,2,2,3,3,3,4,4,5]},weekly:{timezone:"Europe/Berlin",mainQuestions:70,reserveQuestions:10,correctSideBalance:"4-6 left winners per day; 33-37 per week; max 3 identical winning sides in a row within a run."}};
const make=()=>mathPublishingAdapter.generate("2027-01-04",4,rules,[],"test-variant");
describe("Universal content quality",()=>{
 it("independently evaluates the displayed mathematics across all 50 templates",()=>{
  for(const id of mathV1TemplateIds){
   let count=0;
   for(let i=0;i<100;i++){
    const q=generateMathV1Candidate(id,"quality-test",i,(i%2) as 0|1);
    if(!q)continue;count++;
    expect(independentMathIssues(q),id+" "+JSON.stringify(q.labels)).toEqual([]);
   }
   expect(count,id).toBeGreaterThan(0);
  }
 });
 it("quality-checks the exact immutable 70+10 task snapshot",async()=>{
  const text=JSON.stringify(make()),snapshot=parseSnapshot(text);
  expect(snapshot.days.flatMap(d=>d.items)).toHaveLength(70);
  expect(snapshot.reserves).toHaveLength(10);
  expect(runContentQuality(snapshot,mathPublishingAdapter,rules,new Set()).passed).toBe(true);
  expect(await digestSnapshot(text)).toMatch(/^[a-f0-9]{64}$/);
  expect(await digestSnapshot(text+" ")).not.toBe(await digestSnapshot(text));
 });
 it("rejects altered displayed values, changed dates, duplicate reserves and scheduled fingerprints",()=>{
  const changed=make();changed.days[0]!.items[0]!.payload["values"]=[0,1];
  expect(runContentQuality(changed,mathPublishingAdapter,rules,new Set()).passed).toBe(false);
  const date=make();date.days[0]!.day="2027-01-05";
  expect(runContentQuality(date,mathPublishingAdapter,rules,new Set()).passed).toBe(false);
  const dup=make();dup.reserves[0]=dup.days[0]!.items[0]!;
  expect(runContentQuality(dup,mathPublishingAdapter,rules,new Set()).passed).toBe(false);
  const repeated=make();
  expect(runContentQuality(repeated,mathPublishingAdapter,rules,new Set([repeated.reserves[0]!.fingerprint])).passed).toBe(false);
 });
 it("fails closed for unconnected games and unsupported rules",()=>{
  expect(publishingAdapter("math-decide")).toBe(mathPublishingAdapter);
  expect(publishingAdapter("synonyms")).toBeDefined();
  expect(publishingAdapter("estimate-the-summit")).toBeUndefined();
  expect(()=>mathPublishingAdapter.generate("2027-01-04",4,{...rules,version:"unknown"},[],"test")).toThrow();
 });
});
