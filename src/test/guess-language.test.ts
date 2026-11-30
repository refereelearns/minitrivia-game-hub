import { describe, expect, it } from "vitest";
import {
  answer,
  done,
  lives,
  next,
  questionsFor,
  scoreDistance,
  totalScore,
  today,
  type Run,
} from "@/games/guess-language/daily";
import { closestArea, countryById } from "@/games/guess-language/map";
import { areasByLanguage } from "@/games/guess-language/regions";

describe("Guess the Language", () => {
  it("creates ten stable daily questions with mapped territories and explanations", () => {
    expect(today(new Date("2026-11-27T23:00Z"))).toBe("2026-11-28");
    const first = questionsFor("2026-11-28");
    expect(first).toHaveLength(10);
    expect(questionsFor("2026-11-28")).toEqual(first);
    expect(questionsFor("2026-11-29")).not.toEqual(first);
    for (const ids of Object.values(areasByLanguage))
      expect(ids.every((id) => countryById.has(id))).toBe(true);
    for (const question of first) {
      expect(question.countryIds.length).toBeGreaterThan(0);
      expect(areasByLanguage[question.language]).toEqual(question.countryIds);
      expect(question.countryIds.every((id) => countryById.has(id))).toBe(true);
      expect(question.explanation.length).toBeGreaterThan(0);
    }
  });

  it("measures distance to the nearest qualifying territory and scores linearly", () => {
    const newYorkToFrenchArea = closestArea(-74.006, 40.7128, areasByLanguage["French"]!);
    expect(newYorkToFrenchArea.countryName).toBe("Canada");
    expect(newYorkToFrenchArea.distanceKm).toBeGreaterThan(0);
    expect(newYorkToFrenchArea.distanceKm).toBeLessThan(1000);
    expect(closestArea(2.3522, 48.8566, areasByLanguage["French"]!).distanceKm).toBe(0);
    expect(scoreDistance(0)).toBe(1000);
    expect(scoreDistance(10000)).toBeGreaterThan(0);
    expect(scoreDistance(Math.PI * 6371.0088)).toBe(0);
  });

  it("records scores, advances rounds and ends after three guesses outside the areas", () => {
    let day = "2026-11-28";
    let foundFrenchRound = false;
    for (let offset = 0; offset < 400 && !foundFrenchRound; offset++) {
      foundFrenchRound = questionsFor(day)[0]!.language === "French";
      if (foundFrenchRound) break;
      day = new Date(Date.parse(day + "T00:00:00Z") + 86400000).toISOString().slice(0, 10);
    }
    expect(foundFrenchRound).toBe(true);
    let run: Run = { day, answers: [], awaitingNext: false };
    run = answer(
      run,
      -74.006,
      40.7128,
      closestArea(-74.006, 40.7128, questionsFor(day)[0]!.countryIds),
    );
    expect(run.answers[0]!.closestCountryName).toBe("Canada");
    expect(run.answers[0]!.points).toBeGreaterThan(900);
    expect(totalScore(run)).toBe(run.answers[0]!.points);
    expect(lives(run)).toBe(2);
    expect(
      answer(run, 2.3522, 48.8566, closestArea(2.3522, 48.8566, questionsFor(day)[0]!.countryIds)),
    ).toBe(run);
    run = next(run);

    for (let i = 1; i <= 2; i++) {
      run = answer(run, 0, 0, closestArea(0, 0, questionsFor(day)[run.answers.length]!.countryIds));
      if (i < 2) run = next(run);
    }
    expect(lives(run)).toBe(0);
    expect(done(run)).toBe(true);
  });
});
