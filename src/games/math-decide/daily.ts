import { bank, editions, q, type Question } from "./questions";

export const questionsPerRun = 10;
export const accuracyPoints = 75;
export const speedBonus = 25;

const berlin = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function today(now = new Date()) {
  return berlin.format(now);
}

function mix(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}

function freshQuestion(serial: number): Question {
  const n = Math.floor(serial / 5) + 100;
  const family = serial % 5;
  switch (family) {
    case 0:
      return q(
        "Which number is larger?",
        `${n}^2`,
        n ** 2,
        `${n - 1} × ${n + 1}`,
        (n - 1) * (n + 1),
        `(${n} − 1)(${n} + 1) = ${n}² − 1, so ${n}² is larger by 1.`,
      );
    case 1:
      return q(
        "Which number is larger?",
        `${n} × ${n + 3}`,
        n * (n + 3),
        `${n + 1}^2`,
        (n + 1) ** 2,
        `The first is ${n ** 2 + 3 * n}; the square is ${n ** 2 + 2 * n + 1}, so the first is larger by ${n - 1}.`,
      );
    case 2:
      return q(
        "Which number is larger?",
        `${n} × ${n + 3}`,
        n * (n + 3),
        `${n + 1} × ${n + 2}`,
        (n + 1) * (n + 2),
        `The second product is ${n ** 2 + 3 * n + 2}, two more than the first product, ${n ** 2 + 3 * n}.`,
      );
    case 3:
      return q(
        "Which number is larger?",
        `${n - 2} × ${n + 2}`,
        (n - 2) * (n + 2),
        `${n}^2 − 5`,
        n ** 2 - 5,
        `(${n} − 2)(${n} + 2) = ${n}² − 4, so it is larger by 1.`,
      );
    default:
      return q(
        "Which number is larger?",
        `${n}^2 + ${n}`,
        n ** 2 + n,
        `${n} × ${n + 1} − 1`,
        n * (n + 1) - 1,
        `The second is ${n} × (${n} + 1) − 1, so the first is larger by 1.`,
      );
  }
}

export function questionsFor(day: string): Question[] {
  const offset = Math.floor((Date.parse(day) - Date.UTC(2026, 10, 27)) / 86400000);
  const questions =
    editions[day]?.slice(0, questionsPerRun) ??
    (offset >= 3
      ? Array.from({ length: questionsPerRun }, (_, slot) =>
          freshQuestion((offset - 3) * questionsPerRun + slot),
        )
      : bank
          .slice(0, questionsPerRun)
          .map(
            (variants) =>
              variants[((offset % variants.length) + variants.length) % variants.length]!,
          ));
  return questions.map((question, slot) =>
    mix(offset * 31 + slot) % 2
      ? {
          ...question,
          labels: [question.labels[1], question.labels[0]] as const,
          values: [question.values[1], question.values[0]] as const,
        }
      : question,
  );
}

export const limit = 10000;
export interface Answer {
  side: number | null;
  elapsed: number;
  points: number;
}
export interface Run {
  day: string;
  questions: Question[];
  answers: Answer[];
  deadline: number | null;
  roundMs?: number;
}
export function done(run: Run) {
  return run.answers.length === run.questions.length;
}
export function winner(q: Question) {
  return q.values[0] > q.values[1] ? 0 : 1;
}
export function answer(run: Run, side: number | null, now: number): Run {
  if (run.deadline === null || done(run)) return run;
  const remaining = Math.min(limit, Math.max(0, run.deadline - now));
  if (!remaining) side = null;
  const points =
    side === winner(run.questions[run.answers.length]!)
      ? accuracyPoints + Math.round((speedBonus * remaining) / limit)
      : 0;
  return {
    ...run,
    deadline: null,
    answers: [...run.answers, { side, elapsed: limit - remaining, points }],
  };
}
