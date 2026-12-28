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
        <Link to="/$world" params={{ world: game.world }} className="arcade-button">
          ← Back to {w.name}
        </Link>
        {nextGame ? (
          <Link
            to="/$world/$gameId"
            params={{ world: nextGame.world, gameId: nextGame.id }}
            className="arcade-button"
          >
            Next: {nextGame.name} →
          </Link>
        ) : (
          <Link to="/$world" params={{ world: game.world }} className="arcade-button">
            Back to {w.name} →
          </Link>
        )}
      </nav>
      <article className="game-card" data-game={game.id}>
        <header className="game-heading">
          <img src={game.artwork} alt="" width="96" height="96" />
          <div>
            <p className="game-tile-category">{game.category}</p>
            <h1>{game.name}</h1>
            <p className="game-description">{game.description}</p>
          </div>
        </header>
        <div className="game-play">
          <View game={game} />
        </div>
      </article>
    </div>
  );
}
