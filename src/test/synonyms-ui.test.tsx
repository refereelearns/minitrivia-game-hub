import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Synonyms } from "@/games/synonyms/Synonyms";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("clears an invalid old zero-point run so the player can answer again", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  const key = "minitrivia:synonyms:v1:2026-11-30";
  localStorage.setItem(
    key,
    JSON.stringify({ day: "2026-11-30", answer: "lucios", points: 0, rarity: null }),
  );

  render(<Synonyms />);

  expect(screen.getByRole("button", { name: "Lock in answer" })).toBeInTheDocument();
  expect(localStorage.getItem(key)).toBeNull();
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

it("shows a typo correction in the input before allowing re-submission", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  render(<Synonyms />);
  const input = screen.getByLabelText("Your synonym or related word") as HTMLInputElement;
  fireEvent.change(input, {
    target: { value: "happie" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(input.value).toBe("happy");
  expect(input).toHaveClass("syn-corrected");
  expect(screen.queryByText(/We think you meant/)).not.toBeInTheDocument();
  expect(localStorage.getItem("minitrivia:synonyms:v1:2026-11-30")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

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
  const maxAnswers = screen.getByText(/Maximum-score answers:/);
  expect(maxAnswers).toHaveTextContent("beatific");
  expect(maxAnswers).not.toHaveTextContent("glad");
  unmount();
  render(<Synonyms />);
  expect(screen.getByText("100 pts")).toBeInTheDocument();
  expect(screen.getByText("walking on air", { selector: "strong" })).toBeInTheDocument();
});
