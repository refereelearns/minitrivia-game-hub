/** No identifiers or raw player events. Inputs are externally verified aggregate batches only. */
export interface AggregateSample {
  gameId: string; attempted: number; correct: number; completed: number; totalElapsedMs: number;
}
export interface AggregateInsight {
  gameId: string; attempted: number; accuracy: number; completion: number; meanElapsedMs: number;
}
export function aggregateInsights(samples:readonly AggregateSample[],minimum=20):AggregateInsight[]{
  if(!Number.isInteger(minimum)||minimum<20)throw new Error("Minimum group size must be at least 20");
  const totals=new Map<string,AggregateSample>();
  for(const row of samples){
    if(!row.gameId || ![row.attempted,row.correct,row.completed,row.totalElapsedMs].every(n=>Number.isSafeInteger(n)&&n>=0)||
      row.correct>row.attempted||row.completed>row.attempted||(!row.attempted&&row.totalElapsedMs))throw new Error("Invalid aggregate");
    const previous=totals.get(row.gameId)??{gameId:row.gameId,attempted:0,correct:0,completed:0,totalElapsedMs:0};
    const sum={gameId:row.gameId,attempted:previous.attempted+row.attempted,correct:previous.correct+row.correct,
      completed:previous.completed+row.completed,totalElapsedMs:previous.totalElapsedMs+row.totalElapsedMs};
    if(!Object.values(sum).slice(1).every(Number.isSafeInteger))throw new Error("Aggregate overflow");
    totals.set(row.gameId,sum);
  }
  return [...totals.values()].filter(r=>r.attempted>=minimum).map(r=>({gameId:r.gameId,attempted:r.attempted,
    accuracy:r.correct/r.attempted,completion:r.completed/r.attempted,meanElapsedMs:r.totalElapsedMs/r.attempted}));
}
/** Conservative suggestion, not an automatic policy change. */
export function difficultyRecommendation(insight:AggregateInsight):"REVIEW_EASIER"|"REVIEW_HARDER"|"KEEP" {
  return insight.accuracy<0.35?"REVIEW_EASIER":insight.accuracy>0.85?"REVIEW_HARDER":"KEEP";
}
