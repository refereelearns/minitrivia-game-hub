import { Link, createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { findGame, gamesForWorld } from "@/games/catalog";

export const Route = createFileRoute("/$world/$gameId")({
  beforeLoad: ({ params }) => {
    const game = findGame(params.gameId);
    if (!game) throw notFound();
    // The catalog decides the world; a mismatching URL goes to the right one.
    if (game.world !== params.world) {
      throw redirect({ to: "/$world/$gameId", params: { world: game.world, gameId: game.id } });
    }
  },
  head: ({ params }) => {
    const game = findGame(params.gameId);
    const title = game ? `${game.name} — minitrivia` : "Game — minitrivia";
    const desc = game?.description ?? "A minitrivia game.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
      ],
    };
  },
  component: GamePage,
});

function GamePage() {
  const { worldConfig: w } = Route.useRouteContext();
  const { gameId } = Route.useParams();
  const game = findGame(gameId)!;
  const View = game.view;
  const worldGames = gamesForWorld(game.world);
  const nextGame = worldGames[worldGames.findIndex((entry) => entry.id === game.id) + 1];
  return (
    <div className="game-page">
      <nav className="game-navigation" aria-label="Game navigation">
        <Link
          to="/$world"
          params={{ world: game.world }}
          className="inline-flex items-center gap-1 rounded-full bg-world-surface px-4 py-2 text-sm font-semibold text-world-surface-ink backdrop-blur-md outline-none focus-visible:ring-2 focus-visible:ring-world-accent"
        >
          ← Back to {w.name}
        </Link>
        {nextGame ? (
          <Link
            to="/$world/$gameId"
            params={{ world: nextGame.world, gameId: nextGame.id }}
            className="inline-flex items-center gap-1 rounded-full bg-world-surface px-4 py-2 text-sm font-semibold text-world-surface-ink backdrop-blur-md outline-none focus-visible:ring-2 focus-visible:ring-world-accent"
          >
            Next: {nextGame.name} →
          </Link>
        ) : (
          <Link
            to="/$world"
            params={{ world: game.world }}
            className="inline-flex items-center gap-1 rounded-full bg-world-surface px-4 py-2 text-sm font-semibold text-world-surface-ink backdrop-blur-md outline-none focus-visible:ring-2 focus-visible:ring-world-accent"
          >
            Back to {w.name} →
          </Link>
        )}
      </nav>
      <article className="game-card w-full rounded-3xl bg-world-surface p-5 text-world-surface-ink shadow-xl backdrop-blur-md sm:p-8 lg:p-10">
        <header className="game-heading">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{game.category}</p>
          <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">{game.name}</h1>
          <p className="game-description mt-3 text-lg opacity-85">{game.description}</p>
        </header>
        <div className="game-play mt-8 border-t border-current/15 pt-6">
          <View game={game} />
        </div>
      </article>
    </div>
  );
}
