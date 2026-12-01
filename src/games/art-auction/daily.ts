import { artworks, type Artwork } from "./artworks";

const millisecondsPerDay = 24 * 60 * 60 * 1_000;
const scheduleStart = Date.UTC(2026, 11, 1);

export function getDailyArtworks(date: Date = new Date()): readonly [Artwork, Artwork] | null {
  const today = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dayNumber = Math.floor((today - scheduleStart) / millisecondsPerDay);
  if (dayNumber < 0) return null;

  const firstArtworkIndex = dayNumber * 2;
  const first = artworks[firstArtworkIndex];
  const second = artworks[firstArtworkIndex + 1];
  return first && second ? [first, second] : null;
}
