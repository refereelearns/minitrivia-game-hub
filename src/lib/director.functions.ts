import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { askSchema, decisionInputSchema, scopeSchema } from "@/director/advisory/schemas";
const pageSchema = z.object({ page: z.number().int().min(1).max(100000) }).strict();
const importSchema = z.object({ text: z.string().max(65536), confirmed: z.literal(true) }).strict();
export const getDirectorAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    return { authorized: true };
  });
export const getDirector = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(pageSchema)
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { loadDirector } = await import("@/director/server/repository.server");
    return loadDirector(context.supabase, data.page);
  });
export const importDirectorRules = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(importSchema)
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { saveDraft } = await import("@/director/server/repository.server");
    return saveDraft(context.userId, data.text);
  });
export const importDirectorSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(importSchema)
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { savePolicy } = await import("@/director/server/repository.server");
    return savePolicy(context.userId, data.text);
  });
export const runDirectorReadiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { recordReadiness } = await import("@/director/server/repository.server");
    return recordReadiness(context.supabase, context.userId);
  });
export const exportDirectorJson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid().nullable() }).strict())
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { exportDirector } = await import("@/director/server/repository.server");
    return exportDirector(context.supabase, context.userId, data.id);
  });
export const getDirectorAdvisory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ scope: scopeSchema }).strict())
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { loadAdvisory } = await import("@/director/server/advisory.server");
    return loadAdvisory(context.supabase, data.scope);
  });
export const askDirectorAdvisor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(askSchema)
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { askAdvisor } = await import("@/director/server/advisory.server");
    return askAdvisor(context.supabase, context.userId, data);
  });
export const recordDirectorDecision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(decisionInputSchema)
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { recordDecision } = await import("@/director/server/advisory.server");
    return recordDecision(context.userId, data);
  });

/** Manual, read-only, administrator-scoped weekly preview. No database or AI writes. */
export const getDirectorProductionPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).strict())
  .handler(async ({ context, data }) => {
    const { requireDirectorAdministrator } = await import("@/director/server/authorization.server");
    await requireDirectorAdministrator(context.supabase, context.userId);
    const { previewWeeklyProduction } = await import("@/director/production/preview.server");
    const { nextMonday, dayNumber } = await import("@/director/production/calendar");
    const next = nextMonday(new Date());
    const week = data.week ?? next;
    if (dayNumber(week) < dayNumber(next) || dayNumber(week) > dayNumber(next) + 56)
      throw new Error("Preview week must be within the next eight weeks.");
    return previewWeeklyProduction(week);
  });

/** Read-only Math Decide v1 draft preview. No AI, persistent writes or publication. */
export const getMathV1DraftPreview = createServerFn({ method:"POST" })
 .middleware([requireSupabaseAuth])
 .inputValidator(z.object({week:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()}).strict())
 .handler(async ({context,data})=>{
   const {requireDirectorAdministrator}=await import("@/director/server/authorization.server");
   await requireDirectorAdministrator(context.supabase,context.userId);
   const {nextMonday,dayNumber}=await import("@/director/production/calendar");
   const next=nextMonday(new Date()),week=data.week??next;
   if(dayNumber(week)<dayNumber(next)||dayNumber(week)>dayNumber(next)+56)
     throw new Error("Preview week must be within the next eight weeks.");
   const {previewMathV1}=await import("@/director/production/math-v1-preview.server");
   return previewMathV1(context.supabase,week);
 });

/** Universal manual publishing workflow. Every operation requires a fresh administrator. */
export const listDirectorPublishing=createServerFn({method:"GET"})
 .middleware([requireSupabaseAuth])
 .inputValidator(z.object({gameId:z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/)}).strict())
 .handler(async ({context,data})=>{
   const {requireDirectorAdministrator}=await import("@/director/server/authorization.server");
   await requireDirectorAdministrator(context.supabase,context.userId);
   const {listPublishing}=await import("@/director/publishing/service.server");
   return listPublishing(context.supabase,data.gameId);
 });
export const loadDirectorPublishingDraft=createServerFn({method:"GET"})
 .middleware([requireSupabaseAuth])
 .inputValidator(z.object({id:z.string().uuid()}).strict())
 .handler(async ({context,data})=>{
   const {requireDirectorAdministrator}=await import("@/director/server/authorization.server");
   await requireDirectorAdministrator(context.supabase,context.userId);
   const {getPublishingDraft}=await import("@/director/publishing/service.server");
   return getPublishingDraft(context.supabase,data.id);
 });
export const generateDirectorPublishingDraft=createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .inputValidator(z.object({gameId:z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/),week:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),excludedWords:z.array(z.string().regex(/^[a-z]+(?:-[a-z]+)*$/).max(40)).max(100).optional()}).strict())
 .handler(async ({context,data})=>{
   const {requireDirectorAdministrator}=await import("@/director/server/authorization.server");
   await requireDirectorAdministrator(context.supabase,context.userId);
   const {generatePublishingDraft}=await import("@/director/publishing/service.server");
   return generatePublishingDraft(context.supabase,context.userId,data.gameId,data.week,data.excludedWords);
 });
export const approveDirectorPublishingDraft=createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .inputValidator(z.object({id:z.string().uuid(),digest:z.string().regex(/^[0-9a-f]{64}$/),confirmed:z.literal(true),reviewedItemIds:z.array(z.string().min(1).max(200)).max(100).optional()}).strict())
 .handler(async ({context,data})=>{
   const {requireDirectorAdministrator}=await import("@/director/server/authorization.server");
   await requireDirectorAdministrator(context.supabase,context.userId);
   const {approvePublishingDraft}=await import("@/director/publishing/service.server");
   return approvePublishingDraft(context.supabase,context.userId,data);
 });
