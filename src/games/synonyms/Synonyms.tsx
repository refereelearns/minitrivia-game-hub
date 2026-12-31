import {useEffect,useState} from "react";
import {today,isRun,isLegacyUnscoredRun} from "./daily";
import {readV2Run} from "./v2-run";
import {loadSynonymsDaily} from "./content";
import {SynonymsV1} from "./SynonymsV1";
import {SynonymsV2} from "./SynonymsV2";
import type {SynonymDay} from "./v2-contract";
type ContentState={day:string;status:"LOADING"|"ERROR"|"LEGACY"}|{day:string;status:"V2";challenges:SynonymDay};
export function Synonyms(){
 const [day,setDay]=useState(()=>today()),[retry,setRetry]=useState(0);
 const [state,setState]=useState<ContentState>({day,status:"LOADING"});
 useEffect(()=>{
  const sync=()=>setDay(today());const timer=window.setInterval(sync,1000);
  window.addEventListener("focus",sync);return()=>{window.clearInterval(timer);window.removeEventListener("focus",sync);};
 },[]);
 useEffect(()=>{
  let active=true;setState({day,status:"LOADING"});
  const resolve=async()=>{
   try{
    // A resumed round never depends on a fresh delivery response.
    const saved=readV2Run(day);
    if(saved){if(active)setState({day,status:"V2",challenges:saved.challenges});return;}
    const raw=localStorage.getItem("minitrivia:synonyms:v1:"+day);
    if(raw){try{const old=JSON.parse(raw);if(isRun(old,day)&&!isLegacyUnscoredRun(old,day)){
      if(active)setState({day,status:"LEGACY"});return;
    }}catch{/* Let the legacy component handle corrupt legacy state. */}}
    const content=await loadSynonymsDaily(day);
    if(active)setState(content?{day,status:"V2",challenges:content}:{day,status:"LEGACY"});
   }catch{if(active)setState({day,status:"ERROR"});}
  };void resolve();return()=>{active=false;};
 },[day,retry]);
 if(state.day!==day||state.status==="LOADING")return <p>Loading today’s challenge…</p>;
 if(state.status==="ERROR")return <p role="alert">Today’s challenge is temporarily unavailable. <button onClick={()=>setRetry(x=>x+1)}>Retry</button></p>;
 if(state.status==="V2")return <SynonymsV2 key={day} day={day} challenges={state.challenges}/>;
 return <SynonymsV1 key={day}/>;
}
