import { describe, expect, it } from "vitest";
import {
  challengeFor,
  matchAnswer,
  normalizeAnswer,
  nextChallengeAt,
  scoreAnswer,
  today,
} from "@/games/synonyms/daily";
import {
  challenges,
  excludedExpandedTerms,
  wordClassRejectedTerms,
} from "@/games/synonyms/questions";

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

  it("calculates the next challenge at Berlin midnight across daylight-saving changes", () => {
    expect(nextChallengeAt(new Date("2026-12-04T11:00:00Z")).toISOString()).toBe(
      "2026-12-04T23:00:00.000Z",
    );
    expect(nextChallengeAt(new Date("2026-03-28T12:00:00Z")).toISOString()).toBe(
      "2026-03-28T23:00:00.000Z",
    );
    expect(nextChallengeAt(new Date("2026-10-24T12:00:00Z")).toISOString()).toBe(
      "2026-10-24T22:00:00.000Z",
    );
  });

  it("keeps every answer unique within each rarity-scored challenge", () => {
    challenges.forEach((challenge) => {
      const answers = challenge.answers.flatMap((tier) => tier.terms.map(normalizeAnswer));
      expect(new Set(answers).size).toBe(answers.length);
    });
  });

  it("gives exactly three answers the maximum score for every challenge", () => {
    challenges.forEach((challenge) => {
      const maxPoints = Math.max(...challenge.answers.map((tier) => tier.points));
      const maximumAnswers = challenge.answers
        .filter((tier) => tier.points === maxPoints)
        .flatMap((tier) => tier.terms);
      expect(maximumAnswers).toHaveLength(3);
    });
  });

  it("uses the requested answer distribution for every challenge", () => {
    const expectedCounts = {
      Exceptional: 3,
      Rare: 30,
      Uncommon: 40,
      Familiar: 80,
      Related: 40,
      Common: 7,
    };

    challenges.forEach((challenge) => {
      Object.entries(expectedCounts).forEach(([rarity, expectedCount]) => {
        const terms = challenge.answers
          .filter((tier) => tier.rarity === rarity)
          .flatMap((tier) => tier.terms);
        expect(terms).toHaveLength(expectedCount);
      });
    });
  });

  it("accepts at least 200 unique answers for every daily word", () => {
    challenges.forEach((challenge) => {
      const accepted = new Set(
        challenge.answers.flatMap((tier) => tier.terms.map(normalizeAnswer)),
      );
      expect(accepted.size).toBeGreaterThanOrEqual(200);
    });
  });

  it("scores accepted related words by rarity, ignoring case and punctuation", () => {
    const challenge = challengeFor("2026-11-30");
    expect(scoreAnswer(challenge, "GLAD!")).toMatchObject({ points: 10, rarity: "Common" });
    expect(scoreAnswer(challenge, "amazed")).toMatchObject({ points: 15, rarity: "Related" });
    expect(scoreAnswer(challenge, "fulfilled")).toMatchObject({ points: 15, rarity: "Related" });
    expect(scoreAnswer(challenge, "overjoyed")).toMatchObject({
      points: 100,
      rarity: "Exceptional",
    });
    expect(normalizeAnswer("  Walking-on-air! ")).toBe("walking on air");
  });

  it("keeps off-topic senses out of smart while accepting a natural phrase", () => {
    const smart = challenges.find((challenge) => challenge.word === "smart")!;

    for (const offTopic of ["sexy", "kill", "dumb", "stupid", "dapper", "fashionable"]) {
      expect(scoreAnswer(smart, offTopic)).toBeNull();
    }
    expect(scoreAnswer(smart, "bright-minded")).toMatchObject({
      points: 25,
      rarity: "Familiar",
    });
  });

  it("reviews every word pool and rejects obvious off-topic senses", () => {
    expect(Object.keys(excludedExpandedTerms).sort()).toEqual(
      challenges.map((challenge) => challenge.word).sort(),
    );
    expect(Object.keys(wordClassRejectedTerms).sort()).toEqual(
      challenges.map((challenge) => challenge.word).sort(),
    );

    const knownDistractors: Record<string, string[]> = {
      happy: ["halloween", "unhappy"],
      brave: ["cowardly", "timid"],
      beautiful: ["ugly", "hideous"],
      tired: ["wakeful", "wellrested"],
      smart: ["sexy", "kill"],
      quiet: ["noisy", "loud"],
      strange: ["normal", "ordinary"],
      angry: ["calm", "peaceful"],
      fast: ["slow", "stationary"],
      careful: ["reckless", "careless"],
      messy: ["tidy", "spotless"],
      kind: ["unkind", "cruel"],
      sad: ["happy", "joyful"],
      strong: ["weak", "feeble"],
      small: ["large", "gigantic"],
      big: ["tiny", "minuscule"],
      easy: ["difficult", "impossible"],
      difficult: ["easy", "straightforward"],
      old: ["young", "teenage"],
      new: ["old", "ancient"],
      interesting: ["boring", "uninteresting"],
      boring: ["oil production", "borehole"],
      scared: ["fearless", "brave"],
      calm: ["chaotic", "agitated"],
      funny: ["fishy", "suspicious"],
      important: ["unimportant", "trivial"],
      busy: ["lazy", "slacking"],
      rich: ["poor", "impoverished"],
      cold: ["hot", "warm"],
      hot: ["cold", "frigid"],
    };

    challenges.forEach((challenge) => {
      expect(excludedExpandedTerms[challenge.word].length).toBeGreaterThan(0);
      knownDistractors[challenge.word].forEach((term) => {
        expect(scoreAnswer(challenge, term), `${challenge.word}: ${term}`).toBeNull();
      });
    });

    expect(scoreAnswer(challengeFor("2026-11-30"), "unhappie")).toBeNull();
  });

  it("does not accept nouns, verbs, or adverbs as adjective answers", () => {
    expect(Object.keys(wordClassRejectedTerms).sort()).toEqual(
      challenges.map((challenge) => challenge.word).sort(),
    );

    const nonAdjectiveTerms: Record<string, string[]> = {
      happy: ["happiness", "happily", "wish", "walking on air"],
      brave: ["bravery", "venture", "intrepidness"],
      beautiful: ["beauty", "beautify", "stunningly"],
      tired: ["fatigue", "sleep", "nap"],
      smart: ["kill", "agent", "judgment", "a good problem-solver", "think", "work", "outwit"],
      quiet: ["silence", "quietness", "whisper"],
      strange: ["oddity", "mystery", "alienate"],
      angry: ["anger", "infuriate", "vex"],
      fast: ["fasten", "speed", "hurry"],
      careful: ["care", "caregiver", "inspect"],
      messy: ["mess", "messify", "clutter"],
      kind: ["kindness", "type", "class"],
      sad: ["sadness", "sadden", "depression"],
      strong: ["strength", "strengthen", "weakening"],
      small: ["smattering", "handful", "number"],
      big: ["big cheese", "grow out of", "one"],
      easy: ["ease", "cinch", "simplify", "child's play"],
      difficult: ["difficulty", "struggle", "challenge", "Herculean effort"],
      old: ["year", "historic period", "old dutch"],
      new: ["upgrade", "introduce", "redesign"],
      interesting: ["interestingly", "attract", "apathy"],
      boring: ["boredom", "drill", "oil production"],
      scared: ["fear", "panic", "frighten"],
      calm: ["calm down", "soothe", "relax"],
      funny: ["joke", "laugh", "humor"],
      important: ["importance", "significance", "matters", "of the essence"],
      busy: ["activate", "doer", "bee", "at full tilt"],
      rich: ["wealth", "enrich", "richly", "rolling in it"],
      cold: ["heat", "winter", "weather"],
      hot: ["torrefy", "temperature change", "boil up"],
    };

    challenges.forEach((challenge) => {
      const accepted = new Set(
        challenge.answers.flatMap((tier) => tier.terms.map(normalizeAnswer)),
      );
      wordClassRejectedTerms[challenge.word].forEach((term) => {
        expect(accepted.has(normalizeAnswer(term)), `${challenge.word}: ${term}`).toBe(false);
      });

      nonAdjectiveTerms[challenge.word].forEach((term) => {
        expect(scoreAnswer(challenge, term), `${challenge.word}: ${term}`).toBeNull();
      });
    });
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

  it("autocorrects an unlisted answer to the closest vocabulary term", () => {
    const challenge = challengeFor("2026-11-30");
    expect(scoreAnswer(challenge, "   ")).toBeNull();
    const match = matchAnswer(challenge, "not-a-word");
    expect(match?.corrections).toBeGreaterThan(5);
    expect(challenge.answers.some((tier) => tier.terms.includes(match?.term ?? ""))).toBe(true);
  });
});
