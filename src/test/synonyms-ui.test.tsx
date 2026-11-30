import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Synonyms } from "@/games/synonyms/Synonyms";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("lets the player retry an unrecognized answer without using the daily attempt", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  render(<Synonyms />);
  const input = screen.getByLabelText("Your synonym or related word");
  fireEvent.change(input, { target: { value: "not-a-word" } });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(screen.getByRole("alert")).toHaveTextContent("Try another synonym");
  expect(localStorage.getItem("minitrivia:synonyms:v1:2026-11-30")).toBeNull();

  fireEvent.change(input, { target: { value: "glad" } });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
  expect(screen.getByText("10 pts")).toBeInTheDocument();
});

it("corrects a misspelled related word and shows the recognized spelling", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  render(<Synonyms />);
  fireEvent.change(screen.getByLabelText("Your synonym or related word"), {
    target: { value: "happie" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(screen.getByText(/We read that as/)).toHaveTextContent("happy");
  expect(screen.getByText("15 pts")).toBeInTheDocument();
});

it("locks the only answer for the day and restores the result", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  const { unmount } = render(<Synonyms />);
  fireEvent.change(screen.getByLabelText("Your synonym or related word"), {
    target: { value: "WALKING on air!" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(screen.getByText("100 pts")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Lock in answer" })).not.toBeInTheDocument();
  expect(screen.getByText(/Other accepted answers:/)).toHaveTextContent("beatific");
  unmount();
  render(<Synonyms />);
  expect(screen.getByText("100 pts")).toBeInTheDocument();
  expect(screen.getByText("WALKING on air!", { selector: "strong" })).toBeInTheDocument();
});
