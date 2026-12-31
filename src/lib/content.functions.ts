import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { contentGameIdSchema } from "./content-contract";
// Public, read-only, current day only. No Director or privileged credentials in client code.
export const getPublicDailyContent=createServerFn({method:"GET"})
 .inputValidator(z.object({gameId:contentGameIdSchema}).strict())
 .handler(async ({data})=>{
   const {loadPublicDailyContent}=await import("./content-delivery.server");
   return loadPublicDailyContent(data.gameId);
 });
