import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuessLanguage } from "@/games/guess-language/GuessLanguage";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("places a map pin, submits it, and saves the daily run", async () => {
  render(<GuessLanguage />);
  fireEvent.click(screen.getByText(/Play today/));

  for (let i = 0; i < 3; i++) {
    const map = await screen.findByRole(
      "application",
      { name: /Interactive world map/ },
      { timeout: 10000 },
    );
    vi.spyOn(map, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 960,
      height: 500,
      right: 960,
      bottom: 500,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(map, { clientX: 480, clientY: 250 });
    if (i === 0) fireEvent.keyDown(map, { key: "Enter" });
    else fireEvent.click(screen.getByText(/Submit guess/));
    if (i < 2)
      expect((await screen.findByRole("status")).textContent).toMatch(
        /km from the nearest official area/,
      );
    if (i < 2) fireEvent.click(screen.getByText(/Next word/));
  }
  expect(await screen.findByText("Out of lives")).toBeInTheDocument();
  expect(document.querySelectorAll(".gl-review li")).toHaveLength(3);

  cleanup();
  render(<GuessLanguage />);
  expect(await screen.findByText("Out of lives")).toBeInTheDocument();
});
