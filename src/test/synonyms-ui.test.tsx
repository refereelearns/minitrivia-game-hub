import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SynonymsV1 as Synonyms } from "@/games/synonyms/SynonymsV1";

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

it("clears malformed and invalid saved runs so browser storage cannot block the game", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  const key = "minitrivia:synonyms:v1:2026-11-30";

  localStorage.setItem(key, "{broken");
  const { unmount } = render(<Synonyms />);
  expect(screen.getByRole("button", { name: "Lock in answer" })).toBeInTheDocument();
  expect(localStorage.getItem(key)).toBeNull();
  unmount();

  localStorage.setItem(
    key,
    JSON.stringify({ day: "2026-11-30", answer: "glad", points: 999, rarity: "Fake" }),
  );
  render(<Synonyms />);
  expect(screen.getByRole("button", { name: "Lock in answer" })).toBeInTheDocument();
  expect(localStorage.getItem(key)).toBeNull();
});

it("rejects an unrelated answer instead of autocorrecting it", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  render(<Synonyms />);
  const input = screen.getByLabelText("Your synonym or related word") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "not-a-word" } });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(input.value).toBe("not-a-word");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "We couldn't match that answer",
  );
  expect(localStorage.getItem("minitrivia:synonyms:v1:2026-11-30")).toBeNull();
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
    target: { value: "OVERJOYED!" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(screen.getByText("100 pts")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Lock in answer" })).not.toBeInTheDocument();
  const submittedAnswer = screen.getByText("overjoyed", { selector: "strong" });
  expect(submittedAnswer).toHaveClass("syn-rarity-text", "syn-category-exceptional");
  expect(submittedAnswer.parentElement).toHaveTextContent("Your answer: overjoyed - Exceptional");
  expect(screen.queryByText(/Maximum-score answers:/)).not.toBeInTheDocument();
  expect(screen.queryByText("One word. One final answer. How rare can you get?")).toBeNull();
  expect(screen.queryByText(/What word or phrase could also describe/)).toBeNull();
  expect(screen.getByText("New challenge in 11:00:00")).toBeInTheDocument();
  unmount();
  render(<Synonyms />);
  expect(screen.getByText("100 pts")).toBeInTheDocument();
  expect(screen.getByText("overjoyed", { selector: "strong" })).toBeInTheDocument();
});

it("highlights matching answers in the list and jumps there on search submission", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  render(<Synonyms />);
  fireEvent.change(screen.getByLabelText("Your synonym or related word"), {
    target: { value: "glad" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  expect(screen.getByLabelText("Search answer list")).not.toBeVisible();
  fireEvent.click(screen.getByText("View all accepted answers and scores"));
  expect(screen.getByLabelText("Search answer list")).toBeVisible();
  const searchInput = screen.getByLabelText("Search answer list");
  fireEvent.change(searchInput, {
    target: { value: "a" },
  });

  const rarestMatch = screen.getByText("beatific", { selector: "li" });
  expect(rarestMatch).toHaveClass("syn-answer-highlight");
  expect(
    screen
      .getAllByRole("listitem")
      .filter((item) => item.classList.contains("syn-answer-highlight")).length,
  ).toBeGreaterThan(1);
  const scrollIntoView = vi.fn();
  Object.defineProperty(rarestMatch, "scrollIntoView", { value: scrollIntoView });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));

  const answerList = screen.getByText("View all accepted answers and scores").closest("details");
  expect(answerList).toHaveAttribute("open");
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
});

it("shows accepted answers grouped by descending category and points after submission", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00Z"));
  render(<Synonyms />);
  fireEvent.change(screen.getByLabelText("Your synonym or related word"), {
    target: { value: "glad" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lock in answer" }));

  const answerList = screen.getByText("View all accepted answers and scores");
  fireEvent.click(answerList);

  const answerDetails = answerList.closest("details")!;
  expect(
    within(answerDetails)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual([
    "Exceptional · 100 pts",
    "Rare · 75 pts",
    "Uncommon · 50 pts",
    "Familiar · 25 pts",
    "Related · 15 pts",
    "Common · 10 pts",
  ]);
  expect(screen.getByText("beatific")).toBeInTheDocument();
  expect(screen.getByText("glad", { selector: "li" })).toBeInTheDocument();
  expect(within(answerDetails).getAllByRole("listitem")).toHaveLength(200);
});
