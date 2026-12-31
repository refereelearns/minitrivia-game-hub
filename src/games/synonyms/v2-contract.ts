import { z } from "zod";
export const synonymsDeliveryVersion="synonyms-v2";
export const roundMs=30000;
export const wordsPerDay=3;
export const maxSpeedBonus=10;
export const rarityPoints={Common:10,Familiar:25,Uncommon:50,Rare:75,Exceptional:100} as const;
export type Rarity=keyof typeof rarityPoints;
export const lexicalWord=z.string().regex(/^[a-z]+(?:-[a-z]+)*$/).min(2).max(40);
export const partOfSpeech=z.enum(["adjective","verb","noun","adverb"]);
export const raritySchema=z.enum(["Common","Familiar","Uncommon","Rare","Exceptional"]);
export const synonymEntrySchema=z.object({term:lexicalWord,rarity:raritySchema,points:z.number().int(),aliases:z.array(lexicalWord).max(8)}).strict()
 .refine(a=>a.points===rarityPoints[a.rarity],"Invalid rarity points");
export const synonymChallengeSchema=z.object({word:lexicalWord,partOfSpeech,contextSentence:z.string().min(4).max(180),answers:z.array(synonymEntrySchema).min(12).max(80)}).strict()
 .superRefine((c,ctx)=>{
  const seen=new Set([c.word]);
  for(const a of c.answers)for(const term of [a.term,...a.aliases]){
   if(seen.has(term))ctx.addIssue({code:"custom",message:"Duplicate or self-referential answer"});seen.add(term);
  }
  if(c.answers.filter(a=>a.points<=25).length<3)ctx.addIssue({code:"custom",message:"At least three accessible answers required"});
  if(!new RegExp("(^|[^a-z])"+c.word+"([^a-z]|$)","i").test(c.contextSentence))ctx.addIssue({code:"custom",message:"Context must contain the headword"});
 });
export const synonymsDaySchema=z.tuple([synonymChallengeSchema,synonymChallengeSchema,synonymChallengeSchema]).refine(a=>new Set(a.map(x=>x.word)).size===3,"Repeated daily headword");
export type SynonymChallenge=z.infer<typeof synonymChallengeSchema>;
export type SynonymDay=z.infer<typeof synonymsDaySchema>;
export function frequencyTier(zipf:number):Rarity{
 if(!Number.isFinite(zipf)||zipf<2||zipf>8)throw new Error("Missing or unusable corpus frequency");
 return zipf>=5?"Common":zipf>=4?"Familiar":zipf>=3.3?"Uncommon":zipf>=2.6?"Rare":"Exceptional";
}
