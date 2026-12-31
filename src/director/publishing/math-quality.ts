/** Independent display-side evaluator for the 50 current Math Decide templates.
 * Deliberately parses only recognized, bounded expressions. No eval or generated code.
 * Exact proof of ordering is separately supplied by the canonical template validator.
 */
import type { MathDraftItem } from "../production/math-v1";
const fail=():never=>{throw new Error("Unrecognized displayed mathematics");};
function captures(s:string,re:RegExp):number[]|null{
 const m=re.exec(s);return m?m.slice(1).map(Number):null;
}
function arithmetic(raw:string):number{
 const s=raw.replace(/²/g,"^2").replace(/³/g,"^3").replace(/−/g,"-").replace(/×/g,"*").replace(/\s/g,"");
 if(s.length>100)fail();
 const tokens=s.match(/\d+(?:\.\d+)?|[()+*/^-]/g)??[];
 if(tokens.join("")!==s||tokens.length>50)fail();
 let i=0;
 function atom():number{
  const token=tokens[i++];
  if(token==="-")return -atom();
  if(token==="+")return atom();
  if(token==="("){const v=expression();if(tokens[i++]!==")")fail();return v;}
  if(token===undefined||!/^\d+(?:\.\d+)?$/.test(token))return fail();
  return Number(token);
 }
 function power():number{let v=atom();if(tokens[i]==="^"){i++;const e=atom();if(!Number.isInteger(e)||e<0||e>60)fail();v=v**e;}return v;}
 function term():number{let v=power();while(tokens[i]==="*"||tokens[i]==="/"){const op=tokens[i++];const w=power();v=op==="*"?v*w:v/w;}return v;}
 function expression():number{let v=term();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++];const w=term();v=op==="+"?v+w:v-w;}return v;}
 const v=expression();if(i!==tokens.length||!Number.isFinite(v))fail();return v;
}
function linear(s:string):[number,number]{
 const text=s.trim();
 if(/^\d+$/.test(text))return [0,Number(text)];
 const m=/^(\d*)([xy])(?:\s*([+−-])\s*(\d+))?$/.exec(text);
 if(!m)return fail();return [m[1]?Number(m[1]):1,m[4]?Number(m[4])*(m[3]==="+"?1:-1):0];
}
function combinations(n:number,k:number):number{
 if(!Number.isInteger(n)||n<0||n>40||k<0||k>3||k>n)fail();
 let count=0;
 function visit(start:number,left:number){if(!left){count++;return;}for(let i=start;i<=n-left;i++)visit(i+1,left-1);}
 visit(0,k);return count;
}
export function displayedValue(family:string,prompt:string,label:string):number{
 const s=label.trim();let a:number[]|null;
 switch(family){
 case "mental-arithmetic":case "order-of-operations":case "signed-numbers":case "fractions":
 case "decimals":case "powers":case "difference-of-squares":return arithmetic(s);
 case "ratios":a=captures(s,/^(\d+):(\d+)$/);if(a)return a[0]!/a[1]!;break;
 case "roots":a=captures(s,/^√(\d+)$/);if(a)return Math.sqrt(a[0]!);
   a=captures(s,/^∛(\d+)$/);if(a)return Math.cbrt(a[0]!);return arithmetic(s);
 case "logarithms":a=captures(s,/^log_(\d+)\((\d+)\)$/);if(a)return Math.log(a[1]!)/Math.log(a[0]!);return arithmetic(s);
 case "percentages":a=captures(s,/^(\d+)% of (\d+)$/);if(a)return a[0]!/100*a[1]!;break;
 case "reverse-percentages":
   a=captures(s,/^\$?(\d+) after (\d+)% off$/);if(a)return a[0]!/(1-a[1]!/100);
   a=captures(s,/^(\d+) after \+(\d+)%$/);if(a)return a[0]!/(1+a[1]!/100);break;
 case "successive-discounts":
   a=captures(s,/^(\d+)% then (\d+)%$/);if(a)return 100*(1-(1-a[0]!/100)*(1-a[1]!/100));
   a=captures(s,/^(\d+)% once$/);if(a)return a[0]!;break;
 case "compound-growth":{
   const base=captures(prompt,/^Which final value is larger \(start = (\d+)\)\?$/);
   if(base){
    a=captures(s,/^\+(\d+)%, then −(\d+)%$/);if(a)return base[0]!*(1+a[0]!/100)*(1-a[1]!/100);
    a=captures(s,/^−(\d+)% once$/);if(a)return base[0]!*(1-a[0]!/100);break;
   }
   a=captures(s,/^(\d+)% twice$/);if(a)return 100*((1+a[0]!/100)**2-1);
   a=captures(s,/^(\d+)% once$/);if(a)return a[0]!;break;
 }
 case "unit-conversion":
   a=captures(s,/^(\d+(?:\.\d+)?) km$/);if(a)return a[0]!*1000;
   a=captures(s,/^(\d+) m$/);if(a)return a[0]!;
   a=captures(s,/^(\d+) min (\d+) s$/);if(a&&a[1]!<60)return a[0]!*60+a[1]!;break;
 case "average-speed":
   a=captures(s,/^(\d+) and (\d+) km\/h$/);if(a&&prompt.includes("Equal-distance"))return 2/(1/a[0]!+1/a[1]!);
   a=captures(s,/^(\d+)\/(\d+) km\/h, equal distance$/);if(a)return 2/(1/a[0]!+1/a[1]!);
   a=captures(s,/^(\d+)\/(\d+) km\/h, equal time$/);if(a)return (a[0]!+a[1]!)/2;
   a=captures(s,/^(\d+) km\/h constant$/);if(a)return a[0]!;break;
 case "weighted-average":
   a=captures(s,/^(\d+) \(×(\d+)\), (\d+) \(×(\d+)\)$/);if(a)return (a[0]!*a[1]!+a[2]!*a[3]!)/(a[1]!+a[3]!);
   a=captures(s,/^(\d+) and (\d+) \(equal\)$/);if(a)return (a[0]!+a[1]!)/2;
   a=captures(s,/^(\d+) at (\d+), (\d+) at (\d+)$/);if(a)return (a[0]!*a[1]!+a[2]!*a[3]!)/(a[0]!+a[2]!);break;
 case "linear-equations":{
   const parts=s.split("=");if(parts.length!==2)break;
   const l=linear(parts[0]!),r=linear(parts[1]!);if(l[0]===r[0])break;return (r[1]-l[1])/(l[0]-r[0]);
 }
 case "arithmetic-series":
   a=captures(s,/^1 \+ … \+ (\d+)$/);if(a&&a[0]!<=1000)return Array.from({length:a[0]!},(_,i)=>i+1).reduce((x,y)=>x+y,0);
   a=captures(s,/^First (\d+) positive odd numbers$/);if(a&&a[0]!<=1000)return Array.from({length:a[0]!},(_,i)=>2*i+1).reduce((x,y)=>x+y,0);
   return arithmetic(s);
 case "area-perimeter":
   a=captures(s,/^Triangle b=(\d+), h=(\d+)$/);if(a&&prompt.includes("area"))return a[0]!*a[1]!/2;
   a=captures(s,/^Rectangle (\d+) × (\d+)$/);if(a)return prompt.includes("area")?a[0]!*a[1]!:2*a[0]!+2*a[1]!;
   a=captures(s,/^Square side (\d+)$/);if(a&&prompt.includes("perimeter"))return 4*a[0]!;break;
 case "volume":
   a=captures(s,/^Cube side (\d+)$/);if(a)return a[0]!**3;
   a=captures(s,/^Box (\d+)×(\d+)×(\d+)$/);if(a)return a[0]!*a[1]!*a[2]!;
   a=captures(s,/^Two cubes side (\d+)$/);if(a)return 2*a[0]!**3;break;
 case "clock-angles":
   a=captures(s,/^(\d+):(\d\d)$/);if(a&&a[0]!>=1&&a[0]!<=12&&a[1]!<60){
     const delta=Math.abs((a[0]!%12+a[1]!/60)*30-a[1]!*6);return Math.min(delta,360-delta);
   }break;
 case "probability":{
   const outcomes=Array.from({length:36},(_,i)=>[Math.floor(i/6)+1,i%6+1] as const);
   if(prompt.includes("sum is more likely")&&/^\d+$/.test(s))return outcomes.filter(([x,y])=>x+y===Number(s)).length/36;
   a=captures(s,/^At least one (\d+) in two rolls$/);if(a){const n=a[0]!;return outcomes.filter(([x,y])=>x===n||y===n).length/36;}
   a=captures(s,/^A roll of (\d+) or (\d+)$/);if(a)return [1,2,3,4,5,6].filter(n=>a!.includes(n)).length/6;break;
 }
 case "combinatorics":
   a=captures(s,/^Choose (\d+) of (\d+)$/);if(a)return combinations(a[1]!,a[0]!);
   a=captures(s,/^Unordered (\d+) of (\d+)$/);if(a)return combinations(a[1]!,a[0]!);
   a=captures(s,/^Ordered 2 of (\d+), no repeats$/);if(a)return 2*combinations(a[0]!,2);break;
 case "expected-value":
   a=captures(s,/^(\d+)% chance of \$(\d+)$/);if(a&&prompt.includes("Otherwise $0"))return a[0]!/100*a[1]!;
   a=captures(s,/^(\d+)% \$(\d+), (\d+)% \$(\d+)$/);if(a&&(a[0]!+a[2]!)!==100)break;
   if(a)return a[0]!/100*a[1]!+a[2]!/100*a[3]!;break;
 }
 return fail();
}
export function independentMathIssues(item:MathDraftItem):string[]{
 try{
  const values=item.labels.map(label=>displayedValue(item.family,item.prompt,label));
  if(values.some((v,i)=>!Number.isFinite(v)||Math.abs(v-item.values[i]!)>1e-10*Math.max(1,Math.abs(v),Math.abs(item.values[i]!))))
    return ["Displayed mathematical values differ from generated values: "+item.id];
  if(values[0]===values[1]||(values[0]!>values[1]!?0:1)!==item.winner)
    return ["Independent comparison disagrees: "+item.id];
  return [];
 }catch{return ["Unsupported or invalid displayed mathematical expression: "+item.id];}
}
