import {describe,it,expect,vi} from "vitest";
import {creditBounds,creditEstimateMicros,creditTrial,runCreditTrial,trialAvailable,type CreditStatus,type CreditLedger} from "../director/advisory/credit-trial";
import type {AdvisoryContext} from "../director/advisory/context";
import type {AdvisoryProvider} from "../director/advisory/provider";
const context:AdvisoryContext={scope:"global",items:[],notices:[],totalChars:0};
const status:CreditStatus={enabled:true,capMicros:1000000,chargedMicros:0,requestCount:0,openCount:0,unknownCount:0};
const response={summary:"A suggestion",findings:[],recommendations:[],assumptions:[],risks:[],openQuestions:[],nextAction:"Review"};
function harness(patch:Partial<CreditStatus>={}){
 const complete=vi.fn<AdvisoryProvider["complete"]>(async()=>({text:JSON.stringify(response),usage:{inputTokens:100,outputTokens:50}}));
 const reserve=vi.fn<CreditLedger["reserve"]>(async b=>({granted:true,reservedMicros:creditEstimateMicros(b.inputBound,b.outputBound)!}));
 const settle=vi.fn<CreditLedger["settle"]>(async()=>{});
 const deps={status:{...status,...patch},credentialConfigured:true,constitution:"Read only",responseSchema:"{}",provider:async()=>({id:"mock",complete}),ledger:{reserve,settle}};
 return {complete,reserve,settle,deps,run:()=>runCreditTrial(deps,context,"Question","request")};
}
describe("Non-renewing credit test allowance",()=>{
 it("uses verified credit rates, integer accounting and bounded context",()=>{
   expect(creditEstimateMicros(5000,1000)).toBe(80000);
   expect(creditEstimateMicros(-1,1)).toBeNull();
   expect(creditBounds("a","x".repeat(60000),"{}")).toBeNull();
   expect(creditTrial.maxBudgetMicros).toBe(1000000);
 });
 it("fails closed with absent credential, exhausted allowance or unresolved requests",async()=>{
   expect(trialAvailable(status,false)).toBe(false);
   for(const patch of [{enabled:false},{chargedMicros:1000000},{unknownCount:1},{openCount:1}]){
     const h=harness(patch);expect((await h.run()).status).toBe("DISABLED");expect(h.complete).not.toHaveBeenCalled();expect(h.reserve).not.toHaveBeenCalled();
   }
 });
 it("reserves before a single model call and records token usage",async()=>{
   const h=harness();expect(await h.run()).toMatchObject({status:"OK",costCredits:0.0028});
   expect(h.reserve.mock.invocationCallOrder[0]).toBeLessThan(h.complete.mock.invocationCallOrder[0]!);
   expect(h.settle).toHaveBeenCalledWith({requestId:"request",inputTokens:100,outputTokens:50});
   expect(h.complete).toHaveBeenCalledTimes(1);
 });
 it("does not call on budget denial or reservation mismatch",async()=>{
   const low=harness({chargedMicros:999999});expect((await low.run()).status).toBe("DENIED");expect(low.complete).not.toHaveBeenCalled();
   const h=harness();h.reserve.mockResolvedValueOnce({granted:true,reservedMicros:1});expect((await h.run()).status).toBe("BLOCKED");expect(h.complete).not.toHaveBeenCalled();
 });
 it("records reported excess usage rather than discarding it",async()=>{
   const h=harness();
   h.complete.mockResolvedValueOnce({text:JSON.stringify(response),usage:{inputTokens:50001,outputTokens:50}});
   expect(await h.run()).toMatchObject({status:"PROVIDER_ERROR",reason:"USAGE_UNKNOWN_OR_EXCEEDS_BOUNDS"});
   expect(h.settle).toHaveBeenCalledWith({requestId:"request",inputTokens:50001,outputTokens:50});
 });
 it("charges unknown outcome and rejects late results, no retry",async()=>{
   const h=harness();h.complete.mockImplementationOnce(()=>new Promise(()=>{}));const outcome=await runCreditTrial({...h.deps,timeoutMs:1},context,"Q","request");
   expect(outcome).toMatchObject({status:"PROVIDER_ERROR",reason:"TIMEOUT_OUTCOME_UNKNOWN"});
   expect(h.complete.mock.calls[0]?.[0].signal?.aborted).toBe(true);
   expect(h.settle).toHaveBeenCalledWith({requestId:"request",inputTokens:null,outputTokens:null});expect(h.complete).toHaveBeenCalledTimes(1);
 });
});
