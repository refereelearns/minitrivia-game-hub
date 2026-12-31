import {getPublicDailyContent} from "@/lib/content.functions";
import {publicContentSchema} from "@/lib/content-contract";
import {synonymsDaySchema,synonymsDeliveryVersion,type SynonymDay} from "./v2-contract";
export function resolveSynonymsDaily(day:string,text:string):SynonymDay|null{
 const content=publicContentSchema.parse(JSON.parse(text));
 if(content.day!==day)throw new Error("Challenge date changed");
 if(content.status==="MISSING")return null;
 if(content.adapterVersion!==synonymsDeliveryVersion)throw new Error("Unsupported Synonyms content version");
 return synonymsDaySchema.parse(content.items);
}
export async function loadSynonymsDaily(day:string){
 return resolveSynonymsDaily(day,await getPublicDailyContent({data:{gameId:"synonyms"}}));
}
