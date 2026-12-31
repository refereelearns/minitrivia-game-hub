import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { listDirectorPublishing,loadDirectorPublishingDraft,generateDirectorPublishingDraft,approveDirectorPublishingDraft } from "@/lib/director.functions";
import { parseSnapshot,type ContentItem,type QualityReport } from "@/director/publishing/contracts";
import { Button } from "@/components/ui/button";
import { Card,CardHeader,CardTitle,CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {synonymChallengeSchema,synonymsDaySchema} from "@/games/synonyms/v2-contract";
import {SynonymsV2} from "@/games/synonyms/SynonymsV2";

type DraftView={id:string;status:"DRAFT"|"SCHEDULED";snapshotText:string;digest:string;approvedAt:string|null;quality:QualityReport|null};
function QualityPanel({quality}:{quality:QualityReport}){
 return <div className="space-y-2 rounded-lg border p-4">
  <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Quality Engine</h3><Badge variant={quality.passed?"secondary":"destructive"}>{quality.passed?"Passed":"Blocked"}</Badge></div>
  {quality.checks.map(c=><div key={c.name} className="text-sm"><p className={c.passed?"font-medium":"font-medium text-destructive"}>{c.passed?"✓":"×"} {c.name}</p><p className="text-muted-foreground">{c.detail}</p></div>)}
  {quality.issues.length>0&&<div className="text-sm text-destructive">{quality.issues.slice(0,20).map(i=><p key={i}>{i}</p>)}{quality.issues.length>20&&<p>{quality.issues.length-20} additional issues.</p>}</div>}
  {quality.warnings.map(w=><p key={w} className="text-xs text-muted-foreground">{w}</p>)}
 </div>;
}
function ReviewItem({item,index,reviewed,onReview,onExclude,excluded=false,disabled=false}:{item:ContentItem;index:number;reviewed?:boolean;onReview?:(checked:boolean)=>void;onExclude?:(checked:boolean)=>void;excluded?:boolean;disabled?:boolean}){
 const p=item.payload,m=item.metadata;
 const lexical=synonymChallengeSchema.safeParse(p);
 if(lexical.success){const q=lexical.data;return <div className="mt-3 space-y-2 border-t pt-3 text-sm">
 <p className="font-semibold">{index+1}. {q.word} · {q.partOfSpeech}</p><p>{q.contextSentence}</p><p className="text-muted-foreground">Sense: {String(m["sourceSense"]??"")} · Headword Zipf: {String(m["headwordZipf"]??"")}</p>
 {typeof m["sourceRevision"]==="number"&&<a className="underline" href={"https://en.wiktionary.org/w/index.php?oldid="+m["sourceRevision"]} target="_blank" rel="noreferrer">Pinned dictionary evidence ↗</a>}
 <div className="space-y-1">{[100,75,50,25,10].map(points=>{const answers=q.answers.filter(a=>a.points===points);return answers.length?<p key={points}><strong>{answers[0]!.rarity} ({points} pts):</strong> {answers.map(a=>a.term+(a.aliases.length?" ("+a.aliases.join(", ")+")":"")).join(", ")}</p>:null;})}</div>
 <details><summary className="cursor-pointer">Frequency and WordNet POS evidence</summary><pre className="max-h-48 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(m["evidence"],null,2)}</pre></details>
 {onReview&&<label className="flex items-start gap-2"><Checkbox disabled={disabled||excluded} checked={reviewed??false} onCheckedChange={v=>onReview(v===true)}/><span>Reviewed {q.word}: all answers match this sense and word class, and the scoring is appropriate.</span></label>}
 {onExclude&&<label className="flex items-start gap-2"><Checkbox disabled={disabled} checked={excluded} onCheckedChange={v=>onExclude(v===true)}/><span>Exclude {q.word} from the next generated draft.</span></label>}
 </div>;}
 return <div className="mt-3 border-t pt-2 text-sm">
  <p className="text-xs text-muted-foreground">{index+1} · {typeof m["family"]==="string"?m["family"]:"Task"}{typeof m["difficulty"]==="number"?" · level "+m["difficulty"]:""}</p>
  {typeof p["prompt"]==="string"&&Array.isArray(p["labels"])?<>
   <p>{p["prompt"]}</p><p className="font-semibold">{p["labels"].map(String).join(" vs ")}</p>
   {typeof m["winner"]==="number"&&<p>Answer: {String(p["labels"][m["winner"]]??"")}</p>}
   {typeof p["solution"]==="string"&&<p>{p["solution"]}</p>}
  </>:<pre className="whitespace-pre-wrap break-words text-xs">{JSON.stringify(p,null,2)}</pre>}
 </div>;
}
export function DirectorPublishing(){
 const [gameId,setGameId]=useState("math-decide"),[week,setWeek]=useState("");
 const [current,setCurrent]=useState<DraftView|null>(null),[confirmed,setConfirmed]=useState(false),[blocked,setBlocked]=useState<QualityReport|null>(null);
 const [reviewed,setReviewed]=useState<string[]>([]),[excluded,setExcluded]=useState<string[]>([]),[practiceDay,setPracticeDay]=useState<string|null>(null);
 const [showJson,setShowJson]=useState(false),[notice,setNotice]=useState("");
 const queryClient=useQueryClient();
 const listFn=useServerFn(listDirectorPublishing),loadFn=useServerFn(loadDirectorPublishingDraft),generateFn=useServerFn(generateDirectorPublishingDraft),approveFn=useServerFn(approveDirectorPublishingDraft);
 const overview=useQuery({queryKey:["director-publishing",gameId],queryFn:()=>listFn({data:{gameId}})});
 const refresh=()=>queryClient.invalidateQueries({queryKey:["director-publishing",gameId]});
 const reset=()=>{setConfirmed(false);setBlocked(null);setNotice("");setShowJson(false);setReviewed([]);setPracticeDay(null);};
 const generate=useMutation({mutationFn:()=>generateFn({data:{gameId,...(week?{week}:{}),...(gameId==="synonyms"&&excluded.length?{excludedWords:excluded}:{})}}),onSuccess:r=>{
  reset();
  if(r.kind==="BLOCKED"){setCurrent(null);setBlocked(r.quality);return;}
  setCurrent(r.draft);void refresh();
 }});
 const load=useMutation({mutationFn:(id:string)=>loadFn({data:{id}}),onSuccess:r=>{reset();setCurrent(r);}});
 const approve=useMutation({mutationFn:(draft:DraftView)=>approveFn({data:{id:draft.id,digest:draft.digest,confirmed:true,...(parseSnapshot(draft.snapshotText).gameId==="synonyms"?{reviewedItemIds:reviewed}:{})}}),onSuccess:r=>{
  setConfirmed(false);
  if(r.kind==="BLOCKED"){setBlocked(r.quality);setCurrent(c=>c?{...c,quality:r.quality}:null);return;}
  setBlocked(null);setCurrent(c=>c?{...c,status:"SCHEDULED",approvedAt:r.approvedAt}:null);setNotice("Approved and scheduled. Each day's content becomes available at its date boundary.");void refresh();
 }});
 const busy=generate.isPending||load.isPending||approve.isPending;
 const game=overview.data?.games.find(g=>g.id===gameId);
 const snapshot=current?parseSnapshot(current.snapshotText):null;
 const lexical=snapshot?.gameId==="synonyms";
 const all=snapshot?[...snapshot.days.flatMap(d=>d.items),...snapshot.reserves]:[];
 const reviewedAll=!lexical||all.every(i=>reviewed.includes(i.id));
 const reviewProps=(i:ContentItem)=>lexical&&current?.status==="DRAFT"?{reviewed:reviewed.includes(i.id),excluded:excluded.includes(String(i.payload["word"])),disabled:busy,onReview:(checked:boolean)=>{setConfirmed(false);setReviewed(old=>checked?[...new Set([...old,i.id])]:old.filter(id=>id!==i.id));},onExclude:(checked:boolean)=>{const word=String(i.payload["word"]);setConfirmed(false);setReviewed(old=>old.filter(id=>id!==i.id));setExcluded(old=>checked?[...new Set([...old,word])]:old.filter(w=>w!==word));}}:{};
 const error=generate.error??load.error??approve.error;
 const canApprove=current?.status==="DRAFT"&&current.quality?.passed===true&&confirmed&&reviewedAll&&!busy;
 return <div className="space-y-4">
  <Card><CardHeader><CardTitle>Content publishing</CardTitle></CardHeader>
   <CardContent className="space-y-4">
    <p className="text-sm text-muted-foreground">Generate, review and approve immutable content for any connected game. The existing public game interface stays unchanged. No AI calls are made here.</p>
    <div className="grid gap-3 md:grid-cols-2">
     <label className="space-y-1 text-sm"><span>Game</span><select aria-label="Game" className="block w-full rounded border bg-background p-2" value={gameId} disabled={busy||!overview.data} onChange={e=>{setGameId(e.target.value);setCurrent(null);setExcluded([]);reset();}}>
      {(overview.data?.games??[{id:"math-decide",name:"Math Decide",connected:false}]).map(g=><option key={g.id} value={g.id}>{g.name}{g.connected?"":" — adapter pending"}</option>)}
     </select></label>
     <label className="space-y-1 text-sm"><span>Week starting Monday</span><input aria-label="Week starting Monday" type="date" min={overview.data?.nextWeek} value={week} disabled={busy} onChange={e=>{setWeek(e.target.value);setCurrent(null);setExcluded([]);reset();}} className="block w-full rounded border bg-background p-2"/></label>
    </div>
    {overview.isError&&<p role="alert">Publishing storage unavailable. No content was changed.</p>}
    {game&&!game.connected&&<p className="text-sm text-muted-foreground">The universal approval system is ready for this game; its content and delivery adapter must be connected before it can publish.</p>}
    <Button disabled={!game?.connected||busy} onClick={()=>{reset();setCurrent(null);generate.mutate();}}>{generate.isPending?"Generating…":gameId==="math-decide"?"Generate Math Decide week":gameId==="synonyms"?"Generate Synonyms week":"Generate week"} </Button>
    {gameId==="synonyms"&&<p className="text-sm">Source-backed candidates only. A complete week requires 24 unused words and a personal semantic review of each. {excluded.length>0&&<span>{excluded.length} excluded. <button className="underline" disabled={busy} onClick={()=>setExcluded([])}>Clear exclusions</button></span>}</p>}
    <p className="text-xs text-muted-foreground">Blank date uses the next Monday. Generation saves a private draft, never schedules it. Generate again for a new immutable draft.</p>
    {error&&<p role="alert" className="text-sm text-destructive">{error.message}</p>}
    {notice&&<p role="status" className="text-sm">{notice}</p>}
   </CardContent>
  </Card>
  {overview.data&&<Card><CardHeader><CardTitle>Saved plans</CardTitle></CardHeader><CardContent className="space-y-2">
   {!overview.data.plans.length&&<p className="text-sm text-muted-foreground">No saved plans for this game.</p>}
   {overview.data.plans.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2">
    <div><p className="font-medium">{p.week_start} <Badge variant="outline">{p.status}</Badge></p><p className="text-xs text-muted-foreground">Rule v{p.rule_version} · {new Date(p.created_at).toLocaleString()}</p></div>
    <Button variant="outline" size="sm" disabled={busy} onClick={()=>{reset();setCurrent(null);load.mutate(p.id);}}>Review</Button>
   </div>)}
  </CardContent></Card>}
  {blocked&&!current&&<QualityPanel quality={blocked}/>}
  {current&&snapshot&&<Card>
   <CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{game?.name??snapshot.gameId} — Weekly Production</CardTitle><Badge variant={current.status==="SCHEDULED"?"secondary":"outline"}>{current.status==="SCHEDULED"?"Approved & scheduled":"Awaiting approval"}</Badge></div><p className="text-sm text-muted-foreground">Week of {snapshot.week} · Rule version {snapshot.ruleVersion}</p></CardHeader>
   <CardContent className="space-y-4">
    <div className="grid grid-cols-3 gap-3 rounded-lg border p-3">{[[snapshot.days.reduce((n,d)=>n+d.items.length,0),"Tasks"],[snapshot.reserves.length,"Reserves"],[snapshot.days.length,"Days"]].map(([n,label])=><div key={label}><p className="text-2xl font-semibold">{n}</p><p className="text-xs text-muted-foreground">{label}</p></div>)}</div>
    {current.quality&&<QualityPanel quality={current.quality}/>}
    {current.status==="SCHEDULED"&&<p className="rounded border p-3 text-sm">Approved {current.approvedAt?new Date(current.approvedAt).toLocaleString():""}. Scheduled days are immutable. Only the current day is publicly available.</p>}
    {snapshot.days.map(d=><details key={d.day} className="rounded border p-3"><summary className="cursor-pointer font-medium">{d.day} · {d.items.length} tasks</summary>{lexical&&<><Button variant="outline" className="mt-2" onClick={()=>setPracticeDay(p=>p===d.day?null:d.day)}>{practiceDay===d.day?"Close practice":"Practice this day privately"}</Button>{practiceDay===d.day&&<div className="mt-3 rounded border p-3"><SynonymsV2 key={current.digest+":"+d.day} day={d.day} challenges={synonymsDaySchema.parse(d.items.map(i=>i.payload))} practice/></div>}</>}{d.items.map((q,i)=><ReviewItem key={q.id} item={q} index={i} {...reviewProps(q)}/>)}</details>)}
    <details className="rounded border p-3"><summary className="cursor-pointer font-medium">Reserve tasks · {snapshot.reserves.length}</summary>{snapshot.reserves.map((q,i)=><ReviewItem key={q.id} item={q} index={i} {...reviewProps(q)}/>)}</details>
    <Button variant="outline" onClick={()=>setShowJson(v=>!v)}>{showJson?"Hide":"Inspect"} draft JSON</Button>
    {showJson&&<pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded border p-3 text-xs">{JSON.stringify(snapshot,null,2)}</pre>}
    {current.status==="DRAFT"&&<div className="space-y-3 rounded-lg border p-4">
      <h3 className="font-semibold">Human approval</h3>
      {lexical&&<p className="text-sm">{all.filter(i=>reviewed.includes(i.id)).length} / {all.length} words individually reviewed. Technical quality checks do not certify semantic correctness.</p>}
      <label className="flex items-start gap-3 text-sm"><Checkbox checked={confirmed} disabled={busy||!current.quality?.passed||!reviewedAll} onCheckedChange={v=>setConfirmed(v===true)}/><span>I reviewed this exact draft, including the reserve tasks, readability, difficulty and quality warnings. I approve it for future daily delivery.</span></label>
      <Button className="w-full bg-emerald-700 text-white hover:bg-emerald-800" disabled={!canApprove} onClick={()=>{if(canApprove)approve.mutate(current);}}>{approve.isPending?"Rechecking & scheduling…":"Approve & Schedule"}</Button>
      <p className="text-xs text-muted-foreground">The server checks quality and history again before one atomic approval. Current and past days cannot be changed. No draft is published without this action.</p>
    </div>}
   </CardContent>
  </Card>}
 </div>;
}
