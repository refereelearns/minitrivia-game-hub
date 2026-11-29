import { describe, expect, it } from "vitest";
import { artworks } from "@/games/art-auction/artworks";
import { priceEstimateInUsd, scoreGuess } from "@/games/art-auction/scoring";

describe("art auction scoring", () => {
  it("awards 200 points only for the correct artist", () => {
    const question = artworks[0]!.questions[0]!;
    expect(scoreGuess(question, question.answer)).toBe(200);
    expect(scoreGuess(question, question.answer + 1)).toBe(0);
  });

  it("scores year estimates by distance, up to 300 points", () => {
    const question = artworks[0]!.questions[1]!;
    expect(scoreGuess(question, 1893)).toBe(300);
    expect(scoreGuess(question, 1943)).toBe(200);
    expect(scoreGuess(question, 2043)).toBe(1);
    expect(scoreGuess(question, 2044)).toBe(0);
    expect(scoreGuess(question, 1743)).toBe(1);
    expect(scoreGuess(question, 1742)).toBe(0);
  });

  it("scores price estimates proportionally, up to 500 points", () => {
    const question = artworks[1]!.questions[2]!;
    expect(scoreGuess(question, 450_312_500)).toBe(500);
    expect(scoreGuess(question, 225_156_250)).toBe(250);
    expect(scoreGuess(question, 0)).toBe(0);
  });

  it("converts a short price estimate to USD using the chosen scale", () => {
    expect(priceEstimateInUsd(119.9, "million")).toBe(119_900_000);
    expect(priceEstimateInUsd(450.3125, "million")).toBe(450_312_500);
  });
});
