import {describe,it,expect} from "vitest";
import {mathV1Families,mathV1TemplateIds,generateMathV1Candidate,planMathV1,validateMathV1Plan,checkMathV1Rules} from "../director/production/math-v1";
import {questionsFor} from "../games/math-decide/daily";
import {mathV1Fingerprint} from "../director/production/math-v1";
import {addDays} from "../director/production/calendar";
const rules={version:"math-decide-v1",gameplay:{language:"en",dailyQuestions:10,timeMs:10000,correctBasePoints:75,maxSpeedBonus:25,wrongOrTimeoutPoints:0,maxDailyScore:1000},
 families:Object.fromEntries(mathV1Families.map(f=>[f,"example"])),diversity:{minFamiliesPerDay:7,maxSameFamilyPerDay:2,minFamiliesPerWeek:14,maxSameFamilyPerWeek:7,maxPowerRootLogSquareGroupPerDay:2,maxSameTemplatePerDay:1,maxSameTemplatePer7Days:2,nearRepeatCooldownDays:30},
 difficulty:{dailyTargets:[1,2,2,2,3,3,3,4,4,5]},weekly:{timezone:"Europe/Berlin",mainQuestions:70,reserveQuestions:10,correctSideBalance:"4-6 left winners per day; 33-37 per week; max 3 identical winning sides in a row within a run."}};
describe("Math Decide v1 typed draft generation",()=>{
 it("supports all 25 distinct families and two templates per family",()=>{
  expect(mathV1Families).toHaveLength(25);expect(mathV1TemplateIds).toHaveLength(50);
  for(const id of mathV1TemplateIds){
   const qs=Array.from({length:100},(_,i)=>generateMathV1Candidate(id,"test",i,(i%2) as 0|1)).filter(q=>q!==null);
   expect(qs.length,id).toBeGreaterThan(0);
   for(const q of qs){expect(q.values[q.winner],id).toBeGreaterThan(q.values[1-q.winner]!);expect(q.labels[0],id).not.toBe(q.labels[1]);expect(q.solution.length).toBeGreaterThan(10);}
  }
 });
 it("rejects unsupported versions, missing families and changed numeric policy",()=>{
  expect(()=>checkMathV1Rules({...rules,version:"other"})).toThrow();
  expect(()=>checkMathV1Rules({...rules,families:{}})).toThrow();
  expect(()=>checkMathV1Rules({...rules,weekly:{...rules.weekly,reserveQuestions:20}})).toThrow();
 });
 it("generates a deterministic 80-item draft week without repeating legacy fingerprints",()=>{
  const history=Array.from({length:38},(_,i)=>questionsFor(addDays("2026-11-27",i))).flat().map(q=>mathV1Fingerprint(q.labels));
  const plan=planMathV1("2027-01-04",rules,history);
  expect(plan.status).toBe("DRAFT");expect(plan.days.flatMap(d=>d.items)).toHaveLength(70);expect(plan.reserves).toHaveLength(10);
  expect(validateMathV1Plan(plan,new Set(history))).toEqual([]);
  expect(plan).toEqual(planMathV1("2027-01-04",rules,history));
  const first=plan.days[0]!.items[0]!;first.values[0]+=1;
  expect(validateMathV1Plan(plan,new Set(history)).some(x=>x.includes("mismatch"))).toBe(true);
 });
 it("generates complete plans for several distinct weeks",()=>{
  for(const week of ["2027-01-11","2027-02-01","2027-07-05"]){
   const p=planMathV1(week,rules,[]);
   expect(p.status,week).toBe("DRAFT");
   expect(validateMathV1Plan(p,new Set())).toEqual([]);
  }
 });
});
