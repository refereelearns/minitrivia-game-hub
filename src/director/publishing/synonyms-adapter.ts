import {z} from "zod";
import {addDays,requireMonday} from "../production/calendar";
import {synonymChallengeSchema,frequencyTier,rarityPoints,synonymsDeliveryVersion} from "@/games/synonyms/v2-contract";
import {synonymSourceBank,type SourceRow} from "./synonyms-source-bank";
import {type ContentItem,type ContentSnapshot} from "./contracts";
import type {PublishingAdapter} from "./quality";
const supportedRules=z.object({
 version:z.literal("synonyms-v2"),
 gameplay:z.object({language:z.literal("en"),wordsPerDay:z.literal(3),answersPerWord:z.literal(1),timeMsPerWord:z.literal(30000),maxDailyScore:z.literal(330),allowRetryAfterSubmission:z.literal(false),sequentialRounds:z.literal(true),timerStartsOnWordReveal:z.literal(true),timeoutPoints:z.literal(0),invalidAnswerPoints:z.literal(0)}),
 scoring:z.object({maxSpeedBonus:z.literal(10),speedBonusFormula:z.literal("floor(10 * remainingMs / 30000)"),speedBonusOnlyForValidAnswers:z.literal(true),tiers:z.object({Common:z.literal(10),Familiar:z.literal(25),Uncommon:z.literal(50),Rare:z.literal(75),Exceptional:z.literal(100)})}),
 sourceWords:z.object({requireCommonEnglishWords:z.literal(true),requireClearMeaning:z.literal(true),requirePartOfSpeech:z.literal(true),requireShortContextSentence:z.literal(true)}),
 answers:z.object({minVerifiedAnswersPerWord:z.literal(12),minCommonOrFamiliarAnswers:z.literal(3),requireSameContextualMeaning:z.literal(true),requireCompatibleWordClass:z.literal(true),allowMerelyRelatedWords:z.literal(false),allowAntonyms:z.literal(false),allowMultiwordPhrases:z.literal(false),allowSingleWords:z.literal(true),allowEstablishedHyphenatedWords:z.literal(true),forceTierDistribution:z.literal(false)}),
 diversity:z.object({sourceWordRepeatCooldownDays:z.literal(365),distinctMeaningGroupsPerDay:z.literal(true),preventTrivialInflectionRepeats:z.literal(true),checkScheduledAndPublishedHistory:z.literal(true),neverSilentlyRelaxConstraints:z.literal(true),targetDifferentWordClassesPerDay:z.literal(true)}),
 generation:z.object({requireDictionaryEvidence:z.literal(true),requireFrequencyEvidence:z.literal(true),runtimeAIRequired:z.literal(false)}),
 quality:z.object({requireIndependentSemanticReview:z.literal(true),requireEvidenceForAcceptedAnswers:z.literal(true),rejectDuplicateNormalizedAnswers:z.literal(true),rejectIncorrectWordClasses:z.literal(true),rejectUnnaturalOrMisleadingTerms:z.literal(true),rejectUnsupportedRarityClaims:z.literal(true),blockIncompleteChallenges:z.literal(true),requireHumanApproval:z.literal(true)}),
 weekly:z.object({mainWords:z.literal(21),reserveWords:z.literal(3),timezone:z.literal("Europe/Berlin"),publishOnlyAfterHumanApproval:z.literal(true),immutableAfterScheduling:z.literal(true)})
});
export const checkSynonymsRules=(rules:unknown)=>supportedRules.parse(rules);
export const synonymFingerprint=(word:string)=>"synonyms:"+word.toLowerCase();
export class SynonymsSourceShortage extends Error {}
function hash(value:string){let h=2166136261;for(const c of value)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function sourceItem(row:SourceRow):ContentItem{
 if(row.zipf<4||!Number.isInteger(row.revision)||row.revision<=0||!/^\d{8}$/.test(row.wordnet))throw new Error("Missing headword evidence");
 const evidence=row.terms.map(([term,zipf,wordnet])=>{if(!/^\d{8}$/.test(wordnet))throw new Error("Missing POS evidence");frequencyTier(zipf);return {term,zipf,wordnet};});
 const aliasTerms=new Set(Object.values(row.aliases).flat());
 const answers=row.terms.filter(([term])=>!aliasTerms.has(term)).map(([term,zipf])=>{
  const aliases=row.aliases[term]??[];
  const aliasFreq=aliases.map(a=>{const t=row.terms.find(([w])=>w===a);if(!t)throw new Error("Missing alias evidence");return t[1];});
  const rarity=frequencyTier(Math.max(zipf,...aliasFreq));
  return {term,rarity,points:rarityPoints[rarity],aliases};
 });
 const payload=synonymChallengeSchema.parse({word:row.word,partOfSpeech:row.pos,contextSentence:row.contextSentence,answers});
 return {id:synonymFingerprint(row.word),fingerprint:synonymFingerprint(row.word),payload,metadata:{family:row.pos,meaningGroup:row.group,sourceTitle:"Thesaurus:"+row.word,sourceSense:row.sense,sourceRevision:row.revision,sourceUrl:"https://en.wiktionary.org/w/index.php?oldid="+row.revision,headwordZipf:row.zipf,headwordWordnet:row.wordnet,frequencySource:"wordfreq 3.1.1 (English Zipf)",wordnetSource:"Princeton WordNet 3.0",evidence,semanticReview:"REQUIRED"}};
}
function allItems(snapshot:ContentSnapshot){return [...snapshot.days.flatMap(d=>d.items),...snapshot.reserves];}
export function synonymReviewComplete(snapshot:ContentSnapshot,ids:readonly string[]|undefined){if(snapshot.gameId!=="synonyms")return true;const expected=new Set(allItems(snapshot).map(i=>i.id));return !!ids&&ids.length===expected.size&&new Set(ids).size===expected.size&&ids.every(id=>expected.has(id));}
export const synonymsPublishingAdapter:PublishingAdapter={
 gameId:"synonyms",version:synonymsDeliveryVersion,dailyCount:3,reserveCount:3,
 generate(week,ruleVersion,rules,history,variant){
  checkSynonymsRules(rules);requireMonday(week);
  const known=new Set(history),pool=synonymSourceBank.filter(r=>!known.has(synonymFingerprint(r.word)));
  if(pool.length<24)throw new SynonymsSourceShortage("Synonyms: only "+pool.length+" unused source-backed candidates remain; 24 are required. Extend and review the lexical source bank.");
  for(let attempt=0;attempt<64;attempt++){
   const remaining=[...pool].sort((a,b)=>hash(week+variant+attempt+a.word)-hash(week+variant+attempt+b.word)||a.word.localeCompare(b.word));
   const days:ContentSnapshot["days"]=[];let failed=false;
   for(let d=0;d<7;d++){
    const chosen:SourceRow[]=[];
    for(let i=0;i<3;i++){
     const eligible=remaining.filter(r=>!chosen.some(q=>q.group===r.group));
     const next=eligible.find(r=>!chosen.some(q=>q.pos===r.pos))??eligible[0];
     if(!next){failed=true;break;}
     chosen.push(next);remaining.splice(remaining.indexOf(next),1);
    }
    if(failed)break;
    days.push({day:addDays(week,d),items:chosen.map(sourceItem)});
   }
   if(!failed&&remaining.length>=3)return {schemaVersion:1,gameId:"synonyms",week,ruleVersion,adapterVersion:synonymsDeliveryVersion,days,reserves:remaining.slice(0,3).map(sourceItem)};
  }
  throw new SynonymsSourceShortage("No complete week satisfies the distinct meaning-group rule. Add more source-backed words.");
 },
 validate(snapshot,rules){
  const checks:{name:string;passed:boolean;detail:string}[]=[],issues:string[]=[],warnings:string[]=[];
  const check=(name:string,passed:boolean,detail:string)=>{checks.push({name,passed,detail});if(!passed)issues.push(detail);};
  checkSynonymsRules(rules);
  const canonical=new Map(synonymSourceBank.map(r=>[synonymFingerprint(r.word),sourceItem(r)]));
  const items=allItems(snapshot);
  const valid=items.every(item=>{const row=canonical.get(item.fingerprint);return row!==undefined&&JSON.stringify(item)===JSON.stringify(row)&&synonymChallengeSchema.safeParse(item.payload).success;});
  check("Lexical source and score evidence",valid,"Candidates must match the pinned sense, word class, corpus frequency, answer list and score calculation.");
  check("Daily meaning-group diversity",snapshot.days.every(d=>new Set(d.items.map(i=>i.metadata["meaningGroup"])).size===3),"Three distinct meaning groups per day.");
  check("Answer minimums",items.every(i=>synonymChallengeSchema.safeParse(i.payload).success),"At least 12 distinct answer candidates and three common/familiar candidates per word; no target or duplicate answers.");
  warnings.push("Technical checks are not independent semantic verification. A human must review every word, every answer in context and its eloquence before scheduling.");
  warnings.push("Zipf tiers are a documented frequency proxy, not player statistics or verified CEFR levels. The target of 20–50 answers is aspirational; the hard minimum is 12.");
  warnings.push("Only explicitly evidenced spelling/inflection aliases are accepted; no speculative fuzzy matching. Review any missing variants before scheduling.");
  if(snapshot.days.some(d=>new Set(d.items.map(i=>i.metadata["family"])).size<3))warnings.push("Some days have fewer than three word classes; diversity is preferred, not required.");
  return {checks,issues,warnings};
 }
};
