import { describe, expect, it } from "vitest";
import {
  answer,
  done,
  next,
  pointsPerQuestion,
  questionsFor,
  questionsPerRun,
  scoreGuess,
  today,
  totalScore,
  totalTime,
  type Run,
} from "@/games/olympus-estimates/daily";
import { questionBank, questionCategories } from "@/games/olympus-estimates/questions";

describe("Estimate the Summit", () => {
  it("creates seven stable, distinct daily questions using Berlin dates", () => {
    expect(today(new Date("2026-12-04T23:30:00Z"))).toBe("2026-12-05");
    const first = questionsFor("2026-12-04");
    expect(first).toHaveLength(questionsPerRun);
    expect(first).toEqual(questionsFor("2026-12-04"));
    expect(new Set(first.map((question) => question.id)).size).toBe(questionsPerRun);
    expect(new Set(first.map((question) => question.category)).size).toBe(questionsPerRun);
    expect(questionsFor("2026-12-04")).not.toEqual(questionsFor("2026-12-05"));
    expect(questionBank.length).toBeGreaterThanOrEqual(40);
    expect(new Set(questionBank.map((question) => question.category))).toEqual(
      new Set(questionCategories),
    );
    questionCategories.forEach((category) => {
      expect(
        questionBank.filter((question) => question.category === category).length,
      ).toBeGreaterThanOrEqual(2);
    });
    questionBank.forEach((question) => {
      expect(question.sourceName).not.toBe("");
      expect(question.sourceUrl).toMatch(/^https:\/\//);
    });
  });

  it("scores closer non-negative estimates higher and caps distance at zero", () => {
    const question = questionBank.find((item) => item.answer === 100)!;
    expect(scoreGuess(question, 100)).toBe(pointsPerQuestion);
    expect(scoreGuess(question, 75)).toBe(75);
    expect(scoreGuess(question, 0)).toBe(0);
    expect(scoreGuess(question, 200)).toBe(0);
    expect(scoreGuess(question, -1)).toBe(0);
  });

  it("records response time and finishes after exactly seven answers", () => {
    let run: Run = {
      day: "2026-12-04",
      answers: [],
      questionStartedAt: 1_000,
      awaitingNext: false,
    };

    for (let index = 0; index < questionsPerRun; index++) {
      const question = questionsFor(run.day)[index]!;
      run = answer(run, question.answer, 2_000 + index * 1_000);
      if (index < questionsPerRun - 1) run = next(run, 3_000 + index * 1_000);
    }

    expect(done(run)).toBe(true);
    expect(run.answers).toHaveLength(questionsPerRun);
    expect(totalScore(run)).toBe(questionsPerRun * pointsPerQuestion);
    expect(totalTime(run)).toBeGreaterThan(0);
    expect(answer(run, 0, 20_000)).toBe(run);
  });
});
