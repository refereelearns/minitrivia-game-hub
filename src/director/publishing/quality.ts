import { addDays,requireMonday } from "../production/calendar";
import { qualityVersion,type ContentSnapshot,type QualityReport } from "./contracts";
export interface PublishingAdapter {
 gameId:string;version:string;dailyCount:number;reserveCount:number;
 generate(week:string,ruleVersion:number,rules:unknown,history:readonly string[],variant:string):ContentSnapshot;
 validate(snapshot:ContentSnapshot,rules:unknown,history:ReadonlySet<string>):{checks:QualityReport["checks"];issues:string[];warnings:string[]};
}
export function runContentQuality(snapshot:ContentSnapshot,adapter:PublishingAdapter,rules:unknown,history:ReadonlySet<string>):QualityReport{
 const issues:string[]=[],checks:QualityReport["checks"]=[],warnings:string[]=[];
 const check=(name:string,pass:boolean,detail:string)=>{checks.push({name,passed:pass,detail});if(!pass)issues.push(detail);};
 check("Adapter and version",snapshot.gameId===adapter.gameId&&snapshot.adapterVersion===adapter.version,"Content matches a supported publishing adapter.");
 let validDates=false;try{requireMonday(snapshot.week);validDates=snapshot.days.length===7&&snapshot.days.every((d,i)=>d.day===addDays(snapshot.week,i));}catch{/* fail closed */}
 check("Seven consecutive days",validDates,"The plan must cover Monday through Sunday.");
 check("Task counts",snapshot.days.every(d=>d.items.length===adapter.dailyCount)&&snapshot.reserves.length===adapter.reserveCount,"Every day and the reserve pool must have the required task count.");
 const all=snapshot.days.flatMap(d=>d.items).concat(snapshot.reserves),fingerprints=new Set<string>(),ids=new Set<string>();
 let unique=true,novel=true;
 for(const q of all){if(fingerprints.has(q.fingerprint)||ids.has(q.id))unique=false;if(history.has(q.fingerprint))novel=false;fingerprints.add(q.fingerprint);ids.add(q.id);}
 check("Unique tasks and reserves",unique,"No duplicate IDs or fingerprints within the plan.");
 check("Scheduled history",novel,"No exact fingerprint may repeat a previously scheduled or reconstructed task.");
 try{
  const result=adapter.validate(snapshot,rules,history);checks.push(...result.checks);issues.push(...result.issues);warnings.push(...result.warnings);
 }catch{issues.push("Game-specific validation failed.");checks.push({name:"Game-specific validation",passed:false,detail:"Unsupported or invalid content."});}
 return {version:qualityVersion,passed:issues.length===0&&checks.every(c=>c.passed),checks,issues:[...new Set(issues)],warnings};
}
