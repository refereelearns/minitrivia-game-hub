import { setResponseHeader } from "@tanstack/react-start/server";
import { publicContentSchema } from "./content-contract";
export async function loadPublicDailyContent(gameId:string){
 setResponseHeader("Cache-Control","no-store");
 const {supabasePublic}=await import("@/integrations/supabase/client.server");
 const result=await supabasePublic.rpc("game_content_today",{_game_id:gameId});
 if(result.error)throw new Error("Daily content unavailable");
 const content=publicContentSchema.parse(result.data);
 // Return bounded serializable text, not admin metadata or arbitrary object graphs.
 return JSON.stringify(content);
}
