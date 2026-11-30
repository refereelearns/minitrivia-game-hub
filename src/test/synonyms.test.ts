import { describe, expect, it } from "vitest";
import {
  challengeFor,
  matchAnswer,
  normalizeAnswer,
  scoreAnswer,
  today,
} from "@/games/synonyms/daily";
import { challenges } from "@/games/synonyms/questions";

describe("Synonyms", () => {
  it("uses the Berlin date and a stable daily word", () => {
    expect(today(new Date("2026-11-30T23:00:00Z"))).toBe("2026-12-01");
    expect(challengeFor("2026-11-30")).toBe(challengeFor("2026-11-30"));
    expect(challengeFor("2026-11-30").word).toBe("happy");
    const monthOfWords = Array.from({ length: challenges.length }, (_, offset) => {
      const date = new Date(Date.UTC(2026, 10, 30 + offset)).toISOString().slice(0, 10);
      return challengeFor(date).word;
    });
    expect(new Set(monthOfWords).size).toBe(challenges.length);
  });

  it("keeps every answer unique within each rarity-scored challenge", () => {
    challenges.forEach((challenge) => {
      const answers = challenge.answers.flatMap((tier) => tier.terms.map(normalizeAnswer));
      expect(new Set(answers).size).toBe(answers.length);
    });
  });

  it("accepts at least 200 unique answers across the daily word bank", () => {
    const accepted = new Set(
      challenges.flatMap((challenge) =>
        challenge.answers.flatMap((tier) => tier.terms.map(normalizeAnswer)),
      ),
    );
    expect(accepted.size).toBeGreaterThanOrEqual(200);
  });

  it("scores accepted related words by rarity, ignoring case and punctuation", () => {
    const challenge = challengeFor("2026-11-30");
    expect(scoreAnswer(challenge, "GLAD!")).toMatchObject({ points: 10, rarity: "Common" });
    expect(scoreAnswer(challenge, "amazed")).toMatchObject({ points: 15, rarity: "Related" });
    expect(scoreAnswer(challenge, "fulfilled")).toMatchObject({ points: 15, rarity: "Related" });
    expect(scoreAnswer(challenge, "walking on air")).toMatchObject({
      points: 100,
      rarity: "Exceptional",
    });
    expect(normalizeAnswer("  Walking-on-air! ")).toBe("walking on air");
  });

  it("corrects a typo in the target word and up to five typos in long answers", () => {
    expect(matchAnswer(challengeFor("2026-11-30"), "happie")).toMatchObject({
      term: "happy",
      corrections: 2,
      tier: { rarity: "Related", points: 15 },
    });

    const beautiful = challenges.find((challenge) => challenge.word === "beautiful")!;
    expect(matchAnswer(beautiful, "pu1chri7ud1n0u5")).toMatchObject({
      term: "pulchritudinous",
      corrections: 5,
      tier: { rarity: "Exceptional", points: 100 },
    });
  });

  it("does not match a blank or unlisted answer", () => {
    const challenge = challengeFor("2026-11-30");
    expect(scoreAnswer(challenge, "   ")).toBeNull();
    expect(scoreAnswer(challenge, "table")).toBeNull();
  });
});
