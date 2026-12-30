import { setResponseHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { assertAdministrator } from "../authorization";
export async function requireDirectorAdministrator(
  client: SupabaseClient<Database>,
  userId: string,
) {
  setResponseHeader("Cache-Control", "private, no-store");
  setResponseHeader("X-Robots-Tag", "noindex, nofollow");
  // Revalidate identity, including a deleted/revoked user, independently of the UI.
  const user = await client.auth.getUser();
  if (user.error || user.data.user?.id !== userId) assertAdministrator(null, false);
  const role = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  assertAdministrator(userId, !role.error && role.data === true);
  return userId;
}
