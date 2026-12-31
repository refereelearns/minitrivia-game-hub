import { z } from "zod";
import { addDays, requireMonday } from "./calendar";

/** Versioned, typed templates. No model calls, eval, or arbitrary expression strings. */
type R = { kind:"r"; n:number; d:number };
type Metric = R | {kind:"root"; n:number; degree:2|3} | {kind:"log"; base:number; n:number};
const r=(n:number,d=1):R=>{
  if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d<=0)throw new Error("Unsafe rational");
  return {kind:"r",n,d};
};
const root=(n:number,degree:2|3):Metric=>({kind:"root",n,degree});
const log=(base:number,n:number):Metric=>({kind:"log",base,n});
const sign=(n:bigint)=>n>0n?1:n<0n?-1:0;
function compare(a:Metric,b:Metric):number{
  if(a.kind==="r"&&b.kind==="r")return sign(BigInt(a.n)*BigInt(b.d)-BigInt(b.n)*BigInt(a.d));
  if(a.kind==="root"&&b.kind==="r"){
    if(a.n<0||b.n<0)throw new Error("Unsupported root domain");
    return sign(BigInt(a.n)*BigInt(b.d)**BigInt(a.degree)-BigInt(b.n)**BigInt(a.degree));
  }
  if(a.kind==="log"&&b.kind==="r"){
    if(a.base<2||a.n<1||b.d!==1||b.n<0||b.n>20)throw new Error("Unsupported logarithm domain");
    return sign(BigInt(a.n)-BigInt(a.base)**BigInt(b.n));
  }
  if(a.kind==="log"&&b.kind==="log"&&a.n===b.n&&a.n>1&&a.base>1&&b.base>1)
    return Math.sign(b.base-a.base);
  if(a.kind==="r"&&b.kind!=="r")return -compare(b,a);
  throw new Error("No exact comparator");
}
function numeric(m:Metric):number{
  return m.kind==="r"?m.n/m.d:m.kind==="root"?m.n**(1/m.degree):Math.log(m.n)/Math.log(m.base);
}
function display(m:Metric):string{
  return m.kind==="r"?(m.n%m.d===0?String(m.n/m.d):m.n+"/"+m.d):m.kind==="root"?
    (m.degree===2?"√":"∛")+m.n:"log_"+m.base+"("+m.n+")";
}
type Spec = {prompt:string;labels:[string,string];metrics:[Metric,Metric];hint:string};
const spec=(prompt:string,a:string,x:Metric,b:string,y:Metric,hint:string):Spec=>({prompt,labels:[a,b],metrics:[x,y],hint});
const nPrompt="Which number is larger?";
const pPrompt="Which amount is larger?";
const fracPrompt="Which fraction is larger?";
const powPrompt="Which power is larger?";
type Template = {family:string;id:string;difficulty:number;make:(n:number,m:number)=>Spec};
const t=(family:string,variant:string,difficulty:number,make:Template["make"]):Template=>({family,id:family+":"+variant,difficulty,make});
const sq=(n:number)=>n*n;
const smallerAngle=(h:number,m:number)=>{
  const d=Math.abs(60*(h%12)-11*m);
  const x=d%720;return r(Math.min(x,720-x),2);
};
const diceWays=(sum:number)=>6-Math.abs(7-sum);
const choose2=(n:number)=>n*(n-1)/2;
const choose3=(n:number)=>n*(n-1)*(n-2)/6;
const templates:Template[]=[
 t("mental-arithmetic","compensation",2,(n,m)=>spec(nPrompt,(n*10-1)+" × "+m,r((n*10-1)*m),n*10+" × "+m+" − "+(m+1),r(n*10*m-m-1),"Use the round multiple and subtract.")),
 t("mental-arithmetic","distributive",3,(n,m)=>spec(nPrompt,n+" × "+(m+2)+" + "+n,r(n*(m+2)+n),(n+1)+" × "+(m+2),r((n+1)*(m+2)),"Factor the shared product.")),
 t("order-of-operations","priority",1,(n,m)=>spec(nPrompt,n+" + "+m+" × 2",r(n+2*m),"("+n+" + "+m+") × 2",r(2*(n+m)),"Multiplication precedes addition.")),
 t("order-of-operations","nested",2,(n,m)=>spec(nPrompt,"("+n+" − 2) × "+m,r((n-2)*m),n+" × "+m+" − "+(2*m+1),r(n*m-2*m-1),"Expand the parentheses.")),
 t("signed-numbers","negative-sums",1,(n,m)=>spec(nPrompt,"−"+(n+2)+" + "+m,r(-n-2+m),"−"+(n+1)+" + "+m,r(-n-1+m),"Compare distances from zero.")),
 t("signed-numbers","negative-product",2,(n,m)=>spec(nPrompt,"(−"+m+") × (−"+n+")",r(n*m),"−"+m+" × "+n,r(-m*n),"Two negative factors give a positive product.")),
 t("fractions","complement",2,(n,m)=>spec(fracPrompt,(n-m)+"/"+n,r(n-m,n),(n+2-m)+"/"+(n+2),r(n+2-m,n+2),"Compare the missing fractions.")),
 t("fractions","cross-product",3,(n,m)=>spec(fracPrompt,m+"/"+n,r(m,n),(m+2)+"/"+(n+3),r(m+2,n+3),"Cross-multiply positive denominators.")),
 t("decimals","place-value",1,(n,m)=>spec(nPrompt,"0."+n,r(n,100),"0."+(10*n-m),r(10*n-m,1000),"Align the decimal places.")),
 t("decimals","difference",2,(n,m)=>spec(nPrompt,(n/10).toFixed(1)+" − 0.09",r(10*n-9,100),(n/10-0.1).toFixed(1),r(n-1,10),"Nine hundredths is less than one tenth.")),
 t("percentages","different-bases",2,(n,m)=>spec(pPrompt,"25% of "+4*n,r(n),"50% of "+(2*n+m),r(2*n+m,2),"Quarter one amount and halve the other.")),
 t("percentages","small-change",3,(n,m)=>spec(pPrompt,m+"% of "+(100+n),r(m*(100+n),100),(m+1)+"% of 100",r(m+1),"Compare the extra percentage point with the extra base.")),
 t("reverse-percentages","original-price",3,(n,m)=>spec("Which original price was higher?","$"+(4*n)+" after 20% off",r(5*n),"$"+(3*n+m)+" after 25% off",r(4*(3*n+m),3),"Divide each sale price by its retained fraction.")),
 t("reverse-percentages","before-increase",4,(n,m)=>spec("Which starting amount was larger?",(6*n)+" after +20%",r(5*n),(5*n+m)+" after +25%",r(4*(5*n+m),5),"Undo the increase by dividing, not subtracting.")),
 t("successive-discounts","two-vs-one",3,(n,m)=>{const a=5*m,b=5+5*(n%5);return spec("Which discount saves more? ",a+"% then "+b+"%",r(100*(a+b)-a*b,100),Math.ceil(a+b-a*b/100+0.5)+"% once",r(Math.ceil(a+b-a*b/100+0.5)),"Multiply retained price fractions.");}),
 t("successive-discounts","two-pairs",4,(n,m)=>{const a=5*m,b=5+5*(n%5);return spec("Which discount saves more?",a+"% then "+b+"%",r(100*(a+b)-a*b,100),(a+5)+"% then "+(b-5)+"%",r(100*(a+b)-(a+5)*(b-5),100),"The sum of percentages is equal; compare their products.");}),
 t("compound-growth","two-vs-single",3,(n,m)=>{const a=2*m;return spec("Which increase is larger?",a+"% twice",r(200*a+a*a,100),(2*a+n%3+1)+"% once",r(2*a+n%3+1),"Include growth on the first increase.");}),
 t("compound-growth","increase-decrease",4,(n,m)=>{const a=5*m;return spec("Which final value is larger (start = "+(100+n)+")?","+"+a+"%, then −"+a+"%",r((100+n)*(10000-a*a),10000),"−"+(m+1)+"% once",r((100+n)*(99-m),100),"Equal percentage gains and losses multiply.");}),
 t("ratios","shared-part",2,(n,m)=>spec("Which ratio is larger?",n+":"+m,r(n,m),(n+1)+":"+(m+1),r(n+1,m+1),"Compare the quotients, not the sums.")),
 t("ratios","scaled",3,(n,m)=>spec("Which ratio is larger?",(2*n)+":"+(2*m+1),r(2*n,2*m+1),(n+1)+":"+(m+1),r(n+1,m+1),"Cross-multiply or simplify.")),
 t("unit-conversion","length",1,(n,m)=>spec("Which length is greater?",(n/10).toFixed(1)+" km",r(100*n),(100*n+10*m)+" m",r(100*n+10*m),"Convert kilometres into metres.")),
 t("unit-conversion","time",2,(n,m)=>spec("Which duration is longer?",n+" min "+m+" s",r(60*n+m),(n-1)+" min 59 s",r(60*(n-1)+59),"Convert both durations into seconds.")),
 t("average-speed","equal-distance",3,(n,m)=>{const a=10*m,b=10*(m+2);return spec("Which average speed is higher? Equal-distance legs.",""+a+" and "+b+" km/h",r(2*a*b,a+b),10*(m+1)+" km/h constant",r(10*(m+1)),"Equal distances use the harmonic mean.");}),
 t("average-speed","equal-time-vs-distance",4,(n,m)=>{const a=10*m,b=10*(m+2);return spec("Which average speed is higher?",""+a+"/"+b+" km/h, equal time",r(a+b,2),(a+10)+"/"+(b+10)+" km/h, equal distance",r(2*(a+10)*(b+10),a+b+20),"Equal time uses arithmetic mean; equal distance uses harmonic mean.");}),
 t("weighted-average","two-weights",3,(n,m)=>spec("Which mean is higher?",n+" (×2), "+m+" (×1)",r(2*n+m,3),n+" and "+(m+3)+" (equal)",r(n+m+3,2),"Divide the weighted sum by total weight.")),
 t("weighted-average","combined-groups",4,(n,m)=>spec("Which overall mean is higher?","2 at "+n+", 3 at "+m,r(2*n+3*m,5),"3 at "+(n-2)+", 2 at "+(m+1),r(3*(n-2)+2*(m+1),5),"Combine the group totals.")),
 t("linear-equations","one-variable",2,(n,m)=>spec("Which solution is larger?","2x + "+m+" = "+(2*n+m),r(n),"3y − "+m+" = "+(3*n-m+3),r(n+1),"Isolate each unknown.")),
 t("linear-equations","two-sided",3,(n,m)=>spec("Which solution is larger?","3x + "+m+" = x + "+(2*n+m),r(n),"4y + "+m+" = y + "+(3*n+m-1),r(3*n-1,3),"Collect the unknowns on one side.")),
 t("powers","same-base",3,(n,m)=>spec(powPrompt,"2^"+(m+5),r(2**(m+5)),"4^"+Math.floor((m+6)/2),r(4**Math.floor((m+6)/2)),"Rewrite 4 as 2 squared.")),
 t("powers","common-exponent",4,(n,m)=>{const k=2+(n%3);return spec(powPrompt,"2^"+(3*k),r(2**(3*k)),"3^"+(2*k),r(3**(2*k)),"Take the common positive kth root: compare 8 and 9.");}),
 t("roots","square-threshold",2,(n,m)=>spec(nPrompt,"√"+(sq(m+2)+n%5+1),root(sq(m+2)+n%5+1,2),String(m+2),r(m+2),"Square the positive integer to compare.")),
 t("roots","cube-threshold",3,(n,m)=>spec(nPrompt,"∛"+((m+1)**3-1),root((m+1)**3-1,3),String(m+1),r(m+1),"Cube the positive integer to compare.")),
 t("logarithms","integer-threshold",4,(n,m)=>{const b=2+(m%3),k=2+(n%3);return spec(nPrompt,"log_"+b+"("+(b**k-1)+")",log(b,b**k-1),String(k),r(k),"Compare the argument to the base raised to the integer threshold.");}),
 t("logarithms","same-argument",5,(n,m)=>spec(nPrompt,"log_2("+n+")",log(2,n),"log_"+(m+2)+"("+n+")",log(m+2,n),"For a fixed argument above 1, a smaller base above 1 gives a larger log.")),
 t("difference-of-squares","center-product",3,(n,m)=>spec(nPrompt,(n-m)+" × "+(n+m),r((n-m)*(n+m)),n+"²",r(n*n),"Use (a−b)(a+b)=a²−b².")),
 t("difference-of-squares","offset-square",4,(n,m)=>spec(nPrompt,(n-2)+" × "+(n+2),r(n*n-4),n+"² − "+(m+3),r(n*n-m-3),"Both are the same square minus a small number.")),
 t("arithmetic-series","consecutive",3,(n,m)=>spec("Which sum is larger?","1 + … + "+n,r(n*(n+1),2),String(n*(n+1)/2+m),r(n*(n+1)/2+m),"Pair first and last terms.")),
 t("arithmetic-series","odd-sum",4,(n,m)=>spec("Which sum is larger?","First "+m+" positive odd numbers",r(m*m),(m-1)+"² + "+(2*m),r((m-1)**2+2*m),"The sum of the first k odd integers is k².")),
 t("area-perimeter","triangle-area",2,(n,m)=>spec("Which shape has larger area?","Triangle b="+n+", h="+2*m,r(n*m),"Rectangle "+(n-1)+" × "+(m+1),r((n-1)*(m+1)),"Triangle area is half base times height.")),
 t("area-perimeter","perimeter",3,(n,m)=>spec("Which shape has longer perimeter?","Square side "+m,r(4*m),"Rectangle "+(m-1)+" × "+(m+2),r(2*(2*m+1)),"Add all side lengths.")),
 t("volume","cube-cuboid",2,(n,m)=>spec("Which volume is larger?","Cube side "+m,r(m**3),"Box "+(m-1)+"×"+m+"×"+(m+1),r((m-1)*m*(m+1)),"Factor out the shared side length.")),
 t("volume","scale",3,(n,m)=>spec("Which volume is larger?","Cube side "+(m+1),r((m+1)**3),"Two cubes side "+m,r(2*m**3),"Volume scales with the cube of side length.")),
 t("clock-angles","hour-offset",4,(n,m)=>{const h=1+(m%5),j=h+1+(n%4);return spec("Which smaller clock-hand angle is larger?",h+":"+String(5*h).padStart(2,"0"),smallerAngle(h,5*h),j+":"+String(5*j).padStart(2,"0"),smallerAngle(j,5*j),"The hour hand moves half a degree per minute.");}),
 t("clock-angles","half-hour",5,(n,m)=>{const h=1+(m%4),j=7+(n%4);return spec("Which smaller clock-hand angle is larger?",h+":30",smallerAngle(h,30),j+":00",smallerAngle(j,0),"Compare minute-hand angle and moving hour-hand angle, taking the smaller arc.");}),
 t("probability","two-dice-sums",4,(n,m)=>{const a=3+(n%3),b=7+(m%4);return spec("Which sum is more likely? Two fair independent six-sided dice.",String(a),r(diceWays(a),36),String(b),r(diceWays(b),36),"Count ordered pairs out of 36.");}),
 t("probability","at-least-one",5,(n,m)=>{const a=1+(n%3);return spec("Which event is more likely? Fair independent six-sided dice.","At least one "+a+" in two rolls",r(11,36),"A roll of "+a+" or "+(a+1),r(2,6),"Use the complement: 1−(5/6)².");}),
 t("combinatorics","pairs-vs-triples",4,(n,m)=>spec("Which selection has more possibilities?","Choose 2 of "+(m+4),r(choose2(m+4)),"Choose 3 of "+(m+2),r(choose3(m+2)),"Use unordered combinations, not permutations.")),
 t("combinatorics","ordered-vs-unordered",5,(n,m)=>spec("Which selection has more possibilities?","Ordered 2 of "+m+", no repeats",r(m*(m-1)),"Unordered 2 of "+(m+2),r(choose2(m+2)),"Ordered pairs count both orders; combinations count each once.")),
 t("expected-value","one-prize",3,(n,m)=>spec("Which expected payout is higher? Otherwise $0.","50% chance of $"+2*m,r(m),"25% chance of $"+(4*m+2),r(4*m+2,4),"Multiply each prize by its probability.")),
 t("expected-value","two-prizes",4,(n,m)=>spec("Which expected payout is higher?","50% $"+n+", 50% $"+m,r(n+m,2),"25% $"+(2*n)+", 75% $"+m,r(2*n+3*m,4),"Add the probability-weighted payouts.")),
];
export const mathV1Families=[...new Set(templates.map(x=>x.family))];
const powerGroup=new Set(["powers","roots","logarithms","difference-of-squares"]);
const targets=[1,2,2,2,3,3,3,4,4,5];
const rulesSchema=z.object({
 version:z.literal("math-decide-v1"),
 gameplay:z.object({language:z.literal("en"),dailyQuestions:z.literal(10),timeMs:z.literal(10000),correctBasePoints:z.literal(75),maxSpeedBonus:z.literal(25),wrongOrTimeoutPoints:z.literal(0),maxDailyScore:z.literal(1000)}),
 families:z.record(z.string(),z.string()),
 diversity:z.object({minFamiliesPerDay:z.literal(7),maxSameFamilyPerDay:z.literal(2),minFamiliesPerWeek:z.literal(14),maxSameFamilyPerWeek:z.literal(7),maxPowerRootLogSquareGroupPerDay:z.literal(2),maxSameTemplatePerDay:z.literal(1),maxSameTemplatePer7Days:z.literal(2),nearRepeatCooldownDays:z.literal(30)}),
 difficulty:z.object({dailyTargets:z.array(z.number().int()).length(10)}),
 weekly:z.object({timezone:z.literal("Europe/Berlin"),mainQuestions:z.literal(70),reserveQuestions:z.literal(10),correctSideBalance:z.literal("4-6 left winners per day; 33-37 per week; max 3 identical winning sides in a row within a run.")})
});
export function checkMathV1Rules(raw:unknown){
 const rules=rulesSchema.parse(raw);
 if(Object.keys(rules.families).sort().join("|")!==[...mathV1Families].sort().join("|") ||
   rules.difficulty.dailyTargets.join(",")!==targets.join(","))throw new Error("Unsupported Math Decide v1 rule configuration");
 return rules;
}
const normalize=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/\s+/g,"").replace(/−/g,"-").replace(/×/g,"*");
export const mathV1Fingerprint=(labels:readonly string[])=>JSON.stringify(labels.map(normalize).sort());
function hash(s:string){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export type MathDraftItem={id:string;family:string;templateId:string;difficulty:number;prompt:string;labels:[string,string];values:[number,number];winner:0|1;solution:string;fingerprint:string};
function candidate(template:Template,seed:string,serial:number,side:0|1):MathDraftItem|null{
 const h=hash(seed+":"+template.id+":"+serial),n=11+h%39,m=2+(h>>>10)%8;
 try{
  const s=template.make(n,m),order=compare(s.metrics[0],s.metrics[1]);
  if(order===0)return null;
  const nums=s.metrics.map(numeric) as [number,number];
  if(!nums.every(Number.isFinite)||Math.sign(nums[0]-nums[1])!==order)return null;
  const actual=order>0?0:1,swap=actual!==side;
  const labels:[string,string]=swap?[s.labels[1],s.labels[0]]:s.labels;
  const values:[number,number]=swap?[nums[1],nums[0]]:nums;
  return {id:seed+":"+template.id+":"+serial,family:template.family,templateId:template.id,difficulty:template.difficulty,
    prompt:s.prompt.trim(),labels,values,winner:side,
    solution:s.hint+" "+s.labels[0]+" = "+display(s.metrics[0])+"; "+s.labels[1]+" = "+display(s.metrics[1])+". "+s.labels[actual]+" is larger.",
    fingerprint:mathV1Fingerprint(labels)};
 }catch{return null;}
}
export function generateMathV1Candidate(templateId:string,seed:string,serial:number,side:0|1){
 const template=templates.find(t=>t.id===templateId);
 if(!template||!Number.isInteger(serial)||serial<0||serial>4096)throw new Error("Unknown template or serial");
 return candidate(template,seed,serial,side);
}
export const mathV1TemplateIds=templates.map(t=>t.id);
export type MathDraftPlan={week:string;status:"DRAFT"|"BLOCKED";days:{day:string;items:MathDraftItem[]}[];reserves:MathDraftItem[];issues:string[];historyBasis:string};
const count=(items:MathDraftItem[],key:"family"|"templateId",value:string)=>items.filter(q=>q[key]===value).length;
export function validateMathV1Plan(plan:MathDraftPlan,excluded:ReadonlySet<string>):string[]{
 const issues:string[]=[],main=plan.days.flatMap(d=>d.items),all=[...main,...plan.reserves];
 if(plan.days.length!==7||main.length!==70||plan.reserves.length!==10)issues.push("Wrong task or reserve count");
 if(new Set(main.map(x=>x.family)).size<14)issues.push("Insufficient weekly family diversity");
 const seen=new Set(excluded);
 for(const q of all){
  if(seen.has(q.fingerprint))issues.push("Repeated comparison: "+q.id);
  seen.add(q.fingerprint);
  const parts=q.id.split(":");const serial=Number(parts.pop());const seed=parts.slice(0,-2).join(":");
  try {
   const expected=generateMathV1Candidate(q.templateId,seed,serial,q.winner);
   if(!expected||JSON.stringify(q)!==JSON.stringify(expected))issues.push("Canonical computation mismatch: "+q.id);
  }catch{issues.push("Invalid template identity: "+q.id);}
  if(count(all,"family",q.family)>7||count(all,"templateId",q.templateId)>2)issues.push("Weekly quota exceeded: "+q.id);
 }
 for(const [i,d] of plan.days.entries()){
  if(d.day!==addDays(plan.week,i)||d.items.map(q=>q.difficulty).join(",")!==targets.join(","))issues.push("Daily target mismatch: "+d.day);
  if(new Set(d.items.map(q=>q.family)).size<7||new Set(d.items.map(q=>q.templateId)).size!==d.items.length||d.items.filter(q=>powerGroup.has(q.family)).length>2||d.items.some(q=>count(d.items,"family",q.family)>2))issues.push("Daily diversity mismatch: "+d.day);
  const left=d.items.filter(q=>q.winner===0).length;
  if(left<4||left>6||/(0000|1111)/.test(d.items.map(q=>q.winner).join("")))issues.push("Daily side balance mismatch: "+d.day);
 }
 const left=main.filter(q=>q.winner===0).length;if(left<33||left>37)issues.push("Weekly side balance mismatch");
 return [...new Set(issues)];
}
export function planMathV1(week:string,rawRules:unknown,history:readonly string[],variant?:string):MathDraftPlan{
 requireMonday(week);checkMathV1Rules(rawRules);
 if(variant!==undefined&&!/^[a-z0-9-]{1,48}$/.test(variant))throw new Error("Invalid variant");
 const excluded=new Set(history);
 // Try independent deterministic orders; never relax rules to fill a shortage.
 for(let attempt=0;attempt<48;attempt++){
  const seed=week+(variant?"-"+variant:"")+"-"+attempt,all:MathDraftItem[]=[],seen=new Set(excluded),days:MathDraftPlan["days"]=[],reserves:MathDraftItem[]=[];
  const pick=(difficulty:number|null,day:MathDraftItem[],slot:number,side:0|1)=>{
   const pool=templates.filter(t=>(difficulty===null||t.difficulty===difficulty)&&count(all,"templateId",t.id)<2&&count(all,"family",t.family)<7&&
     count(day,"templateId",t.id)===0&&count(day,"family",t.family)<2&&(!powerGroup.has(t.family)||day.filter(q=>powerGroup.has(q.family)).length<2))
     .sort((a,b)=>count(day,"family",a.family)-count(day,"family",b.family)||count(all,"family",a.family)-count(all,"family",b.family)||
       count(all,"templateId",a.id)-count(all,"templateId",b.id)||hash(seed+slot+a.id)-hash(seed+slot+b.id));
   for(const t of pool)for(let k=0;k<48;k++){
     const q=candidate(t,seed,slot*48+k,side);
     if(!q||seen.has(q.fingerprint))continue;
     seen.add(q.fingerprint);all.push(q);day.push(q);return;
   }
  };
  for(let i=0;i<7;i++){
   const items:MathDraftItem[]=[];
   // Shuffle all ten positions, not paired positions: paired balancing leaks the next answer.
   let sides:(0|1)[]=[];
   for(let variant=0;variant<64;variant++){
     const trial:(0|1)[]=Array.from({length:10},(_,k)=>k<5?0:1);
     for(let k=9;k>0;k--){
       const j=hash(seed+":"+i+":"+variant+":"+k)%(k+1);
       [trial[k],trial[j]]=[trial[j]!,trial[k]!];
     }
     if(!/(0000|1111)/.test(trial.join(""))){sides=trial;break;}
   }
   if(sides.length!==10)break;
   for(let j=0;j<10;j++)pick(targets[j]!,items,i*10+j,sides[j]!);
   days.push({day:addDays(week,i),items});
  }
  // Reserve quota counts toward conservative weekly family and template limits.
  for(let i=0;i<10;i++)pick(null,reserves,70+i,(i%2) as 0|1);
  const plan:MathDraftPlan={week,status:"DRAFT",days,reserves,issues:[],historyBasis:"Legacy scheduled Math Decide questions only; no confirmed publication ledger."};
  const issues=validateMathV1Plan(plan,excluded);
  if(!issues.length)return plan;
 }
 return {week,status:"BLOCKED",days:[],reserves:[],issues:["No complete validated plan could be built without relaxing the v1 numeric constraints."],historyBasis:"Legacy scheduled Math Decide questions only; no confirmed publication ledger."};
}
