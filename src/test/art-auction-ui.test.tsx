import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ArtAuction } from "@/games/art-auction/ArtAuction";

afterEach(cleanup);

it("plays artist, date and price stages for both artworks and shows the sources", () => {
  render(<ArtAuction />);
  fireEvent.click(screen.getByRole("button", { name: /Enter the auction/ }));
  expect(document.querySelector(".art-signature-mask")).toHaveAttribute("aria-hidden", "true");
  expect(document.querySelector(".art-signature-mask")).toHaveStyle({
    left: "3.8%",
    top: "98.1%",
    width: "9.6%",
    height: "1.7%",
  });
  expect(screen.queryByRole("link", { name: "Image source and rights" })).not.toBeInTheDocument();

  const answers = [
    { type: "choice", choice: "Edvard Munch" },
    { type: "estimate", label: "Your year estimate", value: "1893" },
    { type: "estimate", label: "Your price estimate", value: "119.9", scale: "million" },
    { type: "choice", choice: "Leonardo da Vinci" },
    { type: "estimate", label: "Your year estimate", value: "1500" },
    { type: "estimate", label: "Your price estimate", value: "450.3", scale: "million" },
  ] as const;

  for (const [index, answer] of answers.entries()) {
    if (answer.type === "choice") {
      fireEvent.click(screen.getByRole("button", { name: answer.choice }));
    } else {
      const input = screen.getByLabelText(answer.label);
      fireEvent.change(input, { target: { value: answer.value } });
      if ("scale" in answer) {
        fireEvent.change(screen.getByLabelText("Unit"), { target: { value: answer.scale } });
      }
      fireEvent.click(screen.getByRole("button", { name: "Lock in estimate" }));
      expect(screen.getByText(/\+300 \/ 300 points|\+500 \/ 500 points/)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: /Next|See results/ }));
    if (index === 2) {
      expect(document.querySelector(".art-signature-mask")).not.toBeInTheDocument();
    }
  }

  expect(screen.getByText("2000 of 2000 points")).toBeInTheDocument();
  const imageLinks = screen.getAllByRole("link", { name: "Image source and rights" });
  expect(imageLinks).toHaveLength(2);
  expect(imageLinks[0]).toHaveAttribute("href", expect.stringContaining("commons.wikimedia.org"));
  expect(screen.getAllByRole("link", { name: "Auction source" })).toHaveLength(2);
});
