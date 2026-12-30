<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## minitrivia structure
- Games live only in `src/games/catalog.ts`; world pages filter it by `world` — never keep per-world game lists (single source of truth).
- Each world's name, colors, landscape and transition live in `src/worlds/config.ts`; the world-change animation is isolated in `src/worlds/transitions.tsx` so it can be swapped without touching routes or games.
- Landscape, foreground and UI are separate layers; text and controls are never baked into images.
- Route context must stay serializable: look up catalog entries (which hold components) by id in the component, not in `beforeLoad`.

## Director isolation
- Keep Director contracts and readiness in `src/director/`, server-only helpers in `*.server.ts`, and RPC declarations in `src/lib/director.functions.ts`; this isolates management from public gameplay and client bundles.
- Derive Director registry metadata from the existing catalog and persist only management data keyed by game ID; this prevents a second authoritative game list.
- Authorize every Director operation against verified identity and protected application roles before privileged access; route guards and workspace membership are not data authorization.
- Allocate immutable rule versions and audit records atomically through trusted database functions; imported JSON is inert configuration, never executable mechanics.
- Keep advisory AI in `src/director/advisory/` with its own policy, provider and usage ledger, and import the AI SDK only in its `gateway.server.ts`; this keeps advice separate from the locked production generation settings.
- Reserve advisory cost atomically in the database before any gateway call and fail closed on unknown price or usage; app-side checks alone cannot bound spend.
