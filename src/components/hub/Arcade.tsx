import { Link } from "@tanstack/react-router";
import type { GameEntry } from "@/games/catalog";
import { worlds, type WorldId } from "@/worlds/config";
import { WorldSwitch } from "./WorldSwitch";

export function ArcadeHeader({ active }: { active?: WorldId }) {
  return (
    <header className="arcade-header">
      <div className="arcade-header-inner">
        <Link to="/" className="arcade-brand" aria-label="minitrivia — Choose your world">
          <img src="/pixel/summit.png" alt="" width="42" height="42" />
          <span>minitrivia</span>
        </Link>
        <WorldSwitch active={active} />
      </div>
    </header>
  );
}

export function GameShelf({ games, title }: { games: GameEntry[]; title: string }) {
  return (
    <section className="game-shelf" aria-label={title}>
      <h2>
        <img src="/pixel/trophy.png" alt="" width="34" height="34" />
        {title}
      </h2>
      {games.length === 0 ? (
        <p>No games here yet.</p>
      ) : (
        <ul className="game-tiles">
          {games.map((game) => (
            <li key={game.id}>
              <Link
                to="/$world/$gameId"
                params={{ world: game.world, gameId: game.id }}
                className="game-tile"
                data-game={game.id}
              >
                <span className="game-tile-art">
                  <img src={game.artwork} alt="" width="130" height="130" />
                </span>
                <span className="game-tile-copy">
                  <span className="game-tile-category">{game.category}</span>
                  <span className="game-tile-name">{game.name}</span>
                  <span className="game-tile-world">{worlds[game.world].name}</span>
                  <span className="game-tile-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
