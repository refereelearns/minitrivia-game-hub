import { questionBank, questionCategories, type EstimateQuestion } from "./questions";

export const questionsPerRun = 7;
export const pointsPerQuestion = 100;

const berlin = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function today(now = new Date()) {
  return berlin.format(now);
}

function randomFor(day: string) {
  let seed = 2166136261;
  for (const char of day) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function questionsFor(day: string): EstimateQuestion[] {
  const random = randomFor(day);
  const shuffle = <T>(items: T[]) => {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex]!, shuffled[index]!];
    }
    return shuffled;
  };
  const categories = shuffle([...questionCategories]).slice(0, questionsPerRun);
  const selected = categories.map((category) => {
    const categoryQuestions = questionBank.filter((question) => question.category === category);
    if (categoryQuestions.length === 0) throw new Error(`No questions for category: ${category}`);
    return categoryQuestions[Math.floor(random() * categoryQuestions.length)]!;
  });
  return shuffle(selected);
}

export function scoreGuess(question: EstimateQuestion, guess: number) {
  if (!Number.isFinite(guess) || guess < 0) return 0;
  const fraction = Math.max(0, 1 - Math.abs(guess - question.answer) / question.answer);
  return Math.round(pointsPerQuestion * fraction);
}

export interface Guess {
  value: number;
  points: number;
  elapsedMs: number;
}

export interface Run {
  day: string;
  answers: Guess[];
  questionStartedAt: number | null;
  awaitingNext: boolean;
}

export function done(run: Run) {
  return run.answers.length === questionsPerRun;
}

export function answer(run: Run, value: number, now: number): Run {
  if (
    run.awaitingNext ||
    done(run) ||
    run.questionStartedAt === null ||
    !Number.isFinite(value) ||
    value < 0
  )
    return run;

  const question = questionsFor(run.day)[run.answers.length]!;
  const next = {
    ...run,
    answers: [
      ...run.answers,
      {
        value,
        points: scoreGuess(question, value),
        elapsedMs: Math.max(0, now - run.questionStartedAt),
      },
    ],
    questionStartedAt: null,
    awaitingNext: true,
  };
  return done(next) ? { ...next, awaitingNext: false } : next;
}

export function next(run: Run, now: number): Run {
  if (!run.awaitingNext || done(run)) return run;
  return { ...run, awaitingNext: false, questionStartedAt: now };
}

export function totalScore(run: Run) {
  return run.answers.reduce((sum, item) => sum + item.points, 0);
}

export function totalTime(run: Run) {
  return run.answers.reduce((sum, item) => sum + item.elapsedMs, 0);
}

export function isRun(value: unknown, day: string): value is Run {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Run>;
  if (
    candidate.day !== day ||
    !Array.isArray(candidate.answers) ||
    candidate.answers.length > questionsPerRun ||
    typeof candidate.awaitingNext !== "boolean"
  )
    return false;

  const questions = questionsFor(day);
  const validAnswers = candidate.answers.every((item, index) => {
    if (!item || typeof item !== "object") return false;
    const guess = item as Partial<Guess>;
    return (
      typeof guess.value === "number" &&
      Number.isFinite(guess.value) &&
      guess.value >= 0 &&
      guess.points === scoreGuess(questions[index]!, guess.value) &&
      typeof guess.elapsedMs === "number" &&
      Number.isFinite(guess.elapsedMs) &&
      guess.elapsedMs >= 0
    );
  });
  if (!validAnswers) return false;

  if (candidate.answers.length === questionsPerRun) {
    return candidate.questionStartedAt === null && !candidate.awaitingNext;
  }
  if (candidate.awaitingNext) return candidate.questionStartedAt === null;
  return (
    typeof candidate.questionStartedAt === "number" && Number.isFinite(candidate.questionStartedAt)
  );
}

export interface PlayerProfile {
  id: string;
  nickname: string;
}

export interface LeaderboardEntry {
  playerId: string;
  nickname: string;
  day: string;
  score: number;
  elapsedMs: number;
}

export function isPlayerProfile(value: unknown): value is PlayerProfile {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<PlayerProfile>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.nickname === "string" &&
    candidate.nickname.length > 0 &&
    candidate.nickname.length <= 24
  );
}

export function isLeaderboardEntry(value: unknown, day: string): value is LeaderboardEntry {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<LeaderboardEntry>;
  return (
    typeof candidate.playerId === "string" &&
    typeof candidate.nickname === "string" &&
    candidate.nickname.length > 0 &&
    candidate.nickname.length <= 24 &&
    candidate.day === day &&
    typeof candidate.score === "number" &&
    Number.isInteger(candidate.score) &&
    candidate.score >= 0 &&
    candidate.score <= questionsPerRun * pointsPerQuestion &&
    typeof candidate.elapsedMs === "number" &&
    Number.isFinite(candidate.elapsedMs) &&
    candidate.elapsedMs >= 0
  );
}
