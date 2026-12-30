import { createFileRoute } from "@tanstack/react-router";
import { DirectorLogin } from "@/components/director/DirectorLogin";
export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Administrator sign in — minitrivia" },
      { name: "description", content: "Private administrator access to minitrivia." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Administrator sign in — minitrivia" },
      { property: "og:description", content: "Private administrator access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DirectorLogin,
});
