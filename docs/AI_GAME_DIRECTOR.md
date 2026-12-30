# AI Game Director V0.1

## Purpose and scope

An isolated, dormant internal management foundation at `/admin/game-director`, with sign-in at `/admin/login`. Public pages have no Director links. Existing games, worlds, daily selection, scores and saved games are independent. The interface is English.

V0.1 supports persistent generic rule drafts, immutable versions, confirmed JSON import, audited JSON export, optional draft policies, capability inspection and manually triggered readiness records. It does not generate content or implement game-specific rules. Generation, scheduling and publishing are hard-disabled; AI budget is zero. No AI SDK, model, key, external AI request, player tracking or automatic publication was added.

## Actual files and boundaries

- `src/director/types.ts`: serializable registry and readiness contracts.
- `src/director/schemas.ts`: strict envelopes, bounded JSON, locked settings.
- `src/director/settings-import.ts`: settings envelope validation.
- `src/director/config.ts`: safe defaults with unresolved policies set to null.
- `src/director/registry.ts`: metadata projection of the existing catalog.
- `src/director/readiness.ts`, `orchestrator.ts`: deterministic readiness; unavailable future stages.
- `src/director/adapters/types.ts`: optional future implementation contracts.
- `src/director/providers/types.ts`, `disabled.ts`: fail-closed provider without network calls.
- `src/director/authorization.ts`: pure authorization policy, not a browser authority.
- `src/director/server/authorization.server.ts`: fresh identity verification and protected role check using the caller's client.
- `src/director/server/repository.server.ts`: RLS reads and bounded, trusted mutations.
- `src/director/queries.ts`: request/user-scoped query keys, no retained administrative query cache.
- `src/lib/director.functions.ts`: six authenticated RPC declarations; server-only helpers loaded inside handlers.
- `src/components/director/`: `DirectorLogin.tsx`, `DirectorAccessDenied.tsx`, `DirectorDashboard.tsx`, `RuleEditor.tsx`.
- `src/routes/admin.tsx`: separate client-rendered, guarded internal layout and identity-change invalidation.
- `src/routes/admin.login.tsx`, `admin.game-director.tsx`: internal sign-in and five-section control center.
- `src/test/director.test.ts`, `director-security.test.ts`, `director-database.test.ts`: unit, mocked authorization, opt-in live isolation tests.

Lovable Cloud generated `src/integrations/supabase/*`, public connection configuration and the bearer attacher in `src/start.ts`. Error and CSRF middleware were preserved, along with `src/server.ts`, per-request QueryClient and Vite setup. Never edit integration types, routeTree or migration journals manually.

The static `/admin` layout does not match `/$world`. Its SSR output contains no administrative data (`ssr: false`). The layout checks verified identity and a server authorization function before loading the Director. Every privileged server function independently runs `requireSupabaseAuth`, verifies the current account with `getUser`, and checks `has_role` through the caller's RLS client. Responses use `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`. All internal route metadata is noindex/nofollow. These indexing controls are not authorization.

## Authoritative catalog

`src/games/catalog.ts` remains the only maintained list. `projectRegistry(catalog)` strips React components and returns ID, name, description, category and current world. No authoritative names/worlds/categories are persisted in Director tables. New catalog entries automatically appear as unconfigured. The server only accepts existing IDs. Olympus and Hades are read-only metadata, not difficulty assumptions.

All five current games are playable through their existing implementation but not Director-ready. A stored draft is not validated gameplay, an approval, or an active configuration. No actual game adapter is registered.

The existing ArtAuction catalog entry required a component wrapper to satisfy its distinct optional date-prop signature. Existing dataset property accesses and tests had strict TypeScript errors; only type-safe access/narrowing was adjusted, without changing gameplay.

## Configuration and import/export

Rule envelope:

```json
{
  "schemaVersion": 1,
  "kind": "game-rule-draft",
  "gameId": "math-decide",
  "description": "",
  "rules": {}
}
```

This is an empty example, not a game rule. JSON is inert data; never evaluate it. Root fields are strict. Roles, record ownership, timestamps, version, approval and activation fields are rejected. Input limit: 65,536 UTF-8 bytes, depth 12, 10,000 nodes; prototype-related keys and non-JSON values are rejected. Rules must be a plain object. Description limit: 2,000 characters. Structural feedback never claims game-specific validation.

Administrators select a game (or edit a saved version), paste JSON, validate it, explicitly confirm, then save a new version. Server repeats identity, role, size, structure and catalog checks. The database allocates the version under a per-game advisory transaction lock and atomically writes the draft and audit event. Timestamps and ownership come from trusted code/database, not the input. Editing never mutates an existing version.

Settings envelope uses `kind: "director-settings-draft"`, `schemaVersion: 1` and a strict `settings` object validated by `settingsSchema`. Flags remain false, human approval remains true, budget remains zero and status remains STANDBY. Only the four optional draft policy objects are persisted through settings import: difficultySystem, worldPolicy, weeklySchedule, repetitionPolicy. They are not executable and do not affect existing games.

JSON export returns a selected rule envelope or settings envelope after authorization and audit. The UI exposes a read-only field for copying JSON, not a file download. It exports no credentials, users, tokens or audit identities. Use this JSON in an external design workflow; import a revised envelope as another draft. Full-table bulk export is intentionally absent.

## Tables and database security

Lovable-managed migrations:

- `0000_game_director_foundation`: tables, RLS, role check, transactional mutations.
- `0001_director_operational_summary`: aggregate actual operational counts.
- `0002_director_immutable_versions_export`: immutable versions and nullable settings-export reference.
- `0003_director_explicit_privilege_boundary`: explicit removal of inherited/default anonymous and authenticated write privileges.

Application objects:

| Table | Purpose | Browser access |
| --- | --- | --- |
| `user_roles` | Explicit owner-provisioned admin membership | Signed-in users read only their own roles; no browser writes |
| `game_director_settings` | Singleton locked defaults and optional draft policy | Admin-only SELECT |
| `game_director_rule_versions` | Non-executable immutable drafts with per-game version uniqueness | Admin-only SELECT |
| `game_director_audit_log` | Actual operations and safe metadata | Admin-only SELECT |
| `game_director_runs` | Actual manually initiated readiness checks, zero AI count/cost | Admin-only SELECT |

All tables enable RLS. No anonymous table privileges exist. Authenticated clients cannot directly insert/update/delete operational data or memberships, including administrators. Service role is reserved for trusted, already-authorized server operations and explicit owner administration. Role lookup uses a constrained security-definer `has_role` to avoid recursive RLS, with no public/anonymous execution. Data reads use the caller's client, not a privileged client.

Server-only service-role RPCs `director_save_draft`, `director_save_policy`, `director_record_readiness` and `director_record_export` verify membership again and write audit records transactionally. The browser cannot execute them. `director_summary` is security-invoker, admin-checked and RLS-scoped. Version UPDATE/DELETE is blocked by a trigger. Approval is unavailable and database status is constrained to DRAFT. Future approved/archive lifecycle requires a deliberate managed schema change; no approval functionality is operational today.

Database constraints prevent enabling AI, schedules, publishing, positive AI budget, non-STANDBY settings or nonzero recorded AI use in this version. Persistent copies of arbitrary game metadata and speculative content/analytics/vector/schedule tables are absent.

History reads are paged in groups of 25 with exact counts and stable ordering. Registry completeness and AI totals come from database aggregation, not a truncated history page.

## First-administrator provisioning

No real administrator was automatically created or assigned. Owner action is required:

1. In the project's Lovable editor, open **More → Users → Add user → Create new user**. Enter the real internal administrator email and a strong password, deliver it privately, and copy that account's UUID. Do not paste passwords into project chat or GitHub. Public sign-up is disabled; creating this account does not grant administrator privileges.
2. Open **More → Database**, find `user_roles`, and add a row with that exact UUID in `user_id` and `admin` in `role`. Leave the generated `id` alone. Only the project owner/trusted Cloud management should provision this table. If using a trusted SQL operation, the equivalent is below; replace the descriptive placeholder with the verified account UUID, not an email or arbitrary user.

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<verified-admin-account-uuid>', 'admin');
```

3. Open the preview or published origin followed by `/admin/login`, sign in with that provisioned account, then access `/admin/game-director`. There is no public login button or player registration requirement. The app is not published by this implementation.
4. To revoke access, remove that account's `admin` row from `user_roles` through trusted Cloud management. Subsequent protected operations independently recheck membership and fail. Delete the user separately through More → Users if the account itself should no longer exist. Do not edit `auth.users` directly.

```sql
DELETE FROM public.user_roles
WHERE user_id = '<verified-admin-account-uuid>' AND role = 'admin';
```

The internal login does not include self-service registration or password recovery. The owner manages these accounts through Cloud Users. Email/password is enabled, public signup and anonymous accounts disabled, confirmation defaults retained. No social provider, workspace-wide privilege or first-visitor admin grant was added.

## Readiness and future adapters

Readiness reports missing configuration, actual implementation methods, approval, disabled provider and unavailable scheduling/publishing. It does not trust editable capability labels. V0.1 always blocks production, including games with draft rules. A manual check stores real results and a linked audit event; it never modifies public data or calls AI.

To add an adapter in GitHub: implement the small contracts in `src/director/adapters/types.ts`, resolve an existing stable catalog ID, add focused validators/tests, and explicitly wire the implementation into the readiness/server orchestration path. A READY label alone is insufficient. Future executable mechanics are reviewed TypeScript code, never imported scripts. Production readiness and lifecycle restrictions must be deliberately updated together with server and database controls.

Future stages remain NOT_IMPLEMENTED (historical analysis, planning, validation, difficulty, repetition, human review) or DISABLED (generation, publishing). The disabled provider throws before any network access. Future AI calls must use Lovable AI Gateway with its current approved SDK guidance and server-only credentials; choose no model/key until separately authorized. Do not transmit player data to external AI services.

Future weekly workflows should invoke an authenticated, explicitly implemented Director backend entry using Lovable's current managed scheduling guidance. No day/time, task count, difficulty progression, schedule or cron is selected here. Existing Berlin/UTC date logic stays independent.

Future memory extension points: content/version history, fingerprints, structural/semantic repetition, historical planning, difficulty calibration and aggregate gameplay analytics. Add persistent tables only when a real implemented workflow needs them. There is no vector store or player analytics integration.

## GitHub maintenance, disabling and rollback

Add a game through the existing catalog, not a second registry. Evolve strict envelopes with explicit schema versions; do not silently reinterpret old drafts. Changes to rules/policies can be made using the confirmed JSON workflow. Executable adapters, capabilities and orchestration need reviewed source changes and tests. Database, RLS, account settings and generated integration files require Lovable-managed infrastructure. Do not edit migrations, generated routeTree, generated database types, public keys or secrets by hand.

To disable safely, revoke administrator memberships; all public games remain usable. To remove the feature in a reviewed change, remove only the admin routes and Director imports/modules, let routing regenerate, and retire Director schema through Lovable. Preserve public game modules, catalog, worlds, player storage and existing middleware. Do not rewrite published history or delete applied migration records. No public game reads Director state, so an unavailable Director is not a gameplay dependency.

## Verification and known limits

Baseline: 50 existing tests passed. Added 24 unit/mock tests pass. Opt-in `director-database.test.ts` has 11 live assertions, exercised both with a provisioned temporary test administrator and after revocation. It uses TEST_DIRECTOR_BASE_URL, TEST_DIRECTOR_PUBLIC_KEY, TEST_DIRECTOR_TOKEN and TEST_DIRECTOR_ROLE_MODE=admin/nonadmin; keep token values out of Git and command output. Normal suite skips these integration checks without an explicit environment. Mock authorization tests are not RLS proof.

Browser verification: public homepage and all five game URLs load; wrong-world Synonyms URL redirects; anonymous Director visits go to private sign-in; a real nonadmin is denied. A temporary admin exercised the registry, malformed/privileged input rejection, explicit confirmation, persisted drafts, new versions, reload, audited exports, blocked readiness, settings round-trip, activation rejection, mobile layout and sign-out. The test account's admin membership was revoked afterward. Two empty non-executable verification draft versions and six actual audit operations remain intentionally as test evidence; one real readiness run recorded zero AI requests and zero cost. These are not invented production rules or metrics.

Live tests verified anonymous data denial, admin RLS reads, nonadmin empty private reads, blocked direct settings writes, inaccessible trusted mutation RPCs and aggregate authorization. A first pass exposed inherited default database grants; the explicit privilege-boundary migration corrected them, and both live modes subsequently passed. The owner account's login/password lifecycle is not tested because no real owner account was provisioned. Concurrent version allocation is serialized in SQL but not stress-tested.

Final verification: `bun run build` succeeded; the standard suite passed 74 tests (11 opt-in live tests skipped without credentials). The live suite passed all 11 assertions separately in each role mode. Current generated build/typecheck entries are clean. The project-wide lint command reports pre-existing formatting errors, principally the existing art question bank and Synonyms files; unrelated data was not reformatted. Focused Director lint passes. Minor pre-existing strict TypeScript errors were corrected through access/narrowing only. There are no new public routes, links, player metrics, scheduled tasks, AI calls or content publication.
