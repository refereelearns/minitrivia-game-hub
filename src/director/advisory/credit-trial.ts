import { z } from "zod";
import type { AdvisoryContext } from "./context";
import { contextRefs } from "./context";
import { buildAdvisoryPrompt } from "./prompt";
import { advisoryLimits, parseAdvisoryResponse } from "./schemas";
import type { AdvisoryOutcome } from "./controller";
import type { AdvisoryProvider } from "./provider";

/** One non-renewing, explicitly owner-authorized test credit. Amounts are integer microcredits. */
export const creditTrial = {
  model: "openai/gpt-6.1-sol",
  pricingVerifiedAt: "2026-12-30",
  inputMicrosPerToken: 8,
  outputMicrosPerToken: 40,
  maxBudgetMicros: 1_000_000,
  maxInputBound: 50_000,
  maxOutputTokens: advisoryLimits.maxOutputTokens,
  timeoutMs: 100_000,
} as const;

const micros = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const creditStatusSchema = z.object({
  enabled: z.boolean(),
  capMicros: micros.max(creditTrial.maxBudgetMicros),
  chargedMicros: micros,
  requestCount: z.number().int().nonnegative(),
  openCount: z.number().int().nonnegative(),
  unknownCount: z.number().int().nonnegative(),
}).strict();
export type CreditStatus = z.infer<typeof creditStatusSchema>;
export const unavailableCreditStatus: CreditStatus = {enabled:false,capMicros:0,chargedMicros:0,requestCount:0,openCount:0,unknownCount:0};
export const creditReservationSchema = z.discriminatedUnion("granted",[
  z.object({granted:z.literal(true),reservedMicros:micros.positive()}).strict(),
  z.object({granted:z.literal(false),reason:z.enum(["TRIAL_DISABLED","BUDGET_EXCEEDED","DUPLICATE_REQUEST","CONCURRENCY_LIMIT","UNKNOWN_OUTCOME","INVALID_BOUNDS"])}).strict()
]);
export type CreditReservation = z.infer<typeof creditReservationSchema>;
export type CreditBounds = {inputBound:number;outputBound:number};
export interface CreditLedger {
  reserve(input:CreditBounds & {requestId:string;scope:string}):Promise<CreditReservation>;
  settle(input:{requestId:string;inputTokens:number|null;outputTokens:number|null}):Promise<void>;
}
export function creditEstimateMicros(inputTokens:number,outputTokens:number):number|null{
  if(![inputTokens,outputTokens].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
  const amount=inputTokens*creditTrial.inputMicrosPerToken+outputTokens*creditTrial.outputMicrosPerToken;
  return Number.isSafeInteger(amount)?amount:null;
}
export function creditBounds(instructions:string,input:string,responseSchema:string):CreditBounds|null{
  // Charge an intentionally conservative UTF-8 byte upper estimate plus framing allowance.
  // This is an application estimate, not a provider-side billing guarantee.
  const inputBound=new TextEncoder().encode(instructions+input+responseSchema).length+4096;
  return inputBound<=creditTrial.maxInputBound ? {inputBound,outputBound:creditTrial.maxOutputTokens}:null;
}
export function trialAvailable(status:CreditStatus,credentialConfigured:boolean):boolean{
  return credentialConfigured&&status.enabled&&status.openCount===0&&status.unknownCount===0&&
    status.capMicros>status.chargedMicros&&status.capMicros<=creditTrial.maxBudgetMicros;
}
export class AdvisoryDeadlineError extends Error {
  constructor() { super("Advisory deadline exceeded"); }
}
export async function boundedResponse<T>(work:(signal:AbortSignal)=>Promise<T>,timeoutMs:number):Promise<T>{
  const abort = new AbortController();
  let timer:ReturnType<typeof setTimeout>|undefined;
  try {
    const deadline=new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>{
        // Abort the gateway transport as well as our wait. Billing may still occur.
        reject(new AdvisoryDeadlineError());
        abort.abort();
      },timeoutMs);
    });
    return await Promise.race([work(abort.signal),deadline]);
  } finally { if(timer!==undefined)clearTimeout(timer); }
}
export async function runCreditTrial(deps:{status:CreditStatus;credentialConfigured:boolean;constitution:string;
  responseSchema:string;provider:()=>Promise<AdvisoryProvider>;ledger:CreditLedger;timeoutMs?:number},
  context:AdvisoryContext,question:string,requestId:string):Promise<AdvisoryOutcome>{
  if(!trialAvailable(deps.status,deps.credentialConfigured))return {status:"DISABLED",reason:"CREDIT_TRIAL_UNAVAILABLE"};
  const prompt=buildAdvisoryPrompt(deps.constitution,context,question);
  const bounds=creditBounds(prompt.instructions,prompt.input,deps.responseSchema);
  if(!bounds)return {status:"BLOCKED",reason:"INPUT_LIMIT"};
  const expected=creditEstimateMicros(bounds.inputBound,bounds.outputBound);
  if(expected===null||expected>deps.status.capMicros-deps.status.chargedMicros)return {status:"DENIED",reason:"BUDGET_EXCEEDED"};
  const reservation=await deps.ledger.reserve({...bounds,requestId,scope:context.scope});
  if(!reservation.granted)return {status:"DENIED",reason:reservation.reason};
  if(reservation.reservedMicros!==expected){
    // No model call under an inconsistent price contract. Keep reservation until reconciled.
    await deps.ledger.settle({requestId,inputTokens:null,outputTokens:null});
    return {status:"BLOCKED",reason:"PRICE_CONTRACT_MISMATCH"};
  }
  let result;
  try{
    result=await boundedResponse(async signal=>{
      const provider=await deps.provider();
      if(signal.aborted)throw new AdvisoryDeadlineError();
      return provider.complete({requestId,model:creditTrial.model,signal,
        instructions:prompt.instructions,input:prompt.input,maxOutputTokens:bounds.outputBound});
    },deps.timeoutMs??creditTrial.timeoutMs);
  }catch(error){
    // Timeout/failure may still be billed: record unknown, charge reservation and stop further calls.
    await deps.ledger.settle({requestId,inputTokens:null,outputTokens:null});
    return {status:"PROVIDER_ERROR",reason:error instanceof AdvisoryDeadlineError?"TIMEOUT_OUTCOME_UNKNOWN":"OUTCOME_UNKNOWN"};
  }
  const inputTokens=result.usage?.inputTokens??null,outputTokens=result.usage?.outputTokens??null;
  const actual=inputTokens===null||outputTokens===null?null:creditEstimateMicros(inputTokens,outputTokens);
  const valid=actual!==null&&inputTokens!==null&&outputTokens!==null&&inputTokens<=bounds.inputBound&&outputTokens<=bounds.outputBound;
  // Preserve actual provider-reported token counts even when the estimate was exceeded.
  // The database then marks the request UNKNOWN and charges the greater amount.
  const reportable=actual!==null&&inputTokens!==null&&outputTokens!==null&&inputTokens<=2147483647&&outputTokens<=2147483647;
  await deps.ledger.settle({requestId,inputTokens:reportable?inputTokens:null,outputTokens:reportable?outputTokens:null});
  if(!valid)return {status:"PROVIDER_ERROR",reason:"USAGE_UNKNOWN_OR_EXCEEDS_BOUNDS"};
  const parsed=parseAdvisoryResponse(result.text,contextRefs(context));
  if(!parsed.ok)return {status:"INVALID_RESPONSE",reason:parsed.error};
  return {status:"OK",response:parsed.value,usage:result.usage,costUsd:null,costCredits:actual/1_000_000};
}
