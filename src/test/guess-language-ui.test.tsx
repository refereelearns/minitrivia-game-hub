import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuessLanguage } from "@/games/guess-language/GuessLanguage";
import { questionsFor } from "@/games/guess-language/daily";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("saves the daily run and ends after three incorrect choices", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-28T12:00Z"));
  const questions = questionsFor("2026-11-28");
  render(<GuessLanguage />);
  fireEvent.click(screen.getByText(/Play today/));

  for (let i = 0; i < 3; i++) {
    const wrongChoice = (questions[i]!.correctIndex + 1) % 4;
    fireEvent.click(screen.getByRole("button", { name: questions[i]!.choices[wrongChoice]! }));
    expect(screen.getByText(questions[i]!.explanation)).toBeInTheDocument();
    if (i < 2) fireEvent.click(screen.getByText(/Next word/));
  }
  expect(screen.getByText("Out of lives")).toBeInTheDocument();
  expect(document.querySelectorAll(".gl-review li")).toHaveLength(3);

  cleanup();
  render(<GuessLanguage />);
  expect(screen.getByText("Out of lives")).toBeInTheDocument();
});
