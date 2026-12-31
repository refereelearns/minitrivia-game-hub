import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { creditStatusSchema, creditReservationSchema, unavailableCreditStatus, type CreditLedger } from "../advisory/credit-trial";
// Narrow contract for the pending Lovable-managed migration; no generated types edited by hand.
// Runtime validation means missing or mismatched RPCs fail closed. Remove bridge once types regenerate.
type TrialDb = Database & {public:{Functions:{
  director_advisory_credit_status:{Args:Record<PropertyKey,never>;Returns:Json};
  director_advisory_credit_reserve:{Args:{_actor:string;_request_id:string;_scope:string;_input_bound:number;_output_bound:number};Returns:Json};
  director_advisory_credit_settle:{Args:{_actor:string;_request_id:string;_input_tokens:number|null;_output_tokens:number|null};Returns:undefined};
}}};
const trialClient=(client:SupabaseClient<Database>)=>client as unknown as SupabaseClient<TrialDb>;
export async function loadCreditTrialStatus(client:SupabaseClient<Database>){
  try{
    const result=await trialClient(client).rpc("director_advisory_credit_status");
    if(result.error)return unavailableCreditStatus;
    const parsed=creditStatusSchema.safeParse(result.data);
    return parsed.success?parsed.data:unavailableCreditStatus;
  }catch{return unavailableCreditStatus;}
}
export function creditLedger(actor:string):CreditLedger{
  return {
    async reserve({requestId,scope,inputBound,outputBound}){
      const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
      const result=await trialClient(supabaseAdmin).rpc("director_advisory_credit_reserve",{
        _actor:actor,_request_id:requestId,_scope:scope,_input_bound:inputBound,_output_bound:outputBound});
      if(result.error)throw new Error("Credit reservation failed; no model request made.");
      return creditReservationSchema.parse(result.data);
    },
    async settle({requestId,inputTokens,outputTokens}){
      const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
      const result=await trialClient(supabaseAdmin).rpc("director_advisory_credit_settle",{
      // Generated RPC types cannot express nullable arguments; null is intentional and settles as UNKNOWN.
        _actor:actor,_request_id:requestId,_input_tokens:inputTokens as number,_output_tokens:outputTokens as number});
      if(result.error)throw new Error("Credit settlement failed; reservation remains charged.");
    }
  };
}
