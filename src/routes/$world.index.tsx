import { createFileRoute } from "@tanstack/react-router";
import { GameShelf } from "@/components/hub/Arcade";
import { gamesForWorld } from "@/games/catalog";
import { isWorldId, worlds } from "@/worlds/config";

export const Route = createFileRoute("/$world/")({
  head: ({ params }) => {
    const w = isWorldId(params.world) ? worlds[params.world] : undefined;
    const title = w ? `${w.name} — minitrivia` : "minitrivia";
    const desc = w ? `${w.title}. ${w.tagline}` : "Daily trivia games.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
      ],
    };
  },
  component: WorldPage,
});

function WorldPage() {
  const { worldConfig: w } = Route.useRouteContext();
  const games = gamesForWorld(w.id);
  return (
    <div className="world-hub">
      <section className="world-hero">
        <p className="world-hero-name">{w.name}</p>
        <h1>{w.title}</h1>
        <p className="world-hero-tagline">{w.tagline}</p>
      </section>
      <GameShelf games={games} title={`${w.name} games`} />
    </div>
  );
}
