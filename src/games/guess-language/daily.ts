import { words, type WordEntry } from "./questions";

const berlin = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function today(now = new Date()) {
  return berlin.format(now);
}

export interface Question {
  word: string;
  meaning: string;
  language: string;
  explanation: string;
  choices: string[];
  correctIndex: number;
}

export interface Answer {
  choice: number;
}

export interface Run {
  day: string;
  answers: Answer[];
  awaitingNext: boolean;
}

const questionCount = 10;
const startingLives = 3;
const choiceCount = 4;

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

function shuffled<T>(items: T[], random: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function normalizedWord(entry: WordEntry) {
  return entry.word.normalize("NFC").toLocaleLowerCase();
}

export function questionsFor(day: string): Question[] {
  const random = randomFor(day);
  return shuffled(words, random)
    .slice(0, questionCount)
    .map((entry) => {
      const distractors = shuffled(
        words.filter(
          (candidate) =>
            candidate.language !== entry.language &&
            normalizedWord(candidate) !== normalizedWord(entry),
        ),
        random,
      ).slice(0, choiceCount - 1);
      const choices = shuffled(
        [entry.language, ...distractors.map((distractor) => distractor.language)],
        random,
      );
      return {
        word: entry.word,
        meaning: entry.meaning,
        language: entry.language,
        explanation: entry.explanation,
        choices,
        correctIndex: choices.indexOf(entry.language),
      };
    });
}

export function lives(run: Run) {
  const questions = questionsFor(run.day);
  const mistakes = run.answers.filter(
    (answer, index) => answer.choice !== questions[index]?.correctIndex,
  );
  return Math.max(0, startingLives - mistakes.length);
}

export function done(run: Run) {
  return lives(run) === 0 || run.answers.length === questionCount;
}

export function answer(run: Run, choice: number): Run {
  if (
    run.awaitingNext ||
    done(run) ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice >= choiceCount
  )
    return run;
  return { ...run, answers: [...run.answers, { choice }], awaitingNext: true };
}

export function next(run: Run): Run {
  if (!run.awaitingNext || done(run)) return run;
  return { ...run, awaitingNext: false };
}

export function correctAnswers(run: Run) {
  const questions = questionsFor(run.day);
  return run.answers.filter((answer, index) => answer.choice === questions[index]?.correctIndex)
    .length;
}
