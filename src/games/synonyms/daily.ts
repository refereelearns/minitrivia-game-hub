import {
  challenges,
  excludedExpandedTerms,
  wordClassRejectedTerms,
  type AnswerTier,
  type Challenge,
} from "./questions";

const berlin = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const berlinDateTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export function today(now = new Date()) {
  return berlin.format(now);
}

function berlinOffsetMinutes(instant: Date) {
  const parts = berlinDateTime.formatToParts(instant);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const berlinTimeAsUtc = Date.UTC(
    part("year"),
    part("month") - 1,
    part("day"),
    part("hour"),
    part("minute"),
    part("second"),
  );
  return Math.round((berlinTimeAsUtc - instant.getTime()) / 60_000);
}

export function nextChallengeAt(now = new Date()) {
  const [year, month, day] = today(now).split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year!, month! - 1, day! + 1));
  const utcMidnight = Date.UTC(
    tomorrow.getUTCFullYear(),
    tomorrow.getUTCMonth(),
    tomorrow.getUTCDate(),
  );
  const offset = berlinOffsetMinutes(new Date(utcMidnight));
  return new Date(utcMidnight - offset * 60_000);
}

export function challengeFor(day: string): Challenge {
  const offset = Math.floor((Date.parse(day) - Date.UTC(2026, 10, 30)) / 86400000);
  const index = ((offset % challenges.length) + challenges.length) % challenges.length;
  return challenges[index]!;
}

export function normalizeAnswer(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export interface AnswerMatch {
  tier: AnswerTier;
  term: string;
  corrections: number;
}

function editDistance(left: string, right: string) {
  const matrix = Array.from({ length: left.length + 1 }, () =>
    Array<number>(right.length + 1).fill(0),
  );
  for (let i = 0; i <= left.length; i++) matrix[i]![0] = i;
  for (let j = 0; j <= right.length; j++) matrix[0]![j] = j;

  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,
        matrix[i]![j - 1]! + 1,
        matrix[i - 1]![j - 1]! + cost,
      );
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
        matrix[i]![j] = Math.min(matrix[i]![j]!, matrix[i - 2]![j - 2]! + cost);
      }
    }
  }
  return matrix[left.length]![right.length]!;
}

function typoLimit(inputLength: number, candidateLength: number) {
  const limit = Math.min(5, Math.max(2, Math.ceil(Math.max(inputLength, candidateLength) * 0.35)));
  return Math.min(inputLength, candidateLength) < 5 ? Math.min(limit, 1) : limit;
}

export function matchAnswer(challenge: Challenge, answer: string): AnswerMatch | null {
  const normalized = normalizeAnswer(answer);
  if (!normalized) return null;

  const isExactAcceptedAnswer = challenge.answers.some((tier) =>
    tier.terms.some((term) => normalizeAnswer(term) === normalized),
  );
  const isExactRejectedWordClassAnswer = (wordClassRejectedTerms[challenge.word] ?? []).some(
    (term) => normalizeAnswer(term) === normalized,
  );
  if (!isExactAcceptedAnswer && isExactRejectedWordClassAnswer) return null;

  if (
    !isExactAcceptedAnswer &&
    (excludedExpandedTerms[challenge.word] ?? []).some((term) => {
      const candidate = normalizeAnswer(term);
      return (
        editDistance(normalized, candidate) <=
        typoLimit(normalized.length, candidate.length)
      );
    })
  ) {
    return null;
  }

  let closest: AnswerMatch | null = null;
  for (const tier of challenge.answers) {
    for (const term of tier.terms) {
      const candidate = normalizeAnswer(term);
      const corrections = editDistance(normalized, candidate);
      if (corrections === 0) return { tier, term, corrections };
      if (
        !closest ||
        corrections < closest.corrections ||
        (corrections === closest.corrections && tier.points < closest.tier.points)
      ) {
        closest = { tier, term, corrections };
      }
    }
  }
  if (!closest) return null;
  return closest.corrections <= typoLimit(normalized.length, normalizeAnswer(closest.term).length)
    ? closest
    : null;
}

export function scoreAnswer(challenge: Challenge, answer: string): AnswerTier | null {
  return matchAnswer(challenge, answer)?.tier ?? null;
}

export interface Run {
  day: string;
  answer: string;
  matchedAnswer?: string;
  points: number;
  rarity: string | null;
}

export function isRun(value: unknown, day: string): value is Run {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Run>;
  if (
    candidate.day !== day ||
    typeof candidate.answer !== "string" ||
    candidate.answer.length > 60 ||
    !candidate.answer.trim() ||
    (candidate.matchedAnswer !== undefined && typeof candidate.matchedAnswer !== "string")
  )
    return false;
  const match = matchAnswer(challengeFor(day), candidate.answer);
  return (
    candidate.points === (match?.tier.points ?? 0) &&
    candidate.rarity === (match?.tier.rarity ?? null) &&
    (candidate.matchedAnswer === undefined ||
      normalizeAnswer(candidate.matchedAnswer) === normalizeAnswer(match?.term ?? ""))
  );
}

export function isLegacyUnscoredRun(value: unknown, day: string): boolean {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Run>;
  return (
    candidate.day === day &&
    typeof candidate.answer === "string" &&
    candidate.matchedAnswer === undefined &&
    candidate.points === 0 &&
    candidate.rarity === null
  );
}
