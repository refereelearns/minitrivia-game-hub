import { useCallback, useEffect, useRef, useState } from "react";
import { Heart } from "lucide-react";
import { answer, correctAnswers, done, lives, next, questionsFor, today, type Run } from "./daily";
import "./game.css";

const key = (day: string) => "minitrivia:guess-the-language:v2:" + day;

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
        Number.isInteger(item.choice) &&
        item.choice >= 0 &&
        item.choice < 4,
    )
  );
}

function read(day: string): Run | null {
  const saved = localStorage.getItem(key(day));
  if (!saved) return null;
  const parsed: unknown = JSON.parse(saved);
  if (!isRun(parsed, day)) throw new Error("Saved daily challenge is invalid.");
  return parsed;
}

type Move = "start" | "next" | number;

export function GuessLanguage() {
  const [day, setDay] = useState("");
  const [run, setRun] = useState<Run | null>(null);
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

  const move = useCallback(
    async (action: Move) => {
      if (pending.current || !day) return;
      pending.current = true;
      const update = () => {
        if (today() !== day) return sync();
        const saved = read(day);
        if (action === "start" && !saved) {
          const fresh: Run = { day, answers: [], awaitingNext: false };
          localStorage.setItem(key(day), JSON.stringify(fresh));
          setRun(fresh);
          return;
        }
        if (!saved || saved.answers.length !== run?.answers.length) return sync();
        let updated: Run;
        if (typeof action === "number" && !saved.awaitingNext) {
          updated = answer(saved, action);
        } else if (action === "next" && saved.awaitingNext) {
          updated = next(saved);
        } else {
          return sync();
        }
        localStorage.setItem(key(day), JSON.stringify(updated));
        setRun(updated);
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
    [day, run, sync],
  );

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
        <p>Ten words. Three lives. Choose the language each word comes from.</p>
        <p>A wrong answer costs one life. New words arrive at midnight in Berlin.</p>
        <button className="gl-action" onClick={() => void move("start")}>
          Play today’s challenge →
        </button>
        <small>One run per browser each day.</small>
      </section>
    );

  const questions = questionsFor(run.day);
  const score = correctAnswers(run);
  if (done(run))
    return (
      <section className="gl-game">
        <h2>{lives(run) === 0 ? "Out of lives" : "Challenge complete"}</h2>
        <strong className="gl-total">
          {score} / {run.answers.length} correct
        </strong>
        <small>Next challenge at midnight in Berlin.</small>
        <h3>Your answers</h3>
        <ol className="gl-review">
          {run.answers.map((item, index) => {
            const question = questions[index]!;
            const correct = item.choice === question.correctIndex;
            return (
              <li key={index}>
                <b>
                  {index + 1}. {correct ? "Correct" : "Incorrect"}
                </b>
                <p className="gl-word">{question.word}</p>
                {!correct && <p>Your answer: {question.choices[item.choice]}</p>}
                <p>
                  Language: <strong>{question.language}</strong> · means “{question.meaning}” in
                  English
                </p>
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

  return (
    <section className="gl-game">
      <div className="gl-stats">
        <b>
          Question {index + 1} / {questions.length}
        </b>
        <span className="gl-hearts" role="img" aria-label={lives(run) + " lives left"}>
          {[1, 2, 3].map((n) => (
            <Heart key={n} aria-hidden className={n <= lives(run) ? "full" : ""} />
          ))}
        </span>
        <b>{score} correct</b>
      </div>
      <p>Which language is this word from?</p>
      <h2 className="gl-word">{question.word}</h2>
      <div className="gl-choices">
        {question.choices.map((choice, choiceIndex) => (
          <button
            key={choice}
            disabled={answered}
            className={
              answered && choiceIndex === question.correctIndex
                ? "correct"
                : answered && choiceIndex === last?.choice
                  ? "miss"
                  : ""
            }
            onClick={() => void move(choiceIndex)}
          >
            {choice}
          </button>
        ))}
      </div>
      {answered && last && (
        <div role="status">
          <b>{last.choice === question.correctIndex ? "Correct!" : "Not quite."}</b>
          <p>
            This is <strong>{question.language}</strong>. In English, it means “{question.meaning}”.
          </p>
          <p>
            <strong>How to spot it:</strong> {question.explanation}
          </p>
          {last.choice !== question.correctIndex && <p>One life lost.</p>}
          <button className="gl-action" onClick={() => void move("next")}>
            Next word →
          </button>
        </div>
      )}
    </section>
  );
}
