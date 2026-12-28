import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  answer,
  done,
  next,
  questionsFor,
  scoreDistance,
  today,
  totalScore,
  type Run,
} from "./daily";
import "./game.css";

const key = (day: string) => "minitrivia:guess-the-language:v3:" + day;
const WorldMap = lazy(() => import("./WorldMap").then((module) => ({ default: module.WorldMap })));

function isRun(value: unknown, day: string): value is Run {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Run>;
  return (
    candidate.day === day &&
    typeof candidate.awaitingNext === "boolean" &&
    Array.isArray(candidate.answers) &&
    candidate.answers.length <= 10 &&
    candidate.answers.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        Number.isFinite(item.longitude) &&
        item.longitude >= -180 &&
        item.longitude <= 180 &&
        Number.isFinite(item.latitude) &&
        item.latitude >= -90 &&
        item.latitude <= 90 &&
        Number.isFinite(item.distanceKm) &&
        item.distanceKm >= 0 &&
        Number.isInteger(item.points) &&
        item.points >= 0 &&
        item.points <= 1000 &&
        typeof item.closestCountryId === "string" &&
        typeof item.closestCountryName === "string" &&
        typeof item.inside === "boolean",
    )
  );
}

function read(day: string): Run | null {
  const saved = localStorage.getItem(key(day));
  if (!saved) return null;
  const parsed: unknown = JSON.parse(saved);
  if (!isRun(parsed, day)) throw new Error("Saved daily challenge is invalid.");
  const normalized: Run = {
    ...parsed,
    answers: parsed.answers.map((item) => ({
      ...item,
      points: scoreDistance(item.distanceKm),
    })),
  };
  if (normalized.answers.some((item, index) => item.points !== parsed.answers[index]!.points))
    localStorage.setItem(key(day), JSON.stringify(normalized));
  return normalized;
}

type Move = "start" | "next" | "submit";

export function GuessLanguage() {
  const [day, setDay] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [pin, setPin] = useState<[number, number] | null>(null);
  const [error, setError] = useState(false);
  const pending = useRef(false);

  const sync = useCallback(() => {
    try {
      const date = today();
      const saved = read(date);
      setRun(saved);
      setPin(
        saved?.awaitingNext
          ? [
              saved.answers[saved.answers.length - 1]!.longitude,
              saved.answers[saved.answers.length - 1]!.latitude,
            ]
          : null,
      );
      setDay(date);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    sync();
    const refresh = () => {
      if (today() !== day) sync();
    };
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, [day, sync]);

  const move = useCallback(
    async (action: Move) => {
      if (pending.current || !day) return;
      pending.current = true;
      const update = async () => {
        if (today() !== day) return sync();
        const saved = read(day);
        if (action === "start" && !saved) {
          const fresh: Run = { day, answers: [], awaitingNext: false };
          localStorage.setItem(key(day), JSON.stringify(fresh));
          setRun(fresh);
          setPin(null);
          return;
        }
        if (!saved || saved.answers.length !== run?.answers.length) return sync();
        let updated: Run;
        if (action === "submit" && !saved.awaitingNext && pin) {
          const { closestArea } = await import("./map");
          const question = questionsFor(day)[saved.answers.length]!;
          const result = closestArea(pin[0], pin[1], question.countryIds);
          updated = answer(saved, pin[0], pin[1], result);
        } else if (action === "next" && saved.awaitingNext) {
          updated = next(saved);
        } else {
          return sync();
        }
        localStorage.setItem(key(day), JSON.stringify(updated));
        setRun(updated);
        if (action === "next") setPin(null);
      };
      try {
        if (navigator.locks) await navigator.locks.request(key(day), update);
        else await update();
      } catch {
        setError(true);
      } finally {
        pending.current = false;
      }
    },
    [day, pin, run, sync],
  );

  useEffect(() => {
    if (!run?.awaitingNext) return;
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || event.altKey || event.metaKey || event.ctrlKey)
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("a, input, textarea, select, summary, .gl-map-controls")
      )
        return;
      event.preventDefault();
      void move("next");
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [move, run?.awaitingNext]);

  if (error)
    return (
      <p>
        Daily game data could not be read or saved. Check browser storage and{" "}
        <button onClick={sync}>retry</button>.
      </p>
    );
  if (!day) return <p>Loading today’s challenge…</p>;

  if (!run)
    return (
      <section className="gl-game">
        <p className="gl-date">Daily challenge · {day}</p>
        <p>Ten words. Pin the place where each language has official status.</p>
        <p>Your score is based on the distance to the nearest official territory.</p>
        <p>New words arrive at midnight in Berlin.</p>
        <button className="gl-action" onClick={() => void move("start")}>
          Play today’s challenge →
        </button>
        <small>One run per browser each day.</small>
      </section>
    );

  const questions = questionsFor(run.day);
  const score = totalScore(run);
  if (done(run) && !run.awaitingNext)
    return (
      <section className="gl-game">
        <h2>Challenge complete</h2>
        <strong className="gl-total">{score} pts</strong>
        <p>{run.answers.filter((item) => item.inside).length} guesses inside an official area</p>
        <small>Next challenge at midnight in Berlin.</small>
        <h3>Your answers</h3>
        <ol className="gl-review">
          {run.answers.map((item, index) => {
            const question = questions[index]!;
            return (
              <li key={index}>
                <b>
                  {index + 1}. {question.language} · {item.points} pts
                </b>
                <p className="gl-word">{question.word}</p>
                <p>
                  {item.inside
                    ? "Inside an official area"
                    : `${Math.round(item.distanceKm)} km from the nearest official area (${item.closestCountryName})`}
                </p>
                <p>Meaning: “{question.meaning}”</p>
                <p>
                  <strong>How to spot it:</strong> {question.explanation}
                </p>
              </li>
            );
          })}
        </ol>
      </section>
    );

  const answered = run.awaitingNext;
  const index = run.answers.length - (answered ? 1 : 0);
  const question = questions[index]!;
  const last = run.answers[index];
  const currentPin = answered && last ? ([last.longitude, last.latitude] as [number, number]) : pin;

  return (
    <section className="gl-game gl-active">
      <div className="gl-map-container">
        <Suspense fallback={<p>Loading map…</p>}>
          <WorldMap
            pin={currentPin}
            onPinChange={setPin}
            onSubmitGuess={() => void move("submit")}
            locked={answered}
            highlightedCountries={answered ? question.countryIds : []}
          />
        </Suspense>
      </div>
      <div className="gl-overlay">
        <div className="gl-stats">
          <b>
            Question {index + 1} / {questions.length}
          </b>
          <b>{score} pts</b>
        </div>
        <p>Which language is this word from?</p>
        <h2 className="gl-word">{question.word}</h2>
        {answered && last ? (
          <>
            <div className="gl-feedback" role="status">
              <p>
                The language is <strong>{question.language}</strong>. In English, the word means “
                {question.meaning}”.
              </p>
              <p>
                <b>
                  {last.inside
                    ? "Inside an official area!"
                    : `${Math.round(last.distanceKm)} km from the nearest official area`}
                </b>
                <br />
                Closest area: <strong>{last.closestCountryName}</strong> · +{last.points} points
              </p>
              <p>
                <strong>How to spot it:</strong> {question.explanation}
              </p>
            </div>
            <button className="gl-action" onClick={() => void move("next")}>
              {done(run) ? "View results →" : "Next word →"}
            </button>
          </>
        ) : (
          <>
            <p>Place your pin on the map, then submit your guess.</p>
            <button className="gl-action" disabled={!pin} onClick={() => void move("submit")}>
              Submit guess →
            </button>
          </>
        )}
      </div>
    </section>
  );
}
