import { getPublicDailyContent } from "@/lib/content.functions";
import { mathDaySchema, mathDeliveryVersion, publicContentSchema } from "@/lib/content-contract";
import { questionsFor } from "./daily";
import type { Question } from "./questions";
export function resolveMathDaily(day:string,text:string):Question[]{
 const content=publicContentSchema.parse(JSON.parse(text));
 if(content.day!==day)throw new Error("Challenge date changed");
 if(content.status==="MISSING")return questionsFor(day);
 if(content.adapterVersion!==mathDeliveryVersion)throw new Error("Unsupported daily content version");
 return mathDaySchema.parse(content.items);
}
export async function loadMathDaily(day:string):Promise<Question[]>{
 // Network and validation errors must never silently select a different daily challenge.
 return resolveMathDaily(day,await getPublicDailyContent({data:{gameId:"math-decide"}}));
}
