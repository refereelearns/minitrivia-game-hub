import { describe, expect, it } from "vitest";
import {
  answer,
  done,
  questionsFor,
  questionsPerRun,
  today,
  type Run,
} from "@/games/math-decide/daily";
import { bank } from "@/games/math-decide/questions";

describe("Math Decide", () => {
  it("has 15 unique questions each day and a stable order within the day", () => {
    expect(today(new Date("2026-11-27T23:00Z"))).toBe("2026-11-28");
    expect(today(new Date("2027-06-01T22:00Z"))).toBe("2027-06-02");
    const seen = new Set<string>();
    for (let i = 0; i < 370; i++) {
      const date = new Date(Date.UTC(2026, 10, 27 + i)).toISOString().slice(0, 10);
      const set = questionsFor(date);
      expect(set).toEqual(questionsFor(date));
      expect(set).toHaveLength(questionsPerRun);
      set.forEach((question) => {
        const key = JSON.stringify([question.prompt, [...question.labels].sort()]);
        expect(seen.has(key), `${date}: ${key}`).toBe(false);
        seen.add(key);
      });
    }
  });
  it("keeps the approved first edition and correct dice and fraction winners", () => {
    const set = questionsFor("2026-11-27");
    set.forEach((q, i) => expect([...q.labels].sort()).toEqual([...bank[i]![0]!.labels].sort()));
    expect(bank[3]![0]!.values).toEqual([4 / 36, 3 / 36]);
    expect(bank[11]![0]!.values[0]).toBeGreaterThan(bank[11]![0]!.values[1]);
  });
  it("scores speed, locks after a choice and completes after every question", () => {
    let run: Run = {
      day: "2026-11-27",
      questions: bank.slice(0, questionsPerRun).map((row) => row[0]!),
      answers: [],
      deadline: 10000,
    };
    run = answer(run, 1, 3000);
    expect(run.answers[0]!.points).toBe(93);
    expect(answer(run, 0, 5000)).toBe(run);
    expect(answer({ ...run, answers: [], deadline: 10000 }, 1, 0).answers[0]!.points).toBe(100);
    for (let i = 0; i < 3; i++) run = answer({ ...run, deadline: 10000 }, null, 10000);
    expect(done(run)).toBe(false);
    while (!done(run)) run = answer({ ...run, deadline: 10000 }, null, 10000);
    expect(done(run)).toBe(true);
    expect(run.answers).toHaveLength(run.questions.length);
  });
});
