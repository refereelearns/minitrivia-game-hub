import { createFileRoute, Link } from "@tanstack/react-router";
import { ArcadeHeader, GameShelf } from "@/components/hub/Arcade";
import { catalog } from "@/games/catalog";
import { defaultWorld, worldOrder, worlds } from "@/worlds/config";

export const Route = createFileRoute("/")({
  component: WorldSelection,
  head: () => ({
    meta: [
      { title: "minitrivia — daily trivia in two worlds" },
      { name: "description", content: "Small daily trivia games across Olympus and Hades." },
      { property: "og:title", content: "minitrivia" },
      { property: "og:description", content: "Small daily trivia games across Olympus and Hades." },
    ],
  }),
});

function WorldSelection() {
  const { landscape } = worlds[defaultWorld];

  return (
    <div className="arcade-home">
      <ArcadeHeader />
      <main className="arcade-content">
        <section className="arcade-hero">
          <img
            src={landscape.wide}
            alt=""
            className="arcade-hero-landscape"
            style={{
              objectPosition: landscape.objectPosition,
              viewTransitionName: `portal-${defaultWorld}`,
            }}
            fetchPriority="high"
          />
          <div className="arcade-hero-copy">
            <h1>
              Your daily <br />
              challenge awaits
            </h1>
            <p>Explore Olympus and Hades. Play a fresh set of trivia games every day.</p>
            <div className="arcade-hero-actions">
              {worldOrder.map((id) => (
                <Link
                  key={id}
                  to="/$world"
                  params={{ world: id }}
                  viewTransition
                  className={
                    id === defaultWorld ? "arcade-button arcade-button-gold" : "arcade-button"
                  }
                >
                  Play {worlds[id].name} <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <GameShelf games={catalog} title="Daily games" />
      </main>
    </div>
  );
}
