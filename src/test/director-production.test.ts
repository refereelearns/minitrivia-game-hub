import { describe, expect, it } from "vitest";
import { addDays, dayNumber, dueWeeklyPlan, nextMonday, requireMonday } from "../director/production/calendar";
import { makeMathCandidate, validateMath, mathFamilies } from "../director/production/math";
import { buildWeeklyPlan, provisionalPolicy, reconstructHistory } from "../director/production/planner";
import { adaptersFor } from "../director/production/adapters.server";
import { aggregateInsights, difficultyRecommendation } from "../director/production/analytics";
import { prepareApproval, eligibleApprovedDay } from "../director/production/operations";
import type { Candidate, GameAdapter } from "../director/production/types";
const week="2027-01-04";
const gameIds=["math-decide","synonyms","estimate-the-summit","guess-the-language","art-auction"];
describe("Director production core",()=>{
  it("uses calendar dates, rejects invalid dates, and respects Berlin DST",()=>{
    expect(()=>dayNumber("2027-02-29")).toThrow();
    expect(()=>requireMonday("2027-01-05")).toThrow();
    expect(addDays("2026-12-31",1)).toBe("2027-01-01");
    expect(dueWeeklyPlan(new Date("2027-01-02T04:59:00Z"))).toBeNull();
    expect(dueWeeklyPlan(new Date("2027-01-02T05:00:00Z"))).toBe(week);
    expect(dueWeeklyPlan(new Date("2027-07-03T04:00:00Z"))).toBe("2027-07-05");
    expect(nextMonday(new Date("2027-01-03T23:01:00Z"))).toBe("2027-01-11");
  });
  it("generates eight families and rejects altered candidates",()=>{
    const items=Array.from({length:320},(_,i)=>makeMathCandidate(week,i));
    expect(new Set(items.map(c=>c.pattern)).size).toBe(mathFamilies.length);
    expect(items.every(c=>validateMath(c).length===0)).toBe(true);
    expect(validateMath({...items[0]!,difficulty:5})).not.toHaveLength(0);
    expect(()=>makeMathCandidate(week,320)).toThrow();
  });
  it("plans a full math week deterministically with balanced sides, no repeats and pattern limits",()=>{
    const adapters=adaptersFor(["math-decide"]);
    const plan=buildWeeklyPlan(week,adapters,[]);
    expect(plan).toEqual(buildWeeklyPlan(week,adapters,[]));
    expect(plan.status).toBe("DRAFT");
    const items=plan.days.flatMap(d=>d.games[0]!.items);
    expect(items).toHaveLength(70);
    expect(new Set(items.map(c=>c.fingerprint)).size).toBe(70);
    for(const day of plan.days){
      const selected=day.games[0]!.items;
      expect(selected.filter(c=>c.answerSide===0)).toHaveLength(5);
      for(const family of mathFamilies)expect(selected.filter(c=>c.pattern===family).length).toBeLessThanOrEqual(2);
    }
    const next=buildWeeklyPlan("2027-01-11",adapters,plan.days.flatMap(d=>d.games.flatMap(g=>g.items.map(c=>({gameId:g.gameId,day:d.day,fingerprint:c.fingerprint,pattern:c.pattern})))));
    expect(next.days.flatMap(d=>d.games[0]!.items).every(c=>!items.some(old=>old.fingerprint===c.fingerprint))).toBe(true);
  });
  it("maps five existing games and flags exhausted art rather than silently recycling",()=>{
    const adapters=adaptersFor(gameIds);
    expect(adapters.map(a=>a.dailyCount)).toEqual([10,1,7,10,2]);
    const history=reconstructHistory(week,adapters,30);
    expect(history.filter(h=>h.gameId==="art-auction")).toHaveLength(54);
    const plan=buildWeeklyPlan(week,adapters,history,provisionalPolicy,"RECONSTRUCTED_SCHEDULE");
    expect(plan.status).toBe("BLOCKED");
    expect(plan.days.every(d=>d.games.find(g=>g.gameId==="art-auction")?.missing===2)).toBe(true);
    for(const day of plan.days){
      const estimates=day.games.find(g=>g.gameId==="estimate-the-summit")!.items;
      expect(new Set(estimates.map(c=>c.topic)).size).toBe(estimates.length);
    }
    expect(()=>adaptersFor(["unregistered"])).toThrow();
  });
  it("does not relax repeat rules when a pool is too small",()=>{
    const c:Candidate={gameId:"fixture",id:"a",pattern:"p",topic:"p",fingerprint:"a",difficulty:null,evidence:"COMPUTED",source:"fixture",payload:{}};
    const a:GameAdapter={gameId:"fixture",dailyCount:1,uniqueTopicsPerDay:false,maxPatternPerDay:1,pool:()=>[c],validate:()=>[],legacy:()=>[]};
    const plan=buildWeeklyPlan(week,[a],[{gameId:"fixture",day:"2027-01-03",fingerprint:"a",pattern:"p"}]);
    expect(plan.status).toBe("BLOCKED");
    expect(plan.days.every(d=>d.games[0]!.missing===1)).toBe(true);
  });
  it("requires complete canonical approval and rejects plan mutation",async()=>{
    const plan=buildWeeklyPlan(week,adaptersFor(["math-decide"]),[]);
    const approved=await prepareApproval(plan,[],"test-admin",new Date("2027-01-02T10:00:00Z"));
    expect(await eligibleApprovedDay(plan,approved,week)).not.toBeNull();
    expect(await eligibleApprovedDay({...plan,issues:["altered"]},approved,week)).toBeNull();
    expect(await eligibleApprovedDay(plan,{...approved,approvedAt:"2027-01-03T23:30:00Z"},week)).toBeNull();
    await expect(prepareApproval({...plan,historyBasis:"RECONSTRUCTED_SCHEDULE"},[],"test",new Date())).rejects.toThrow();
    await expect(prepareApproval({...plan,reviewRequired:["missing"]},[],"test",new Date())).rejects.toThrow();
  });
  it("suppresses small aggregate groups and never changes rules",()=>{
    expect(aggregateInsights([{gameId:"x",attempted:19,correct:10,completed:10,totalElapsedMs:5000}])).toEqual([]);
    const result=aggregateInsights([{gameId:"x",attempted:20,correct:18,completed:20,totalElapsedMs:10000}])[0]!;
    expect(result.accuracy).toBe(.9);
    expect(difficultyRecommendation(result)).toBe("REVIEW_HARDER");
    expect(()=>aggregateInsights([{gameId:"x",attempted:20,correct:21,completed:20,totalElapsedMs:0}])).toThrow();
  });
});
