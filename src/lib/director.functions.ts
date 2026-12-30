import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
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
