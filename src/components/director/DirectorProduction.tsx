import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { getDirectorProductionPreview, getMathV1DraftPreview } from "@/lib/director.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
export function DirectorProduction() {
  const preview = useServerFn(getDirectorProductionPreview);
  const mathPreview=useServerFn(getMathV1DraftPreview);
  const [week, setWeek] = useState("");
  const [expanded, setExpanded] = useState(false);
  const run = useMutation({ mutationFn: () => preview({ data: week ? { week } : {} }) });
  const result = run.data;
  const math=useMutation({mutationFn:()=>mathPreview({data:week?{week}:{}})});
  const [mathJson,setMathJson]=useState(false);
  const mathResult=math.data;
  return <div className="space-y-4">
    <Card>
      <CardHeader><CardTitle>Weekly production preview</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p>Deterministic, provisional planning only. No AI calls, database writes or public publishing.</p>
        <p>Existing game rules are the reference; world and difficulty progression are unresolved.</p>
        <p>Proposed schedule: Saturdays at 06:00 Europe/Berlin; no scheduled job is active.</p>
        <label className="block text-sm" htmlFor="director-week">Monday (optional; next Monday by default)</label>
        <input id="director-week" type="date" value={week} onChange={event=>setWeek(event.target.value)} className="rounded border bg-background p-2" />
        <Button className="ml-2" disabled={run.isPending} onClick={()=>run.mutate()}>{run.isPending?"Planning…":"Build legacy preview"}</Button>
        {run.isError&&<p role="alert">Preview failed. Choose an upcoming Monday and check administrator access.</p>}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle>Math Decide — rule-based generation</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p>Generate a draft week from the latest Math Decide v1 rule version: 70 tasks, 10 reserves, 25 families. No AI credits; no public changes.</p>
        <Button disabled={math.isPending} onClick={()=>math.mutate()}>{math.isPending?"Generating…":"Generate Math Decide week"}</Button>
        {math.isError&&<p role="alert">Cannot generate. Check the latest Math Decide v1 draft, administrator access and selected Monday.</p>}
        {mathResult&&<>
          <p>Rule version {mathResult.ruleVersion} ({mathResult.ruleStatus}) · {mathResult.week} · <Badge variant="outline">{mathResult.status}</Badge></p>
          <p>{mathResult.days.reduce((n,d)=>n+d.items.length,0)} main questions · {mathResult.reserves.length} reserves · {new Set(mathResult.days.flatMap(d=>d.items.map(q=>q.family))).size} families in main tasks · {mathResult.aiRequests} AI requests</p>
          <p>{mathResult.excludedFingerprints} excluded legacy/example fingerprints.</p>
          {mathResult.issues.map(i=><p key={i} className="text-destructive">{i}</p>)}
          {mathResult.limitations.map(i=><p key={i} className="text-xs text-muted-foreground">{i}</p>)}
          {mathResult.days.map(d=><details key={d.day} className="rounded border p-3">
            <summary>{d.day} — {d.items.length} tasks</summary>
            {d.items.map((q,i)=><div className="mt-3 border-t pt-2" key={q.id}>
              <p className="text-xs text-muted-foreground">{i+1} · {q.family} · level {q.difficulty}</p>
              <p>{q.prompt}</p>
              <p className="font-semibold">{q.labels[0]} vs {q.labels[1]}</p>
              <p className="text-sm">Answer: {q.labels[q.winner]}</p><p className="text-sm">{q.solution}</p>
            </div>)}
          </details>)}
          <details className="rounded border p-3"><summary>Reserve tasks ({mathResult.reserves.length})</summary>
            {mathResult.reserves.map(q=><div className="mt-2 border-t pt-2" key={q.id}><p>{q.family} · {q.prompt}</p><p>{q.labels.join(" vs ")}</p><p className="text-sm">{q.solution}</p></div>)}
          </details>
          <Button variant="outline" onClick={()=>setMathJson(!mathJson)}>{mathJson?"Hide":"Inspect"} Math Decide draft JSON</Button>
          {mathJson&&<pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded border p-3 text-xs">{JSON.stringify(mathResult,null,2)}</pre>}
        </>}
      </CardContent>
    </Card>
    {result&&<>
      <Card><CardHeader><CardTitle>{result.week} <Badge variant="secondary">{result.status}</Badge></CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p>History: {result.historyEntries} reconstructed scheduled entries, not confirmed publication.</p>
          <p>{result.reviewRequired.length} candidates require human evidence review. AI requests: {result.aiRequests}.</p>
          {result.blockers.map(b=><p key={b} className="text-sm">{b}</p>)}
          {result.issues.map(i=><p key={i} className="text-sm text-destructive">{i}</p>)}
        </CardContent>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {result.days.map(day=><Card key={day.day}><CardHeader><CardTitle>{day.day}</CardTitle></CardHeader><CardContent className="space-y-2">
          {day.games.map(game=><div key={game.gameId}><strong>{game.gameId}</strong>: {game.items.length} proposed, {game.missing} missing
            <p className="text-xs text-muted-foreground">{[...new Set(game.items.map(c=>c.pattern))].join(" · ")}</p></div>)}
        </CardContent></Card>)}
      </div>
      <Card><CardHeader><CardTitle>Reserve candidates</CardTitle></CardHeader><CardContent>{result.reserves.map(g=><p key={g.gameId}>{g.gameId}: {g.items.length} proposed, {g.missing} missing</p>)}</CardContent></Card>
      <Button variant="outline" onClick={()=>setExpanded(!expanded)}>{expanded?"Hide":"Inspect"} draft JSON</Button>
      {expanded&&<pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded border p-3 text-xs">{JSON.stringify(result,null,2)}</pre>}
    </>}
  </div>;
}
