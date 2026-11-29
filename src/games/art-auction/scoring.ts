import type { ArtQuestion } from "./artworks";

export const priceScales = {
  usd: 1,
  thousand: 1_000,
  million: 1_000_000,
  billion: 1_000_000_000,
} as const;

export type PriceScale = keyof typeof priceScales;

export function isPriceScale(value: string): value is PriceScale {
  return Object.prototype.hasOwnProperty.call(priceScales, value);
}

export function priceEstimateInUsd(estimate: number, scale: PriceScale) {
  return estimate * priceScales[scale];
}

export function scoreGuess(question: ArtQuestion, guess: number) {
  if (question.type === "choice") return guess === question.answer ? question.points : 0;

  const difference = Math.abs(guess - question.answer);
  if (question.type === "year") {
    if (difference > 150) return 0;
    return Math.max(1, Math.round(question.points * (1 - difference / 150)));
  }

  const accuracy = Math.max(0, 1 - difference / question.answer);
  return Math.round(question.points * accuracy);
}

export function formatAnswer(question: ArtQuestion) {
  if (question.type === "choice") return question.choices[question.answer]!;
  if (question.type === "year") return String(question.answer);
  return "$" + new Intl.NumberFormat("en-US").format(question.answer);
}

export function formatGuess(question: ArtQuestion, guess: number) {
  if (question.type === "choice") return question.choices[guess]!;
  if (question.type === "year") return String(guess);
  return "$" + new Intl.NumberFormat("en-US").format(guess);
}
