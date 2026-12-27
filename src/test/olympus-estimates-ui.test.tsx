import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EstimateTheSummit } from "@/games/olympus-estimates/EstimateTheSummit";
import { questionsFor, questionsPerRun } from "@/games/olympus-estimates/daily";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("completes seven estimates and displays separate local rankings", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-04T12:00:00Z"));
  render(<EstimateTheSummit />);

  fireEvent.change(screen.getByLabelText("Your nickname"), {
    target: { value: "Peak Seeker" },
  });
  fireEvent.click(screen.getByText(/Start today’s estimates/));

  const questions = questionsFor("2026-12-04");
  expect(questions).toHaveLength(questionsPerRun);
  questions.forEach((question, index) => {
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.change(screen.getByLabelText(`Your estimate in ${question.unit}`), {
      target: { value: String(question.answer) },
    });
    fireEvent.click(screen.getByText("Lock in estimate"));
    expect(screen.getByRole("heading", { name: question.prompt })).toBeTruthy();
    expect(
      screen.getByText(
        `Your estimate: ${question.answer} ${question.unit} · Answer: ${question.answer} ${question.unit}`,
      ),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: question.sourceName })).toHaveAttribute(
      "href",
      question.sourceUrl,
    );
    if (index === 0) {
      fireEvent.keyDown(screen.getByText("Next estimate →"), { key: "Enter" });
      expect(screen.getByText(/Estimate 2 \/ 7/)).toBeTruthy();
    } else if (index < questionsPerRun - 1) {
      fireEvent.click(screen.getByText("Next estimate →"));
    }
  });

  expect(
    screen.getByRole("link", { name: questions[questionsPerRun - 1]!.sourceName }),
  ).toHaveAttribute("href", questions[questionsPerRun - 1]!.sourceUrl);
  fireEvent.keyDown(screen.getByText("View results →"), { key: "Enter" });
  expect(screen.getByText("Challenge complete · 2026-12-04")).toBeTruthy();
  expect(screen.getByText("700 / 700 points")).toBeTruthy();
  expect(screen.getAllByText("Peak Seeker")).toHaveLength(2);
  expect(screen.getByText(/not shared with other players yet/)).toBeTruthy();
});

it("requires a non-blank nickname before starting", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-04T12:00:00Z"));
  render(<EstimateTheSummit />);

  fireEvent.change(screen.getByLabelText("Your nickname"), {
    target: { value: "   " },
  });
  fireEvent.click(screen.getByText(/Start today’s estimates/));

  expect(screen.getByRole("alert").textContent).toBe("Enter a nickname before starting.");
  expect(localStorage.getItem("minitrivia:olympus-estimates:v2:2026-12-04")).toBeNull();
});
