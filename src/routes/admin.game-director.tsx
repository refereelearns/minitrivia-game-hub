import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { directorQuery } from "@/director/queries";
import { DirectorDashboard } from "@/components/director/DirectorDashboard";
import { DirectorAccessDenied } from "@/components/director/DirectorAccessDenied";
export const Route = createFileRoute("/admin/game-director")({
  validateSearch: z.object({
    section: z.string().default("overview").catch("overview"),
    page: z.number().default(1).catch(1),
    scope: z.string().default("global").catch("global"),
  }),
  loaderDeps: ({ search }) => ({
    page: Math.min(100000, Math.max(1, Math.floor(search.page) || 1)),
  }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(directorQuery(deps.page)),
  head: () => ({
    meta: [
      { title: "AI Game Director V0.2 — minitrivia" },
      { name: "description", content: "Internal dormant game management foundation." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "AI Game Director V0.2" },
      { property: "og:description", content: "Internal dormant game management foundation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DirectorDashboard,
  errorComponent: DirectorAccessDenied,
  notFoundComponent: () => <p>Director page not found.</p>,
  pendingComponent: () => <p>Loading internal Director…</p>,
});
