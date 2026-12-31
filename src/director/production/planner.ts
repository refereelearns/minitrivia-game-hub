import { addDays, dayNumber, requireMonday } from "./calendar";
import type { Candidate, GameAdapter, HistoryEntry, PlanningPolicy, WeeklyPlan } from "./types";
export const provisionalPolicy: PlanningPolicy = {
  exactRepeatDays: 30, patternWindowDays: 14, reservePerGame: 1,
  difficultyTargets: [null,null,null,null,null,null,null],
};
function checkPolicy(policy: PlanningPolicy) {
  if (!Number.isInteger(policy.exactRepeatDays) || policy.exactRepeatDays<1 || policy.exactRepeatDays>365 ||
    !Number.isInteger(policy.patternWindowDays) || policy.patternWindowDays<1 || policy.patternWindowDays>365 ||
    !Number.isInteger(policy.reservePerGame) || policy.reservePerGame<0 || policy.reservePerGame>10 ||
    policy.difficultyTargets.length!==7 || policy.difficultyTargets.some(d=>d!==null && (!Number.isFinite(d)||d<1||d>5)))
    throw new Error("Invalid planning policy");
}
function stableHash(value: string) {
  let hash=2166136261; for(const c of value) hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return hash>>>0;
}
function recent(history: readonly HistoryEntry[], day: string, days: number) {
  const current=dayNumber(day);
  return history.filter(h=>dayNumber(h.day)<=current && dayNumber(h.day)>=current-days);
}
export function reconstructHistory(week:string,adapters:readonly GameAdapter[],lookback:number): HistoryEntry[] {
  requireMonday(week);
  if(!Number.isInteger(lookback)||lookback<1||lookback>365) throw new Error("Invalid history window");
  const result: HistoryEntry[]=[];
  for(let offset=lookback;offset>=1;offset--){
    const day=addDays(week,-offset);
    // Existing schedules predate the Director; this is reconstruction, not confirmed publication.
    if(day<"2026-11-27") continue;
    for(const a of adapters){
      if(a.neverRepeat) continue;
      if(a.gameId==="synonyms" && day<"2026-11-30") continue;
      for(const c of a.legacy(day)) result.push({gameId:a.gameId,day,fingerprint:c.fingerprint,pattern:c.pattern});
    }
  }
  // Art Auction has a finite dated bank; preserve every historical scheduled work.
  for(const a of adapters.filter(a=>a.neverRepeat)){
    const first="2026-12-01";
    const days=Math.max(0,Math.min(365,dayNumber(week)-dayNumber(first)));
    for(let i=0;i<days;i++){const day=addDays(first,i);for(const c of a.legacy(day))
      result.push({gameId:a.gameId,day,fingerprint:c.fingerprint,pattern:c.pattern});}
  }
  return result;
}
export function buildWeeklyPlan(week:string,adapters:readonly GameAdapter[],history:readonly HistoryEntry[],
  policy:PlanningPolicy=provisionalPolicy,historyBasis:WeeklyPlan["historyBasis"]="SUPPLIED_HISTORY"):WeeklyPlan {
  requireMonday(week); checkPolicy(policy);
  if(!adapters.length || new Set(adapters.map(a=>a.gameId)).size!==adapters.length) throw new Error("Invalid adapter list");
  if(history.length>100_000 || history.some(h=>dayNumber(h.day)>=dayNumber(week))) throw new Error("History must precede plan");
  const plan:WeeklyPlan={schemaVersion:1,status:"DRAFT",week,policy:{...policy,difficultyTargets:[...policy.difficultyTargets]},
    days:[],reserves:[],issues:[],reviewRequired:[],historyBasis};
  const pools=new Map<string,Candidate[]>();
  for(const a of adapters){
    if(!Number.isInteger(a.dailyCount)||a.dailyCount<1||a.dailyCount>30||
      !Number.isInteger(a.maxPatternPerDay)||a.maxPatternPerDay<1) throw new Error("Invalid adapter limits");
    const ids=new Set<string>();
    const valid:Candidate[]=[];
    for(const c of a.pool(week)){
      if(c.gameId!==a.gameId || !c.id || !c.pattern || !c.fingerprint || ids.has(c.id) || a.validate(c).length) continue;
      ids.add(c.id); valid.push(c);
    }
    pools.set(a.gameId,valid);
  }
  const memory=[...history];
  const used=new Map<string,Set<string>>();
  const select=(a:GameAdapter,day:string,count:number,target:number|null,strictHistoryDay?:string)=>{
    const chosen:Candidate[]=[]; const set=used.get(a.gameId)??new Set<string>(); used.set(a.gameId,set);
    const exact=new Set((a.neverRepeat?memory:recent(memory,strictHistoryDay??day,policy.exactRepeatDays)).filter(h=>h.gameId===a.gameId).map(h=>h.fingerprint));
    // Reserve must remain unused throughout the entire plan, and safe for Monday.
    const patterns=new Map<string,number>();
    for(const h of recent(memory,day,policy.patternWindowDays)) if(h.gameId===a.gameId)
      patterns.set(h.pattern,(patterns.get(h.pattern)??0)+1);
    while(chosen.length<count){
      const dayPatterns=new Map<string,number>(); const topics=new Set<string>();
      const sideCounts=[0,0];
      for(const c of chosen){dayPatterns.set(c.pattern,(dayPatterns.get(c.pattern)??0)+1);topics.add(c.topic);if(c.answerSide!==undefined)sideCounts[c.answerSide]=(sideCounts[c.answerSide]??0)+1;}
      const score=(c:Candidate)=> (patterns.get(c.pattern)??0)*4+
        (dayPatterns.get(c.pattern)??0)*10+(target===null||c.difficulty===null?0:Math.abs(c.difficulty-target)*3);
      const possible=(pools.get(a.gameId)??[]).filter(c=>!set.has(c.fingerprint)&&!exact.has(c.fingerprint)&&
        (!a.uniqueTopicsPerDay||!topics.has(c.topic))&&(dayPatterns.get(c.pattern)??0)<a.maxPatternPerDay&&
        (!a.balanceSides||(c.answerSide!==undefined&&(sideCounts[c.answerSide]??0)<Math.ceil(count/2))))
        .sort((x,y)=>score(x)-score(y)||stableHash(day+x.id)-stableHash(day+y.id)||x.id.localeCompare(y.id,"en"));
      const item=possible[0]; if(!item) break;
      chosen.push(item);set.add(item.fingerprint);patterns.set(item.pattern,(patterns.get(item.pattern)??0)+1);
      if(!strictHistoryDay) memory.push({gameId:a.gameId,day,fingerprint:item.fingerprint,pattern:item.pattern});
    }
    return chosen;
  };
  for(let i=0;i<7;i++){
    const day=addDays(week,i);
    plan.days.push({day,games:adapters.map(a=>{
      const items=select(a,day,a.dailyCount,policy.difficultyTargets[i]??null);
      const missing=a.dailyCount-items.length;
      if(missing)plan.issues.push(a.gameId+" "+day+": "+missing+" missing; no repeat limit relaxed");
      return {gameId:a.gameId,items,missing};
    })});
  }
  for(const a of adapters){
    const items=select(a,addDays(week,6),policy.reservePerGame,null,week);
    const missing=policy.reservePerGame-items.length;
    if(missing)plan.issues.push(a.gameId+": "+missing+" reserve missing");
    plan.reserves.push({gameId:a.gameId,items,missing});
  }
  const all=plan.days.flatMap(d=>d.games.flatMap(g=>g.items)).concat(plan.reserves.flatMap(g=>g.items));
  plan.reviewRequired=all.filter(c=>c.evidence!=="COMPUTED").map(c=>c.id);
  if(plan.issues.length)plan.status="BLOCKED";
  return plan;
}
