import { describe, expect, it } from "vitest";
import {
  answer,
  done,
  next,
  questionsFor,
  scoreDistance,
  totalScore,
  today,
  type Run,
} from "@/games/guess-language/daily";
import {
  closestArea,
  coordinatesAtMapPoint,
  coordinatesFromPointer,
  countryAt,
  countryById,
  mapHeight,
  mapWidth,
  projectCoordinates,
} from "@/games/guess-language/map";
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
    expect(scoreDistance(0)).toBe(100);
    expect(scoreDistance(750)).toBe(75);
    expect(scoreDistance(1500)).toBe(50);
    expect(scoreDistance(2999)).toBe(0);
    expect(scoreDistance(3000)).toBe(0);
    expect(scoreDistance(10000)).toBe(0);
  });

  it("finds the selected country and leaves ocean locations unnamed as countries", () => {
    expect(countryAt(2.3522, 48.8566)).toBe("France");
    expect(countryAt(0, 0)).toBeNull();
    const france = projectCoordinates(2.3522, 48.8566)!;
    const bounds = {
      left: 0,
      top: 0,
      width: mapWidth,
      height: mapHeight,
    };
    const roundTrip = coordinatesFromPointer(france[0], france[1], bounds)!;
    expect(roundTrip[0]).toBeCloseTo(2.3522, 4);
    expect(roundTrip[1]).toBeCloseTo(48.8566, 4);
    for (const column of [-2, 4]) {
      const repeated = coordinatesFromPointer(france[0], france[1], bounds, {
        x: column * mapWidth,
        y: 0,
        width: mapWidth,
        height: mapHeight,
      })!;
      expect(repeated[0]).toBeCloseTo(roundTrip[0], 4);
      expect(repeated[1]).toBeCloseTo(roundTrip[1], 4);
      expect(countryAt(...repeated)).toBe("France");
    }
    expect(coordinatesFromPointer(france[0], -1, bounds)).toBeNull();
    expect(coordinatesFromPointer(france[0], mapHeight + 1, bounds)).toBeNull();
    expect(
      coordinatesFromPointer(mapWidth / 8, france[1], bounds, {
        x: -mapWidth / 2,
        y: 0,
        width: mapWidth * 2,
        height: mapHeight,
      }),
    ).toBeNull();
  });

  it("uses a rectangular projection with increasing latitude spacing toward the poles", () => {
    const equator = projectCoordinates(0, 0)!;
    const tropics = projectCoordinates(0, 20)!;
    const arctic = projectCoordinates(0, 60)!;
    const farNorth = projectCoordinates(0, 80)!;
    expect(tropics[0]).toBe(equator[0]);
    expect(arctic[1] - farNorth[1]).toBeGreaterThan(equator[1] - tropics[1]);
    expect(coordinatesAtMapPoint(equator[0], 0)?.[1]).toBeCloseTo(90);
    expect(coordinatesAtMapPoint(equator[0], mapHeight)?.[1]).toBeCloseTo(-90);
    const [x, y] = projectCoordinates(140, -65)!;
    const inverse = coordinatesAtMapPoint(x, y)!;
    expect(inverse[0]).toBeCloseTo(140);
    expect(inverse[1]).toBeCloseTo(-65);
  });

  it("records points and plays all ten rounds regardless of distance", () => {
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
    expect(run.answers[0]!.points).toBe(scoreDistance(run.answers[0]!.distanceKm));
    expect(run.answers[0]!.points).toBeGreaterThan(0);
    expect(totalScore(run)).toBe(run.answers[0]!.points);
    expect(done(run)).toBe(false);
    expect(
      answer(run, 2.3522, 48.8566, closestArea(2.3522, 48.8566, questionsFor(day)[0]!.countryIds)),
    ).toBe(run);
    run = next(run);

    for (let index = 1; index < 10; index++) {
      run = answer(run, 0, 0, closestArea(0, 0, questionsFor(day)[run.answers.length]!.countryIds));
      expect(done(run)).toBe(index === 9);
      if (index < 9) run = next(run);
    }
    expect(done(run)).toBe(true);
    expect(run.answers).toHaveLength(10);
  });
});
