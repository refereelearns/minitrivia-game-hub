import { useState, type FormEvent } from "react";
import { getDailyArtworks } from "./daily";
import {
  formatAnswer,
  formatGuess,
  isPriceScale,
  priceEstimateInUsd,
  scoreGuess,
  type PriceScale,
} from "./scoring";
import "./game.css";

interface Guess {
  artwork: number;
  step: number;
  value: number;
  points: number;
}

export function ArtAuction({ date = new Date() }: { date?: Date } = {}) {
  const [artworks] = useState(() => getDailyArtworks(date));
  const [started, setStarted] = useState(false);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [estimate, setEstimate] = useState("");
  const [priceScale, setPriceScale] = useState<PriceScale>("million");
  const [estimateError, setEstimateError] = useState("");
  const [imageUnavailable, setImageUnavailable] = useState(false);

  if (!artworks) {
    return (
      <section className="art-game">
        <p className="art-kicker">Daily collection complete</p>
        <p>There are no unused artworks available for this date. New unique artworks are needed.</p>
      </section>
    );
  }

  const current = guesses.length;
  const totalSteps = artworks.length * 3;
  const finished = started && current === totalSteps;
  const artworkIndex = Math.floor(current / 3);
  const stepIndex = current % 3;
  const artwork = artworks[artworkIndex];
  const question = artwork?.questions[stepIndex];
  const answered = selected !== null;
  const score = guesses.reduce((sum, guess) => sum + guess.points, 0);
  const artworkScore = guesses
    .filter((guess) => guess.artwork === artworkIndex)
    .reduce((sum, guess) => sum + guess.points, 0);

  function choose(value: number) {
    if (selected !== null || !question || !artwork) return;
    setSelected(value);
  }

  function submitEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question || question.type === "choice" || selected !== null) return;

    const enteredValue = Number(estimate);
    const value =
      question.type === "price" ? priceEstimateInUsd(enteredValue, priceScale) : enteredValue;
    if (
      !estimate.trim() ||
      !Number.isFinite(enteredValue) ||
      !Number.isFinite(value) ||
      enteredValue < 0 ||
      (question.type === "year" && !Number.isInteger(enteredValue))
    ) {
      setEstimateError(
        question.type === "year" ? "Enter a whole year." : "Enter a valid price in USD.",
      );
      return;
    }

    setEstimateError("");
    setSelected(value);
  }

  function next() {
    if (selected === null || !question) return;
    setGuesses((currentGuesses) => [
      ...currentGuesses,
      {
        artwork: artworkIndex,
        step: stepIndex,
        value: selected,
        points: scoreGuess(question, selected),
      },
    ]);
    setSelected(null);
    setEstimate("");
    setEstimateError("");
    if (stepIndex === 2) setImageUnavailable(false);
  }

  if (!started) {
    return (
      <section className="art-game">
        <p className="art-kicker">Art knowledge · Hades</p>
        <p>
          Two famous works change daily. Answer three questions about each: identify the artist,
          estimate the year and enter your own estimate of the documented auction price.
        </p>
        <p className="art-note">
          Enter price estimates in USD, thousands, millions or billions. Prices are historical sale
          amounts, not current valuations.
        </p>
        <button className="art-action" onClick={() => setStarted(true)}>
          Enter the auction →
        </button>
      </section>
    );
  }

  if (finished) {
    return (
      <section className="art-game">
        <p className="art-kicker">Round complete</p>
        <h2>
          {score} of {artworks.length * 500} points
        </h2>
        <p>Answers and image credits:</p>
        <ol className="art-review">
          {artworks.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>
                {item.artist} · {item.date}
              </p>
              <p>
                Score:{" "}
                {guesses
                  .filter((guess) => artworks[guess.artwork]?.title === item.title)
                  .reduce((sum, guess) => sum + guess.points, 0)}{" "}
                / 500
              </p>
              <p>{item.saleNote}</p>
              <p className="art-credit">
                Image: {item.imageCredit}{" "}
                <a href={item.imageSource} target="_blank" rel="noreferrer">
                  Image source and rights
                </a>
                {" · "}
                <a href={item.saleSource} target="_blank" rel="noreferrer">
                  Auction source
                </a>
              </p>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (!artwork || !question) return null;

  return (
    <section className={answered ? "art-game art-answered" : "art-game"}>
      <div className="art-stats">
        <b>
          Artwork {artworkIndex + 1} / {artworks.length}
        </b>
        <span>
          Step {stepIndex + 1} / 3 · {artworkScore} / 500 pts
        </span>
      </div>
      <figure className="art-figure">
        <div className="art-image-frame">
          <img
            key={artwork.title}
            src={artwork.image}
            alt={imageUnavailable ? "" : artwork.imageAlt}
            hidden={imageUnavailable}
            onError={(event) => {
              const image = event.currentTarget;
              if (!image.dataset["fallbackAttempted"]) {
                image.dataset["fallbackAttempted"] = "true";
                image.alt = "";
                image.src = artwork.imageSource.replace("/wiki/File:", "/wiki/Special:FilePath/");
              } else {
                setImageUnavailable(true);
              }
            }}
          />
          {imageUnavailable && <p role="alert">This artwork could not be loaded.</p>}
          {artwork.signatureBlur && (
            <span
              className="art-signature-mask"
              aria-hidden="true"
              style={{
                left: `${artwork.signatureBlur.left}%`,
                top: `${artwork.signatureBlur.top}%`,
                width: `${artwork.signatureBlur.width}%`,
                height: `${artwork.signatureBlur.height}%`,
              }}
            />
          )}
        </div>
      </figure>
      <h2>{question.prompt}</h2>
      {question.type === "choice" ? (
        <div className="art-choices">
          {question.choices.map((choice, index) => (
            <button
              key={choice}
              disabled={answered}
              className={
                answered && index === question.answer
                  ? "correct"
                  : answered && index === selected
                    ? "miss"
                    : ""
              }
              onClick={() => choose(index)}
            >
              {choice}
            </button>
          ))}
        </div>
      ) : (
        <form className="art-estimate" onSubmit={submitEstimate}>
          <label htmlFor="art-estimate">
            {question.type === "year" ? "Your year estimate" : "Your price estimate"}
          </label>
          <div className="art-estimate-row">
            <input
              id="art-estimate"
              type="number"
              min="0"
              step={question.type === "year" ? 1 : "any"}
              required
              disabled={answered}
              value={estimate}
              onChange={(event) => {
                setEstimate(event.target.value);
                setEstimateError("");
              }}
            />
            {question.type === "price" && (
              <label className="art-estimate-scale" htmlFor="art-estimate-scale">
                <span>Unit</span>
                <select
                  id="art-estimate-scale"
                  value={priceScale}
                  disabled={answered}
                  onChange={(event) => {
                    if (isPriceScale(event.target.value)) setPriceScale(event.target.value);
                  }}
                >
                  <option value="usd">USD</option>
                  <option value="thousand">Thousand USD</option>
                  <option value="million">Million USD</option>
                  <option value="billion">Billion USD</option>
                </select>
              </label>
            )}
            <button className="art-action" type="submit" disabled={answered}>
              Lock in estimate
            </button>
          </div>
          {estimateError && <p role="alert">{estimateError}</p>}
        </form>
      )}
      {answered && (
        <div className="art-feedback" role="status">
          <b>
            {question.type === "choice"
              ? selected === question.answer
                ? "Correct!"
                : "Not quite."
              : "Estimate locked in"}
          </b>
          <p>
            Your answer: {formatGuess(question, selected)} · Correct answer:{" "}
            {formatAnswer(question)}
          </p>
          <p>
            +{scoreGuess(question, selected)} / {question.points} points
          </p>
          <p>{question.explanation}</p>
          {stepIndex === 2 && (
            <p>
              <a href={artwork.saleSource} target="_blank" rel="noreferrer">
                Open auction source
              </a>
            </p>
          )}
          <button className="art-action" onClick={next}>
            {current + 1 === totalSteps ? "See results →" : "Next →"}
          </button>
        </div>
      )}
    </section>
  );
}
