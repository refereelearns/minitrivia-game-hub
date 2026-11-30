import { words, type WordEntry } from "./questions";
import { areasByLanguage } from "./regions";
import type { ClosestArea } from "./map";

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
  countryIds: string[];
}

export interface Answer {
  longitude: number;
  latitude: number;
  distanceKm: number;
  points: number;
  closestCountryId: string;
  closestCountryName: string;
  inside: boolean;
}

export interface Run {
  day: string;
  answers: Answer[];
  awaitingNext: boolean;
}

const questionCount = 10;
const startingLives = 3;
const earthRadiusKm = 6371.0088;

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

export function questionsFor(day: string): Question[] {
  const random = randomFor(day);
  return shuffled(words, random)
    .slice(0, questionCount)
    .map((entry) => {
      const countryIds = areasByLanguage[entry.language];
      if (!countryIds?.length) throw new Error("No mapped legal territories for " + entry.language);
      return {
        word: entry.word,
        meaning: entry.meaning,
        language: entry.language,
        explanation: entry.explanation,
        countryIds,
      };
    });
}

export function lives(run: Run) {
  const mistakes = run.answers.filter((answer) => !answer.inside);
  return Math.max(0, startingLives - mistakes.length);
}

export function done(run: Run) {
  return lives(run) === 0 || run.answers.length === questionCount;
}

export function scoreDistance(distanceKm: number) {
  const maximumDistanceKm = Math.PI * earthRadiusKm;
  return Math.round(1000 * Math.max(0, 1 - distanceKm / maximumDistanceKm));
}

export function answer(run: Run, longitude: number, latitude: number, result: ClosestArea): Run {
  if (
    run.awaitingNext ||
    done(run) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  )
    return run;
  return {
    ...run,
    answers: [
      ...run.answers,
      {
        longitude,
        latitude,
        distanceKm: result.distanceKm,
        points: scoreDistance(result.distanceKm),
        closestCountryId: result.countryId,
        closestCountryName: result.countryName,
        inside: result.inside,
      },
    ],
    awaitingNext: true,
  };
}

export function next(run: Run): Run {
  if (!run.awaitingNext || done(run)) return run;
  return { ...run, awaitingNext: false };
}

export function totalScore(run: Run) {
  return run.answers.reduce((sum, item) => sum + item.points, 0);
}
