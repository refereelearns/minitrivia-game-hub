import {useCallback,useEffect,useRef,useState} from "react";
import {today} from "./daily";
import {roundMs,type SynonymChallenge,type SynonymDay} from "./v2-contract";
import {advanceV2Run,beginV2Run,finishV2Round,readV2Run,totalV2Score,v2Key,type SynonymsRunV2} from "./v2-run";
import "./game.css";
type Action="start"|"next"|"submit"|"timeout";
const rarityClass=(rarity:string)=>"syn-category-"+rarity.toLowerCase();
function AnswerList({challenge}:{challenge:SynonymChallenge}){
 const [search,setSearch]=useState("");
 const tiers=[100,75,50,25,10];
 return <details className="syn-answer-list">
  <summary>View all accepted answers and scores</summary>
  <div className="syn-answer-search"><label htmlFor="syn-v2-search">Search answer list</label>
   <div className="syn-search-entry"><input id="syn-v2-search" value={search} onChange={e=>setSearch(e.target.value)} autoComplete="off"/></div>
  </div>
  {tiers.map(points=>{
   const terms=challenge.answers.filter(a=>a.points===points);if(!terms.length)return null;
   const rarity=terms[0]!.rarity;
   return <section key={points} className={rarityClass(rarity)}><h3><span className="syn-rarity-label">{rarity}</span> · {points} pts</h3>
    <ul>{[...terms].sort((a,b)=>a.term.localeCompare(b.term)).map(a=><li key={a.term} className={search.trim()&&[a.term,...a.aliases].some(w=>w.includes(search.toLowerCase().trim()))?"syn-answer-highlight":undefined}>{a.term}{a.aliases.length?" ("+a.aliases.join(", ")+")":""}</li>)}</ul>
   </section>;
  })}
 </details>;
}
export function SynonymsV2({day,challenges,practice=false}:{day:string;challenges:SynonymDay;practice?:boolean}){
 const [run,setRun]=useState<SynonymsRunV2|null>(null),[loaded,setLoaded]=useState(practice),[error,setError]=useState(false),[input,setInput]=useState(""),[now,setNow]=useState(Date.now);
 const pending=useRef(false),inputRef=useRef<HTMLInputElement>(null),practiceRun=useRef<SynonymsRunV2|null>(null);
 const sync=useCallback(()=>{
  if(practice)return;
  try{setRun(readV2Run(day));setLoaded(true);setError(false);setNow(Date.now());}catch{setError(true);}
 },[day,practice]);
 useEffect(()=>{
  sync();if(practice)return;
  const onStorage=(e:StorageEvent)=>{if(e.key===v2Key(day)||e.key===null){setInput("");sync();}};
  window.addEventListener("storage",onStorage);window.addEventListener("focus",sync);
  return()=>{window.removeEventListener("storage",onStorage);window.removeEventListener("focus",sync);};
 },[day,practice,sync]);
 const move=useCallback(async(action:Action,value="")=>{
  if(pending.current||(!practice&&today()!==day))return;
  pending.current=true;
  const apply=()=>{
   const stored=practice?practiceRun.current:readV2Run(day);
   // Ignore stale events and prevent two tabs from advancing or answering one round twice.
   if(stored?.startedAt!==run?.startedAt||stored?.answers.length!==run?.answers.length){setRun(stored);return;}
   const at=Date.now();let next:SynonymsRunV2;
   if(action==="start"&&!stored)next=beginV2Run(day,challenges,at);
   else if(stored&&action==="next"&&stored.startedAt===null&&stored.answers.length<3)next=advanceV2Run(stored,at);
   else if(stored&&stored.startedAt!==null&&(action==="submit"||action==="timeout")){
    if(action==="timeout"&&at-stored.startedAt<roundMs)return;
    next=finishV2Round(stored,action==="timeout"?"":value,at);
   }else return;
   if(practice)practiceRun.current=next;else localStorage.setItem(v2Key(day),JSON.stringify(next));
   setRun(next);setInput("");setNow(at);setError(false);
  };
  try{if(!practice&&navigator.locks)await navigator.locks.request(v2Key(day),apply);else apply();}
  catch{setError(true);}finally{pending.current=false;}
 },[challenges,day,practice,run]);
 useEffect(()=>{
  if(!run||run.startedAt===null)return;
  const tick=()=>{const t=Date.now();setNow(t);if(t-run.startedAt!>=roundMs)void move("timeout");};
  tick();const timer=window.setInterval(tick,100);inputRef.current?.focus();return()=>window.clearInterval(timer);
 },[move,run]);
 if(error)return <p role="alert">Saved Synonyms data could not be read or written. {!practice&&<button onClick={sync}>Retry</button>}</p>;
 if(!loaded)return <p>Loading today’s challenge…</p>;
 if(!run)return <section className="syn-game"><p className="syn-date">{practice?"Private practice":"Daily challenge"} · {day}</p><h2>Synonyms</h2><p>Three familiar English words. One precise synonym per word. 30 seconds each.</p><button className="syn-action" onClick={()=>void move("start")}>Play today’s challenge →</button><small>Up to 330 points. Vocabulary first, speed second.</small></section>;
 const active=run.startedAt!==null,complete=run.answers.length===3,index=active?run.answers.length:run.answers.length-1,challenge=run.challenges[index]!;
 const last=run.answers[index],remaining=active?Math.max(0,roundMs-Math.max(0,now-run.startedAt!)):0;
 return <section className="syn-game">
  <p className="syn-date">{practice?"Private practice":"Daily challenge"} · {day} · Word {index+1} / 3</p>
  <div className="syn-v2-progress" aria-label="Round progress">{[0,1,2].map(i=><span key={i} className={i<=index?"current":""}/>)}</div>
  <div><h2>{challenge.word}</h2><small>{challenge.partOfSpeech}</small><p>{challenge.contextSentence}</p></div>
  {active?<><div className="syn-v2-clock" aria-label="Time remaining"><strong className="syn-countdown">{(remaining/1000).toFixed(1)} s</strong><progress value={remaining} max={roundMs}/></div>
   <form className="syn-form" onSubmit={e=>{e.preventDefault();if(input.trim())void move("submit",input);}}>
    <label htmlFor="syn-v2-answer">Your synonym</label><div className="syn-entry"><input ref={inputRef} id="syn-v2-answer" maxLength={60} autoComplete="off" autoCorrect="off" spellCheck={false} value={input} onChange={e=>setInput(e.target.value)}/><button type="submit" className="syn-action" disabled={!input.trim()||remaining===0}>Lock in answer</button></div>
    <small>One final answer. An unlisted or incorrect answer scores zero. No retry.</small>
   </form></>:last&&<>
    <div className="syn-result" role="status"><p className="syn-result-answer">{last.timedOut?"Time’s up":last.matched?<><strong className={"syn-rarity-text "+rarityClass(last.rarity!)}>{last.matched}</strong> · {last.rarity}</>:"Not in the approved answer list"}</p><strong className="syn-total">{last.basePoints+last.speedBonus} pts</strong><p>{last.basePoints} for vocabulary + {last.speedBonus} for speed</p></div>
    <AnswerList key={challenge.word} challenge={challenge}/>
    {complete?<><h3>Challenge complete</h3><strong className="syn-total">{totalV2Score(run)} / 330 pts</strong><div>{run.answers.map((a,i)=><p key={i}>{run.challenges[i]!.word}: {a.matched??(a.timedOut?"Timeout":a.input)} · {a.basePoints+a.speedBonus} pts</p>)}</div></>:<button className="syn-action" onClick={()=>void move("next")}>Next word →</button>}
   </>}
  <details className="syn-scoring"><summary>How scoring works</summary><p>Correct answers earn 10, 25, 50, 75 or 100 points based on the published rarity tier. Up to 10 speed points are added only for accepted answers. Unknown answers and timeouts earn zero.</p><p>Lexical data: <a href="https://en.wiktionary.org/" target="_blank" rel="noreferrer">Wiktionary contributors</a>, <a href="https://wordnet.princeton.edu/" target="_blank" rel="noreferrer">Princeton WordNet 3.0</a> and <a href="https://github.com/rspeer/wordfreq" target="_blank" rel="noreferrer">wordfreq 3.1.1</a>. Editorial selection and scoring adapted for Minitrivia; derived lexical data under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. <a href="https://github.com/refereelearns/minitrivia-game-hub/blob/main/docs/SYNONYMS_V2.md" target="_blank" rel="noreferrer">Sources and notices</a>.</p></details>
 </section>;
}
