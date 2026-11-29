import { describe, expect, it } from "vitest";
import {
  answer,
  correctAnswers,
  done,
  lives,
  next,
  questionsFor,
  today,
  type Run,
} from "@/games/guess-language/daily";

describe("Guess the Language", () => {
  it("creates ten stable daily questions with four distinct language choices", () => {
    expect(today(new Date("2026-11-27T23:00Z"))).toBe("2026-11-28");
    const first = questionsFor("2026-11-28");
    expect(first).toHaveLength(10);
    expect(questionsFor("2026-11-28")).toEqual(first);
    expect(questionsFor("2026-11-29")).not.toEqual(first);
    for (const question of first) {
      expect(question.choices).toHaveLength(4);
      expect(new Set(question.choices).size).toBe(4);
      expect(question.choices[question.correctIndex]).toBe(question.language);
      expect(question.explanation.length).toBeGreaterThan(0);
    }
  });

  it("records answers, advances rounds and ends after three mistakes", () => {
    let run: Run = { day: "2026-11-28", answers: [], awaitingNext: false };
    const questions = questionsFor(run.day);
    run = answer(run, questions[0]!.correctIndex);
    expect(correctAnswers(run)).toBe(1);
    expect(lives(run)).toBe(3);
    expect(answer(run, 0)).toBe(run);
    run = next(run);

    for (let i = 1; i <= 3; i++) {
      run = answer(run, (questions[i]!.correctIndex + 1) % 4);
      if (i < 3) run = next(run);
    }
    expect(lives(run)).toBe(0);
    expect(done(run)).toBe(true);
  });
});
