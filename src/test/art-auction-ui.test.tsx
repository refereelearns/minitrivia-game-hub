import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ArtAuction } from "@/games/art-auction/ArtAuction";
import { getDailyArtworks } from "@/games/art-auction/daily";

afterEach(cleanup);

it("plays artist, date and price stages for today's two artworks and shows sources", () => {
  const date = new Date("2026-12-01T12:00:00Z");
  const dailyArtworks = getDailyArtworks(date);
  if (!dailyArtworks) throw new Error("Expected the scheduled daily artworks.");
  render(<ArtAuction date={date} />);
  fireEvent.click(screen.getByRole("button", { name: /Enter the auction/ }));
  if (dailyArtworks[0].signatureBlur) {
    expect(document.querySelector(".art-signature-mask")).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector(".art-signature-mask")).toHaveStyle({
      left: `${dailyArtworks[0].signatureBlur.left}%`,
      top: `${dailyArtworks[0].signatureBlur.top}%`,
      width: `${dailyArtworks[0].signatureBlur.width}%`,
      height: `${dailyArtworks[0].signatureBlur.height}%`,
    });
  } else {
    expect(document.querySelector(".art-signature-mask")).not.toBeInTheDocument();
  }
  expect(screen.queryByRole("link", { name: "Image source and rights" })).not.toBeInTheDocument();

  const answers = dailyArtworks.flatMap((artwork) => {
    const artistQuestion = artwork.questions[0];
    if (artistQuestion.type !== "choice") throw new Error("Expected an artist choice question.");
    return [
      {
        type: "choice" as const,
        choice: artistQuestion.choices[artistQuestion.answer]!,
      },
      {
        type: "estimate" as const,
        label: "Your year estimate",
        value: String(artwork.questions[1].answer),
        points: artwork.questions[1].points,
      },
      {
        type: "estimate" as const,
        label: "Your price estimate",
        value: String(artwork.questions[2].answer),
        scale: "usd" as const,
        points: artwork.questions[2].points,
      },
    ];
  });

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
      expect(screen.getByText(`+${answer.points} / ${answer.points} points`)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: /Next|See results/ }));
    if (index === 2) {
      if (dailyArtworks[1].signatureBlur) {
        expect(document.querySelector(".art-signature-mask")).toHaveStyle({
          left: `${dailyArtworks[1].signatureBlur.left}%`,
        });
      } else {
        expect(document.querySelector(".art-signature-mask")).not.toBeInTheDocument();
      }
    }
  }

  expect(screen.getByText("1000 of 1000 points")).toBeInTheDocument();
  const imageLinks = screen.getAllByRole("link", { name: "Image source and rights" });
  expect(imageLinks).toHaveLength(2);
  expect(imageLinks[0]).toHaveAttribute("href", expect.stringContaining("commons.wikimedia.org"));
  expect(screen.getAllByRole("link", { name: "Auction source" })).toHaveLength(2);
  expect(screen.queryByRole("button", { name: /Play again/i })).not.toBeInTheDocument();
});

it("uses the working Dr. Gachet thumbnail and falls back without showing its alt text", () => {
  const date = new Date("2026-12-02T12:00:00Z");
  render(<ArtAuction date={date} />);
  fireEvent.click(screen.getByRole("button", { name: /Enter the auction/ }));

  const image = screen.getByAltText(
    "A seated doctor rests his head on one hand against a blue background.",
  );
  expect(image.getAttribute("src")).toContain("/500px-Portrait_of_Dr._Gachet.jpg");

  fireEvent.error(image);
  expect(image.getAttribute("src")).toContain("/Special:FilePath/");
  expect(image).toHaveAttribute("alt", "");

  fireEvent.error(image);
  expect(screen.getByRole("alert")).toHaveTextContent("This artwork could not be loaded.");
  expect(image).not.toBeVisible();
});
