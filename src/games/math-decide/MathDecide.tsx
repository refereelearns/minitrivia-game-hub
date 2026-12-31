import { useCallback, useEffect, useRef, useState } from "react";
import {
  accuracyPoints,
  answer,
  done,
  limit,
  questionsPerRun,
  speedBonus,
  today,
  winner,
  type Run,
} from "./daily";
import { loadMathDaily } from "./content";
import "./game.css";

const key = (day: string) => "minitrivia:math-decide:v1:" + day;
function read(day: string): Run | null {
  const saved = localStorage.getItem(key(day));
  if (!saved) return null;
  const run: Run = JSON.parse(saved);
  // Keep the original start time if an older 15-second round is resumed.
  if (run.deadline !== null) run.deadline += limit - (run.roundMs ?? 15000);
  const questions = run.questions.slice(0, questionsPerRun);
  const answers = run.answers.slice(0, questions.length).map((entry, index) => {
    const remaining = Math.min(limit, Math.max(0, limit - entry.elapsed));
    const points =
      entry.side === winner(questions[index]!)
        ? accuracyPoints + Math.round((speedBonus * remaining) / limit)
        : 0;
    return { ...entry, points };
  });
  return { ...run, questions, answers, roundMs: limit };
}
function Formula({ text }: { text: string }) {
  const [base, exponent] = text.split("^");
  return (
    <>
      {base}
      {exponent && <sup>{exponent}</sup>}
    </>
  );
}
function breakdown(points: number) {
  return points
    ? `${accuracyPoints} for accuracy + ${points - accuracyPoints} for speed = ${points} pts`
    : "0 for accuracy + 0 for speed = 0 pts";
}

function ScoringGuide() {
  return (
    <details className="md-scoring">
      <summary>How scoring works</summary>
      <p>
        A correct answer earns {accuracyPoints} points. The speed bonus starts at {speedBonus} and
        decreases evenly to 0 over {limit / 1000} seconds, rounded to the nearest whole point. Wrong
        answers and timeouts earn 0.
      </p>
      <p>Example: answer correctly in 4 seconds → 75 + 15 = 90 points.</p>
    </details>
  );
}
type Move = "start" | "next" | number | null;

export function MathDecide() {
  const [day, setDay] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [resultsFor, setResultsFor] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [contentError,setContentError]=useState(false);
  const [starting,setStarting]=useState(false);
  const [now, setNow] = useState(Date.now);
  const pending = useRef(false);

  const sync = useCallback(() => {
    try {
      const date = today();
      setRun(read(date));
      setDay(date);
      setNow(Date.now());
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
      const at = Date.now();
      const update = () => {
        if (today() !== day) return sync();
        const saved = read(day);
        // A stale tab or a second click may only act on the round it displayed.
        if (saved?.deadline !== run?.deadline || saved?.answers.length !== run?.answers.length)
          return sync();
        let next: Run;
        if (action === "start" && !saved) {
          // Resolve today's approved content before starting the timer.
          setStarting(true);
          setContentError(false);
          return (async()=>{
            let questions;
            try{questions=await loadMathDaily(day);}catch{setContentError(true);return;}
            // The date or another tab may have changed while the network request was running.
            if(today()!==day||read(day))return sync();
            const fresh:Run={day,questions,answers:[],roundMs:limit,deadline:Date.now()+limit};
            localStorage.setItem(key(day),JSON.stringify(fresh));
            setRun(fresh);
            setNow(Date.now());
          })();
        } else if (saved && !done(saved) && action === "next" && saved.deadline === null) {
          next = { ...saved, deadline: at + limit };
        } else if (
          saved &&
          saved.deadline !== null &&
          (action === null || typeof action === "number")
        ) {
          next = answer(saved, action, at);
        } else return;
        localStorage.setItem(key(day), JSON.stringify(next));
        setRun(next);
        setNow(Date.now());
      };
      try {
        if (navigator.locks) await navigator.locks.request(key(day), update);
        else {const work=update();if(work)await work;}
      } catch {
        setError(true);
      } finally {
        pending.current = false;
        if(action==="start")setStarting(false);
      }
    },
    [day, run, sync],
  );

  const continueAfterAnswer = useCallback(() => {
    if (!run || run.deadline !== null) return;
    if (done(run)) setResultsFor(day);
    else void move("next");
  }, [day, move, run]);

  useEffect(() => {
    if (!run || run.deadline !== null || (done(run) && resultsFor === day)) return;
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || event.altKey || event.metaKey || event.ctrlKey)
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("a, input, textarea, select, summary")
      )
        return;
      event.preventDefault();
      continueAfterAnswer();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [continueAfterAnswer, day, resultsFor, run]);

  useEffect(() => {
    if (!run?.deadline) return;
    const deadline = run.deadline;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time >= deadline) void move(null);
    };
    tick();
    const timer = window.setInterval(tick, 80);
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        void move(event.key === "ArrowLeft" ? 0 : 1);
      }
    };
    window.addEventListener("keydown", press);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", press);
    };
  }, [run, move]);

  if (error)
    return (
      <p>
        Browser storage is unavailable. Enable it to save your daily attempt.{" "}
        <button onClick={sync}>Retry</button>
      </p>
    );
  if (!day) return <p>Loading today’s challenge…</p>;
  if (!run)
    return (
      <section className="md-game">
        <p className="md-date">Daily challenge · {day}</p>
        <p>
          {questionsPerRun} comparisons. Pick a card or use ← and → within {limit / 1000} seconds.
        </p>
        <p>
          Earn {accuracyPoints} points per correct answer and up to {speedBonus} more for speed.
          Wrong answers and timeouts earn no points.
        </p>
        <button className="md-action" disabled={starting} onClick={() => void move("start")}>
          {starting?"Loading today’s challenge…":"Play today’s challenge →"}
        </button>
        {contentError&&<p role="alert">Today’s challenge is temporarily unavailable. Please try again.</p>}
        <small>One run per browser. New questions at midnight in Berlin.</small>
        <ScoringGuide />
      </section>
    );

  const score = run.answers.reduce((sum, a) => sum + a.points, 0);
  if (done(run) && resultsFor === day)
    return (
      <section className="md-game">
        <h2>Challenge complete</h2>
        <strong className="md-total">{score} pts</strong>
        <p>
          {run.answers.filter((a) => a.points).length} correct · {run.answers.length} of{" "}
          {run.questions.length} rounds played
        </p>
        <small>Next challenge at midnight in Berlin.</small>
        <h3>Your run &amp; solutions</h3>
        <ol className="md-review">
          {run.answers.map((a, i) => {
            const q = run.questions[i]!;
            return (
              <li key={i}>
                <b>
                  {i + 1}. {a.points ? "Correct" : a.side === null ? "Timed out" : "Incorrect"}
                </b>{" "}
                · {(a.elapsed / 1000).toFixed(1)} s · +{a.points} pts
                <div>{breakdown(a.points)}</div>
                <p>{q.prompt}</p>
                <div>
                  <Formula text={q.labels[0]} /> vs. <Formula text={q.labels[1]} />
                </div>
                <div>
                  Your choice: <Formula text={a.side === null ? "No answer" : q.labels[a.side]!} />
                </div>
                <div>
                  Solution:{" "}
                  <strong>
                    <Formula text={q.labels[winner(q)]} />
                  </strong>
                </div>
                <details>
                  <summary>Why?</summary>
                  {q.solution}
                </details>
              </li>
            );
          })}
        </ol>
        <ScoringGuide />
      </section>
    );

  const active = run.deadline !== null;
  const index = run.answers.length - (active ? 0 : 1);
  const q = run.questions[index]!;
  const last = run.answers[index]!;
  const remaining = Math.min(
    limit,
    Math.max(0, active ? run.deadline! - now : limit - last.elapsed),
  );
  return (
    <section className="md-game">
      <div className="md-stats">
        <b>
          Round {index + 1} / {run.questions.length}
        </b>
        <b>{score} pts</b>
      </div>
      <div key={index} className={"md-clock" + (active && remaining <= 3000 ? " urgent" : "")}>
        <div>
          Decision time <b>{(Math.ceil(remaining / 100) / 10).toFixed(1)} s</b>
        </div>
        <progress value={remaining} max={limit} aria-label="Time remaining" />
      </div>
      <h2>{q.prompt}</h2>
      <div className="md-choices">
        {q.labels.map((label, i) => (
          <button
            key={i}
            disabled={!active}
            className={
              !active && i === winner(q) ? "correct" : !active && i === last.side ? "miss" : ""
            }
            onClick={() => void move(i)}
          >
            <small aria-hidden>{i === 0 ? "←" : "→"}</small>
            <Formula text={label} />
          </button>
        ))}
      </div>
      {!active && (
        <div className="md-feedback" role="status">
          <b>
            {last.points
              ? "Correct · +" + last.points + " pts"
              : last.side === null
                ? "Time’s up · no points"
                : "Incorrect · no points"}
          </b>
          <p>{breakdown(last.points)}</p>
          <p>{q.solution}</p>
          <button className="md-action" onClick={continueAfterAnswer}>
            {done(run) ? "View results →" : "Next round →"}
          </button>
        </div>
      )}
      <ScoringGuide />
    </section>
  );
}
