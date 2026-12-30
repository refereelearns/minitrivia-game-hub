/**
 * GAME CATALOG — the single list of all games. World pages read from here.
 * Add a game: append an entry. Its `view` is the game's own module
 * (see src/games/modules/). Change `world` to move it between worlds.
 */
import { createElement, type ComponentType } from "react";
import type { WorldId } from "@/worlds/config";
import { PlaceholderGame } from "./modules/PlaceholderGame";

import { MathDecide } from "./math-decide/MathDecide";
import { GuessLanguage } from "./guess-language/GuessLanguage";
import { ArtAuction } from "./art-auction/ArtAuction";
import { Synonyms } from "./synonyms/Synonyms";
import { EstimateTheSummit } from "./olympus-estimates/EstimateTheSummit";

export interface GameViewProps {
  game: GameEntry;
}

export interface GameEntry {
  id: string; // stable, used in the URL
  name: string;
  description: string;
  category: string;
  artwork: string;
  world: WorldId;
  view: ComponentType<GameViewProps>;
}

export const catalog: GameEntry[] = [
  {
    id: "synonyms",
    name: "Synonyms",
    description: "Find a rare synonym or related word in today's daily challenge.",
    category: "Language",
    artwork: "/pixel/dictionary.png",
    world: "olympus",
    view: Synonyms,
  },
  {
    id: "estimate-the-summit",
    name: "Estimate the Summit",
    description:
      "Estimate facts across changing topics; closer guesses earn more points, with sources for every answer.",
    category: "Numbers",
    artwork: "/pixel/summit.png",
    world: "olympus",
    view: EstimateTheSummit,
  },
  {
    id: "math-decide",
    name: "Math Decide",
    description: "Pick the larger value before time runs out. A fresh challenge every day.",
    category: "Numbers",
    artwork: "/pixel/calculator.png",
    world: "hades",
    view: MathDecide,
  },
  {
    id: "guess-the-language",
    name: "Guess the Language",
    description:
      "Identify each language and score points based on your distance from its official territories.",
    category: "Language",
    artwork: "/pixel/globe.png",
    world: "hades",
    view: GuessLanguage,
  },
  {
    id: "art-auction",
    name: "Masterpiece or Millions?",
    description: "Guess the artist, era and documented auction price of famous artworks.",
    category: "Art",
    artwork: "/pixel/gallery.png",
    world: "hades",
    view: () => createElement(ArtAuction),
  },
];

export function gamesForWorld(world: WorldId, list: GameEntry[] = catalog) {
  return list.filter((g) => g.world === world);
}

export function findGame(id: string, list: GameEntry[] = catalog) {
  return list.find((g) => g.id === id);
}
