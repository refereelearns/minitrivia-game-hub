import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MathDecide } from "@/games/math-decide/MathDecide";
import { questionsFor, questionsPerRun, winner } from "@/games/math-decide/daily";
import { bank } from "@/games/math-decide/questions";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("warns at three seconds, restores a timeout, and completes after every question", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00Z"));
  const first = render(<MathDecide />);
  fireEvent.click(screen.getByText(/Play today/));
  act(() => {
    vi.advanceTimersByTime(7040);
  });
  expect(document.querySelector(".md-clock.urgent")).toBeTruthy();
  first.unmount();
  vi.setSystemTime(new Date("2026-11-27T12:01Z"));
  render(<MathDecide />);
  expect(screen.getByText(/Time’s up/)).toBeTruthy();
  for (let i = 1; i < questionsPerRun; i++) {
    fireEvent.click(screen.getByText(/Next round/));
    fireEvent.click(
      document.querySelectorAll(".md-choices button")[1 - winner(questionsFor("2026-11-27")[i]!)]!,
    );
  }
  expect(screen.getByText(questionsFor("2026-11-27").at(-1)!.solution)).toBeTruthy();
  fireEvent.click(screen.getByText("View results →"));
  expect(screen.getByText("Challenge complete")).toBeTruthy();
  expect(document.querySelectorAll(".md-review li")).toHaveLength(questionsPerRun);
  expect(document.querySelector(".md-hearts")).toBeNull();
  cleanup();
  render(<MathDecide />);
  fireEvent.click(screen.getByText("View results →"));
  expect(screen.getByText("Challenge complete")).toBeTruthy();
  act(() => {
    vi.setSystemTime(new Date("2026-11-27T23:00Z"));
    vi.advanceTimersByTime(1000);
  });
  expect(screen.getByText(/Play today/)).toBeTruthy();
});

it("awards 1000 points for a perfect 10-question run", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00Z"));
  render(<MathDecide />);
  fireEvent.click(screen.getByText(/Play today/));
  const rounds = questionsFor("2026-11-27");
  rounds.forEach((q, i) => {
    if (i === 1) fireEvent.keyDown(screen.getByText("Next round →"), { key: "Enter" });
    else if (i > 1) fireEvent.click(screen.getByText(/Next round/));
    fireEvent.click(document.querySelectorAll(".md-choices button")[winner(q)]!);
  });
  fireEvent.keyDown(screen.getByText("View results →"), { key: "Enter" });
  expect(screen.getByText("Challenge complete")).toBeTruthy();
  expect(screen.getAllByText("75 for accuracy + 25 for speed = 100 pts")).toHaveLength(10);
  expect(screen.getByText("1000 pts")).toBeTruthy();
  expect(document.querySelectorAll(".md-review details")).toHaveLength(questionsPerRun);
});

it("trims a saved 15-question run and recalculates its score", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00Z"));
  const day = "2026-11-27";
  const questions = [...questionsFor(day), ...bank.slice(10).map((row) => row[0]!)];
  localStorage.setItem(
    "minitrivia:math-decide:v1:" + day,
    JSON.stringify({
      day,
      questions,
      answers: [{ side: winner(questions[0]!), elapsed: 0, points: 75 }],
      deadline: null,
      roundMs: 10000,
    }),
  );
  render(<MathDecide />);
  expect(screen.getByText("Round 1 / 10")).toBeTruthy();
  expect(screen.getByText("Correct · +100 pts")).toBeTruthy();
});
