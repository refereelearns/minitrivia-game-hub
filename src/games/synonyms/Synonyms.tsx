import { useCallback, useEffect, useRef, useState } from "react";
import {
  challengeFor,
  isLegacyUnscoredRun,
  isRun,
  matchAnswer,
  normalizeAnswer,
  today,
  type Run,
} from "./daily";
import "./game.css";

const key = (day: string) => "minitrivia:synonyms:v1:" + day;

function read(day: string): Run | null {
  const saved = localStorage.getItem(key(day));
  if (!saved) return null;
  const parsed: unknown = JSON.parse(saved);
  if (isLegacyUnscoredRun(parsed, day)) {
    localStorage.removeItem(key(day));
    return null;
  }
  if (!isRun(parsed, day)) throw new Error("Saved Synonyms challenge is invalid.");
  return parsed;
}

export function Synonyms() {
  const [day, setDay] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [answer, setAnswer] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(false);

  const sync = useCallback(() => {
    try {
      const date = today();
      setRun(read(date));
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

  const submit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const answerToSave = answer.trim();
      if (pending.current || !day || !answerToSave) return;
      pending.current = true;
      const update = () => {
        if (today() !== day) return sync();
        if (read(day)) return sync();
        const match = matchAnswer(challengeFor(day), answerToSave);
        if (!match) {
          setAnswerError("We couldn't match that answer. Try another synonym or related phrase.");
          return;
        }
        if (match.corrections > 0) {
          setAnswer(match.term);
          setAnswerError("");
          setAwaitingConfirmation(true);
          return;
        }
        const saved: Run = {
          day,
          answer: answerToSave,
          matchedAnswer: match.term,
          points: match.tier.points,
          rarity: match.tier.rarity,
        };
        localStorage.setItem(key(day), JSON.stringify(saved));
        setAnswerError("");
        setAwaitingConfirmation(false);
        setRun(saved);
      };
      try {
        if (navigator.locks) await navigator.locks.request(key(day), update);
        else update();
      } catch {
        setError(true);
      } finally {
        pending.current = false;
      }
    },
    [answer, day, sync],
  );

  if (error)
    return (
      <p>
        Daily game data could not be read or saved. Check browser storage and{" "}
        <button onClick={sync}>retry</button>.
      </p>
    );
  if (!day) return <p>Loading today’s challenge…</p>;

  const challenge = challengeFor(day);
  const maxPoints = Math.max(...challenge.answers.map((tier) => tier.points));
  const otherAnswers = run
    ? challenge.answers.filter((tier) => tier.points === maxPoints).flatMap((tier) => tier.terms)
    : [];
  return (
    <section className="syn-game">
      <p className="syn-date">Daily challenge · {day}</p>
      <p>One word. One final answer. How rare can you get?</p>
      <h2>{challenge.word}</h2>
      <p>{challenge.prompt}</p>
      {!run ? (
        <form className="syn-form" onSubmit={(event) => void submit(event)}>
          <label htmlFor="syn-answer">Your synonym or related word</label>
          <div className="syn-entry">
            <input
              id="syn-answer"
              className={awaitingConfirmation ? "syn-corrected" : undefined}
              autoComplete="off"
              aria-invalid={Boolean(answerError)}
              aria-describedby={answerError ? "syn-answer-error" : undefined}
              maxLength={60}
              required
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value);
                setAnswerError("");
                setAwaitingConfirmation(false);
              }}
            />
            <button className="syn-action" type="submit" disabled={!answer.trim()}>
              Lock in answer
            </button>
          </div>
          {answerError && (
            <p className="syn-error" id="syn-answer-error" role="alert">
              {answerError}
            </p>
          )}
          <small>
            Related ideas count too. We can correct up to five typos; if we can’t tell what you
            meant, you can try again.
          </small>
        </form>
      ) : (
        <div className="syn-result" role="status">
          <p>
            Your answer: <strong>{run.matchedAnswer ?? run.answer}</strong>
          </p>
          <strong className="syn-total">{run.points} pts</strong>
          <p>
            {run.rarity
              ? `${run.rarity} find — nicely done!`
              : "That answer wasn’t in today’s scoring list, so it earns 0 points."}
          </p>
          <p>
            Maximum-score answers: <strong>{otherAnswers.join(", ")}</strong>
          </p>
          <small>That’s your answer for today. A new word arrives at midnight in Berlin.</small>
        </div>
      )}
      <details className="syn-scoring">
        <summary>How scoring works</summary>
        <p>
          Answers can be synonyms or closely related words. The rarer the accepted answer, the more
          it scores.
        </p>
        <ul>
          <li>Common: 10 points</li>
          <li>Related: 15 points</li>
          <li>Familiar: 25 points</li>
          <li>Uncommon: 50 points</li>
          <li>Rare: 75 points</li>
          <li>Exceptional: 100 points</li>
        </ul>
        <p>
          Scoring is curated for each word. Typos can be corrected; unclear answers can be retried.
        </p>
      </details>
    </section>
  );
}
