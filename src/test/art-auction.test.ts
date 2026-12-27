import { describe, expect, it } from "vitest";
import { artworks } from "@/games/art-auction/artworks";
import { getDailyArtworks } from "@/games/art-auction/daily";
import { priceEstimateInUsd, scoreGuess } from "@/games/art-auction/scoring";

describe("art auction scoring", () => {
  it("awards 100 points only for the correct artist", () => {
    const question = artworks[0]!.questions[0]!;
    expect(scoreGuess(question, question.answer)).toBe(100);
    expect(scoreGuess(question, question.answer + 1)).toBe(0);
  });

  it("scores year estimates by distance, up to 150 points", () => {
    const question = artworks[0]!.questions[1]!;
    expect(scoreGuess(question, 1893)).toBe(150);
    expect(scoreGuess(question, 1943)).toBe(100);
    expect(scoreGuess(question, 2043)).toBe(1);
    expect(scoreGuess(question, 2044)).toBe(0);
    expect(scoreGuess(question, 1743)).toBe(1);
    expect(scoreGuess(question, 1742)).toBe(0);
  });

  it("scores price estimates proportionally, up to 250 points", () => {
    const question = artworks[1]!.questions[2]!;
    expect(scoreGuess(question, 450_312_500)).toBe(250);
    expect(scoreGuess(question, 225_156_250)).toBe(125);
    expect(scoreGuess(question, 0)).toBe(0);
  });

  it("converts a short price estimate to USD using the chosen scale", () => {
    expect(priceEstimateInUsd(119.9, "million")).toBe(119_900_000);
    expect(priceEstimateInUsd(450.3125, "million")).toBe(450_312_500);
  });

  it("gives each daily artwork 500 points across its three questions", () => {
    for (const artwork of artworks) {
      expect(artwork.questions.reduce((sum, question) => sum + question.points, 0)).toBe(500);
    }
  });

  it("uses each artwork only once and stops when the pool runs out", () => {
    const firstDay = new Date("2026-12-01T12:00:00Z");
    const pairs = Array.from({ length: Math.floor(artworks.length / 2) }, (_, offset) => {
      const date = new Date(firstDay.getTime() + offset * 24 * 60 * 60 * 1_000);
      return getDailyArtworks(date);
    });
    const usedTitles = pairs.flatMap((pair) => pair?.map((artwork) => artwork.title) ?? []);

    expect(pairs).toHaveLength(Math.floor(artworks.length / 2));
    expect(getDailyArtworks(new Date("2026-12-12T12:00:00Z"))).not.toBeNull();
    expect(getDailyArtworks(new Date("2026-12-20T12:00:00Z"))).not.toBeNull();
    expect(usedTitles).toHaveLength(artworks.length - (artworks.length % 2));
    expect(new Set(usedTitles).size).toBe(usedTitles.length);
    expect(getDailyArtworks(new Date("2026-12-28T12:00:00Z"))).toBeNull();
  });
});
