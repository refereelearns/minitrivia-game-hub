import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {questionsFor} from "@/games/math-decide/daily";
import {addDays,dayNumber,requireMonday} from "./calendar";
import {checkMathV1Rules,mathV1Fingerprint,planMathV1} from "./math-v1";
export async function previewMathV1(client:SupabaseClient<Database>,week:string){
 requireMonday(week);
 const {data,error}=await client.from("game_director_rule_versions")
   .select("version,status,rules").eq("game_id","math-decide").order("version",{ascending:false}).limit(1).maybeSingle();
 if(error)throw new Error("Unable to read latest Math Decide draft.");
 if(!data)throw new Error("Import the Math Decide v1 rule draft first.");
 const rules=checkMathV1Rules(data.rules);
 const first="2026-11-27",span=dayNumber(week)-dayNumber(first);
 if(span<0||span>3660)throw new Error("Preview date exceeds reconstructed history window.");
 const history:string[]=[];
 for(let i=0;i<span;i++)for(const q of questionsFor(addDays(first,i)))history.push(mathV1Fingerprint(q.labels));
 for(const example of Object.values(rules.families)){
   const labels=example.split(" vs ");
   if(labels.length===2)history.push(mathV1Fingerprint(labels));
 }
 return {...planMathV1(week,data.rules,history),ruleVersion:data.version,ruleStatus:data.status,
   excludedFingerprints:new Set(history).size,aiRequests:0,publicationEnabled:false,
   limitations:["Provisional difficulty levels, not calibrated player data.",
    "Exact typed comparison and canonical recomputation are checked; human readability and shortcut review still required.",
    "No persistent publication or planned-content ledger; semantic near-repeat checks remain incomplete.",
    "Supported v1 numeric fields are enforced; free-text descriptions are not executable.",
    "Weekly family/template caps include reserves; daily difficulty and answer-side quotas apply to 70 main tasks."]};
}
