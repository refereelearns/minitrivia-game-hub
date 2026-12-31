import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { getDirectorProductionPreview } from "@/lib/director.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
export function DirectorProduction() {
  const preview = useServerFn(getDirectorProductionPreview);
  const [week, setWeek] = useState("");
  const [expanded, setExpanded] = useState(false);
  const run = useMutation({ mutationFn: () => preview({ data: week ? { week } : {} }) });
  const result = run.data;
  return <div className="space-y-4">
    <Card>
      <CardHeader><CardTitle>Weekly production preview</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p>Deterministic, provisional planning only. No AI calls, database writes or public publishing.</p>
        <p>Existing game rules are the reference; world and difficulty progression are unresolved.</p>
        <p>Proposed schedule: Saturdays at 06:00 Europe/Berlin; no scheduled job is active.</p>
        <label className="block text-sm" htmlFor="director-week">Monday (optional; next Monday by default)</label>
        <input id="director-week" type="date" value={week} onChange={event=>setWeek(event.target.value)} className="rounded border bg-background p-2" />
        <Button className="ml-2" disabled={run.isPending} onClick={()=>run.mutate()}>{run.isPending?"Planning…":"Build preview"}</Button>
        {run.isError&&<p role="alert">Preview failed. Choose an upcoming Monday and check administrator access.</p>}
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
