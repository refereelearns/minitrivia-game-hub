// Pure policy used by the server; it never trusts browser state or profile metadata.
export function assertAdministrator(
  userId: string | null,
  hasAdminRole: boolean,
): asserts userId is string {
  if (!userId) throw new Error("Authentication required.");
  if (!hasAdminRole) throw new Error("Administrator access required.");
}
