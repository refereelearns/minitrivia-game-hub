import { questionsFor as legacyMath, questionsPerRun as mathCount } from "../../games/math-decide/daily";
import { type Question } from "../../games/math-decide/questions";
import { challenges, type Challenge } from "../../games/synonyms/questions";
import { challengeFor, normalizeAnswer } from "../../games/synonyms/daily";
import { questionBank, type EstimateQuestion } from "../../games/olympus-estimates/questions";
import { questionsFor as legacyEstimates, questionsPerRun as estimatesCount } from "../../games/olympus-estimates/daily";
import { words, type WordEntry } from "../../games/guess-language/questions";
import { areasByLanguage } from "../../games/guess-language/regions";
import { questionsFor as legacyLanguage } from "../../games/guess-language/daily";
import { artworks, type Artwork } from "../../games/art-auction/artworks";
import { getDailyArtworks } from "../../games/art-auction/daily";
import { makeMathCandidate, mathFingerprint, validateMath } from "./math";
import type { Candidate, GameAdapter } from "./types";
const norm = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const https = (value: string) => { try { return new URL(value).protocol === "https:"; } catch { return false; } };
function bankCandidate(gameId: string, id: string, pattern: string, topic: string, fingerprint: string, source: string, payload: unknown): Candidate {
  return {gameId,id,pattern,topic,fingerprint,difficulty:null,evidence:"EXISTING_BANK_UNVERIFIED",source,payload};
}
function synonym(c: Challenge): Candidate {
  return bankCandidate("synonyms", "syn:"+norm(c.word),"word-association",norm(c.word),
    norm(c.word),"src/games/synonyms/questions.ts",c);
}
function estimate(q: EstimateQuestion): Candidate {
  return bankCandidate("estimate-the-summit", "estimate:"+q.id,q.category,q.category,
    norm(q.prompt),"src/games/olympus-estimates/questions.ts",q);
}
function language(w: WordEntry): Candidate {
  return bankCandidate("guess-the-language", "lang:"+JSON.stringify([norm(w.language),norm(w.word)]),
    norm(w.language),norm(w.language),norm(w.word),"src/games/guess-language/questions.ts",
    {...w,countryIds:areasByLanguage[w.language] ?? []});
}
function art(a: Artwork): Candidate {
  const key=JSON.stringify([norm(a.artist),norm(a.title),norm(a.date)]);
  return bankCandidate("art-auction","art:"+key,norm(a.artist),norm(a.artist),key,
    "src/games/art-auction/artworks.ts",a);
}
function legacyMathCandidate(q: Question): Candidate {
  return {gameId:"math-decide",id:"legacy:"+mathFingerprint(q),fingerprint:mathFingerprint(q),
    pattern:"legacy-unclassified",topic:"legacy-unclassified",difficulty:null,evidence:"EXISTING_BANK_UNVERIFIED",
    source:"src/games/math-decide/daily.ts",payload:q};
}
function fromBank<T>(gameId: string, dailyCount: number, bank: readonly T[], convert: (item:T)=>Candidate,
  check:(item:T)=>boolean, legacy:(day:string)=>Candidate[], uniqueTopicsPerDay=false, neverRepeat=false): GameAdapter {
  const index = new Map<string,{item:T;candidate:Candidate}>();
  for (const item of bank) { const candidate=convert(item); if(!index.has(candidate.id)) index.set(candidate.id,{item,candidate}); }
  return {gameId,dailyCount,uniqueTopicsPerDay,maxPatternPerDay:dailyCount,neverRepeat,
    pool:()=>[...index.values()].map(({item})=>convert(item)),
    validate(candidate) {
      const original=index.get(candidate.id);
      if(!original || JSON.stringify(convert(original.item))!==JSON.stringify(candidate))
        return ["Candidate is not an unchanged bank entry"];
      return check(original.item) ? [] : ["Bank entry failed structural validation"];
    },legacy};
}
const adapters: GameAdapter[]=[
  {gameId:"math-decide",dailyCount:mathCount,uniqueTopicsPerDay:false,maxPatternPerDay:2,balanceSides:true,
    pool:week=>Array.from({length:320},(_,i)=>makeMathCandidate(week,i)),
    validate:validateMath,legacy:day=>legacyMath(day).map(legacyMathCandidate)},
  fromBank("synonyms",1,challenges,synonym,c=>{
    const all=c.answers.flatMap(t=>t.terms.map(normalizeAnswer));
    const expected: Record<number,number>={10:7,15:40,25:80,50:40,75:30,100:3};
    return !!c.word.trim() && !!c.prompt.trim() && all.every(Boolean) && new Set(all).size===all.length &&
      Object.entries(expected).every(([points,count])=>c.answers.filter(t=>t.points===Number(points)).flatMap(t=>t.terms).length===count) &&
      c.answers.every(t=>Object.hasOwn(expected,t.points));
  },day=>[synonym(challengeFor(day))]),
  fromBank("estimate-the-summit",estimatesCount,questionBank,estimate,q=>
    Number.isFinite(q.answer) && q.answer>0 && !!q.unit && !!q.explanation && !!q.sourceName && https(q.sourceUrl),
    day=>legacyEstimates(day).map(estimate),true),
  fromBank("guess-the-language",10,words,language,w=>!!w.word.trim() && !!w.meaning.trim() &&
    !!w.explanation.trim() && !!areasByLanguage[w.language]?.length,
    day=>legacyLanguage(day).map(language)),
  fromBank("art-auction",2,artworks,art,a=>!!a.title && !!a.artist && !!a.date && https(a.image) &&
    https(a.imageSource) && !!a.imageCredit && https(a.saleSource) && !!a.saleNote &&
    a.questions.length===3 && a.questions[0].type==="choice" && a.questions[1].type==="year" && a.questions[2].type==="price" &&
    a.questions.every(q=>!!q.prompt && !!q.explanation && Number.isFinite(q.answer) &&
      (q.type==="choice" ? Number.isInteger(q.answer) && q.answer>=0 && q.answer<q.choices.length && q.points===100 :
        q.answer>0 && q.points===(q.type==="year"?150:250))),
    day=>(getDailyArtworks(new Date(day+"T00:00:00Z"))??[]).map(art),false,true),
];
/** Match the authoritative catalog rather than creating a second list of games. */
export function adaptersFor(gameIds: readonly string[]): GameAdapter[] {
  const known=new Map(adapters.map(a=>[a.gameId,a]));
  return gameIds.map(id=>{ const adapter=known.get(id); if(!adapter) throw new Error("No production adapter for "+id); return adapter; });
}
