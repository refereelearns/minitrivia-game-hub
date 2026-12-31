import {z} from "zod";
import {roundMs,maxSpeedBonus,synonymsDaySchema,raritySchema,type SynonymChallenge,type SynonymDay} from "./v2-contract";
export const v2Key=(day:string)=>"minitrivia:synonyms:v2:"+day;
export function normalizeV2Answer(input:string){return input.normalize("NFKC").trim().toLowerCase().replace(/[‐‑]/g,"-");}
export function lookupV2Answer(c:SynonymChallenge,input:string){
 const term=normalizeV2Answer(input);
 if(!/^[a-z]+(?:-[a-z]+)*$/.test(term)||term===c.word)return null;
 // Only explicitly approved spellings/inflections. Never award speculative fuzzy matches.
 return c.answers.find(a=>a.term===term||a.aliases.includes(term))??null;
}
const roundAnswerSchema=z.object({input:z.string().max(60),matched:z.string().nullable(),rarity:raritySchema.nullable(),basePoints:z.number().int().min(0).max(100),speedBonus:z.number().int().min(0).max(10),elapsedMs:z.number().int().min(0).max(roundMs),timedOut:z.boolean()}).strict();
export type RoundAnswer=z.infer<typeof roundAnswerSchema>;
export function scoreV2Answer(c:SynonymChallenge,input:string,elapsedMs:number):RoundAnswer{
 const elapsed=Number.isFinite(elapsedMs)?Math.max(0,Math.min(roundMs,Math.trunc(elapsedMs))):roundMs;
 const timedOut=elapsed>=roundMs;
 const safeInput=input.slice(0,60);
 const match=timedOut?null:lookupV2Answer(c,safeInput);
 return {input:timedOut?"":safeInput,matched:match?.term??null,rarity:match?.rarity??null,basePoints:match?.points??0,speedBonus:match?Math.floor(maxSpeedBonus*(roundMs-elapsed)/roundMs):0,elapsedMs:elapsed,timedOut};
}
export const runV2Schema=z.object({
 version:z.literal(2),day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),challenges:synonymsDaySchema,
 answers:z.array(roundAnswerSchema).max(3),startedAt:z.number().int().nonnegative().nullable(),
}).strict().superRefine((run,ctx)=>{
 if(run.answers.length===3&&run.startedAt!==null)ctx.addIssue({code:"custom",message:"Completed run has an active clock"});
 if(run.answers.length===0&&run.startedAt===null)ctx.addIssue({code:"custom",message:"Unstarted run must not be stored"});
 for(let i=0;i<run.answers.length;i++){
  const a=run.answers[i]!,q=run.challenges[i]!;
  if(JSON.stringify(a)!==JSON.stringify(scoreV2Answer(q,a.input,a.elapsedMs)))ctx.addIssue({code:"custom",message:"Stored score does not match pinned answer data"});
 }
});
export type SynonymsRunV2=z.infer<typeof runV2Schema>;
export function readV2Run(day:string):SynonymsRunV2|null{
 const raw=localStorage.getItem(v2Key(day));if(raw===null)return null;
 const run=runV2Schema.parse(JSON.parse(raw));if(run.day!==day)throw new Error("Wrong saved day");return run;
}
export function beginV2Run(day:string,challenges:SynonymDay,now:number):SynonymsRunV2{
 return {version:2,day,challenges,answers:[],startedAt:Math.trunc(now)};
}
export function advanceV2Run(run:SynonymsRunV2,now:number):SynonymsRunV2{
 if(run.startedAt!==null||run.answers.length>=3)return run;
 return {...run,startedAt:Math.trunc(now)};
}
export function finishV2Round(run:SynonymsRunV2,input:string,now:number):SynonymsRunV2{
 if(run.startedAt===null||run.answers.length>=3)return run;
 const answer=scoreV2Answer(run.challenges[run.answers.length]!,input,now-run.startedAt);
 return {...run,answers:[...run.answers,answer],startedAt:null};
}
export const totalV2Score=(run:SynonymsRunV2)=>run.answers.reduce((n,a)=>n+a.basePoints+a.speedBonus,0);
