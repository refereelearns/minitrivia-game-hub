import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  answer,
  done,
  isLeaderboardEntry,
  isPlayerProfile,
  isRun,
  next,
  pointsPerQuestion,
  questionsFor,
  questionsPerRun,
  today,
  totalScore,
  totalTime,
  type LeaderboardEntry,
  type PlayerProfile,
  type Run,
} from "./daily";
import "./game.css";

const runKey = (day: string) => `minitrivia:olympus-estimates:v2:${day}`;
const leaderboardKey = (day: string) => `minitrivia:olympus-estimates:leaderboard:v2:${day}`;
const profileKey = "minitrivia:olympus-estimates:player:v1";

function readRun(day: string): Run | null {
  const saved = localStorage.getItem(runKey(day));
  if (!saved) return null;
  const value: unknown = JSON.parse(saved);
  if (!isRun(value, day)) throw new Error("Saved Olympus Estimates challenge is invalid.");
  return value;
}

function readProfile(): PlayerProfile | null {
  const saved = localStorage.getItem(profileKey);
  if (!saved) return null;
  const value: unknown = JSON.parse(saved);
  if (!isPlayerProfile(value)) throw new Error("Saved player profile is invalid.");
  return value;
}

function readLeaderboard(day: string): LeaderboardEntry[] {
  const saved = localStorage.getItem(leaderboardKey(day));
  if (!saved) return [];
  const value: unknown = JSON.parse(saved);
  if (!Array.isArray(value) || !value.every((entry) => isLeaderboardEntry(entry, day))) {
    throw new Error("Saved Olympus Estimates leaderboard is invalid.");
  }
  return value;
}

function newPlayerId() {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function formatTime(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1)} s`;
}

function Leaderboards({ entries }: { entries: LeaderboardEntry[] }) {
  const byScore = [...entries].sort(
    (left, right) => right.score - left.score || left.elapsedMs - right.elapsedMs,
  );
  const byTime = [...entries].sort(
    (left, right) => left.elapsedMs - right.elapsedMs || right.score - left.score,
  );

  return (
    <div className="ots-rankings">
      <p className="ots-local-note">
        Local preview: these rankings are saved only in this browser and are not shared with other
        players yet.
      </p>
      <div className="ots-ranking-grid">
        <section>
          <h3>Accuracy ranking</h3>
          {byScore.length ? (
            <ol>
              {byScore.map((entry) => (
                <li key={entry.playerId}>
                  <span>{entry.nickname}</span>
                  <strong>{entry.score} pts</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p>Complete today’s seven estimates to appear here.</p>
          )}
        </section>
        <section>
          <h3>Speed ranking</h3>
          {byTime.length ? (
            <ol>
              {byTime.map((entry) => (
                <li key={entry.playerId}>
                  <span>{entry.nickname}</span>
                  <strong>{formatTime(entry.elapsedMs)}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p>Complete today’s seven estimates to appear here.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export function EstimateTheSummit() {
  const [day, setDay] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [nickname, setNickname] = useState("");
  const [nicknameError, setNicknameError] = useState("");
  const [guess, setGuess] = useState("");
  const [guessError, setGuessError] = useState("");
  const [error, setError] = useState(false);
  const pending = useRef(false);

  const sync = useCallback(() => {
    try {
      const currentDay = today();
      const savedProfile = readProfile();
      setRun(readRun(currentDay));
      setProfile(savedProfile);
      setNickname(savedProfile?.nickname ?? "");
      setEntries(readLeaderboard(currentDay));
      setDay(currentDay);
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

  const update = useCallback(
    async (action: "start" | "next" | number) => {
      if (pending.current || !day) return;
      pending.current = true;
      const now = Date.now();
      const write = () => {
        if (today() !== day) return sync();

        const saved = readRun(day);
        if (action === "start") {
          if (saved) return sync();
          const trimmedNickname = nickname.trim();
          if (!trimmedNickname) {
            setNicknameError("Enter a nickname before starting.");
            return;
          }
          const savedProfile = readProfile();
          const nextProfile: PlayerProfile = {
            id: savedProfile?.id ?? newPlayerId(),
            nickname: trimmedNickname,
          };
          const newRun: Run = {
            day,
            answers: [],
            questionStartedAt: now,
            awaitingNext: false,
          };
          localStorage.setItem(profileKey, JSON.stringify(nextProfile));
          localStorage.setItem(runKey(day), JSON.stringify(newRun));
          setProfile(nextProfile);
          setRun(newRun);
          return;
        }

        if (
          !saved ||
          saved.answers.length !== run?.answers.length ||
          saved.awaitingNext !== run.awaitingNext
        )
          return sync();

        const nextRun = action === "next" ? next(saved, now) : answer(saved, action, now);
        if (nextRun === saved) return;
        localStorage.setItem(runKey(day), JSON.stringify(nextRun));
        setRun(nextRun);

        if (done(nextRun)) {
          const currentProfile = readProfile();
          if (!currentProfile) throw new Error("Player profile is missing.");
          const leaderboard = readLeaderboard(day);
          const entry: LeaderboardEntry = {
            playerId: currentProfile.id,
            nickname: currentProfile.nickname,
            day,
            score: totalScore(nextRun),
            elapsedMs: totalTime(nextRun),
          };
          const updated = [
            ...leaderboard.filter((item) => item.playerId !== currentProfile.id),
            entry,
          ];
          localStorage.setItem(leaderboardKey(day), JSON.stringify(updated));
          setEntries(updated);
        }
        setGuess("");
        setGuessError("");
      };

      try {
        if (navigator.locks) await navigator.locks.request(runKey(day), write);
        else write();
      } catch {
        setError(true);
      } finally {
        pending.current = false;
      }
    },
    [day, nickname, run, sync],
  );

  useEffect(() => {
    if (!run?.awaitingNext) return;
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || event.altKey || event.metaKey || event.ctrlKey)
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("a, input, textarea, select, summary")
      )
        return;
      event.preventDefault();
      void update("next");
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [run?.awaitingNext, update]);

  function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(guess);
    if (!guess.trim() || !Number.isFinite(value) || value < 0) {
      setGuessError("Enter a non-negative number.");
      return;
    }
    void update(value);
  }

  if (error) {
    return (
      <p>
        Today’s challenge or local rankings could not be read or saved. Check browser storage and{" "}
        <button onClick={sync}>retry</button>.
      </p>
    );
  }
  if (!day) return <p>Loading today’s challenge…</p>;

  const questions = questionsFor(day);
  if (!run) {
    return (
      <section className="ots-game">
        <p className="ots-date">Daily challenge · {day}</p>
        <p>
          Seven daily estimates across rotating topics like geography, history, money, sports, art,
          pop culture, and science. The closer you are, the more points you earn; every solution
          links to its source.
        </p>
        <p>
          A perfect estimate earns {pointsPerQuestion} points, for a daily maximum of{" "}
          {questionsPerRun * pointsPerQuestion}. Your local result appears in separate accuracy and
          speed rankings.
        </p>
        <form
          className="ots-entry"
          onSubmit={(event) => {
            event.preventDefault();
            void update("start");
          }}
        >
          <label htmlFor="ots-nickname">Your nickname</label>
          <div className="ots-entry-row">
            <input
              id="ots-nickname"
              maxLength={24}
              required
              aria-invalid={Boolean(nicknameError)}
              value={nickname}
              onChange={(event) => {
                setNickname(event.target.value);
                setNicknameError("");
              }}
            />
            <button className="ots-action" type="submit">
              Start today’s estimates →
            </button>
          </div>
          {nicknameError && <p role="alert">{nicknameError}</p>}
        </form>
        <small>Your nickname and results stay in this browser; no account is needed.</small>
        <details className="ots-scoring">
          <summary>How scoring works</summary>
          <p>
            Each answer starts at 100 points and loses points in proportion to its distance from the
            correct value. Estimates at least as far from zero as the answer earn 0.
          </p>
          <p>The speed ranking adds the time spent entering all seven answers; lower is faster.</p>
        </details>
        <Leaderboards entries={entries} />
      </section>
    );
  }

  if (done(run) && !run.awaitingNext) {
    const byScore = [...entries].sort(
      (left, right) => right.score - left.score || left.elapsedMs - right.elapsedMs,
    );
    const byTime = [...entries].sort(
      (left, right) => left.elapsedMs - right.elapsedMs || right.score - left.score,
    );
    const rank = (sorted: LeaderboardEntry[]) =>
      sorted.findIndex((entry) => entry.playerId === profile?.id) + 1;

    return (
      <section className="ots-game">
        <p className="ots-date">Challenge complete · {day}</p>
        <h2>
          {totalScore(run)} / {questionsPerRun * pointsPerQuestion} points
        </h2>
        <p>
          Accuracy rank: {rank(byScore)} · Speed rank: {rank(byTime)} · Total response time:{" "}
          {formatTime(totalTime(run))}
        </p>
        <ol className="ots-review">
          {questions.map((question, index) => {
            const result = run.answers[index]!;
            return (
              <li key={question.id}>
                <p className="ots-category">{question.category}</p>
                <h3>{question.prompt}</h3>
                <p>
                  Your estimate: {result.value} {question.unit} · Answer: {question.answer}{" "}
                  {question.unit}
                </p>
                <p>
                  +{result.points} / {pointsPerQuestion} pts · {question.explanation}
                </p>
                <p>
                  Source:{" "}
                  <a href={question.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {question.sourceName}
                  </a>
                </p>
              </li>
            );
          })}
        </ol>
        <Leaderboards entries={entries} />
      </section>
    );
  }

  const questionIndex = run.awaitingNext ? run.answers.length - 1 : run.answers.length;
  const question = questions[questionIndex]!;
  const answered = run.awaitingNext;
  const result = answered ? run.answers[questionIndex]! : null;

  return (
    <section className={answered ? "ots-game ots-answered" : "ots-game"}>
      <p className="ots-date">Daily challenge · {day}</p>
      <div className="ots-stats">
        <b>
          {question.category} · Estimate {questionIndex + 1} / {questionsPerRun}
        </b>
        <span>{totalScore(run)} pts</span>
      </div>
      <h2>{question.prompt}</h2>
      {!answered ? (
        <form className="ots-entry" onSubmit={submitGuess}>
          <label htmlFor="ots-guess">Your estimate in {question.unit}</label>
          <div className="ots-entry-row">
            <input
              id="ots-guess"
              type="number"
              min="0"
              step="any"
              required
              autoFocus
              aria-invalid={Boolean(guessError)}
              value={guess}
              onChange={(event) => {
                setGuess(event.target.value);
                setGuessError("");
              }}
            />
            <button className="ots-action" type="submit" disabled={!guess.trim()}>
              Lock in estimate
            </button>
          </div>
          {guessError && <p role="alert">{guessError}</p>}
        </form>
      ) : (
        <div className="ots-feedback" role="status">
          <p>
            Your estimate: {result?.value} {question.unit} · Answer: {question.answer}{" "}
            {question.unit}
          </p>
          <strong>
            +{result?.points} / {pointsPerQuestion} pts
          </strong>
          <p>{question.explanation}</p>
          <p>
            Source:{" "}
            <a href={question.sourceUrl} target="_blank" rel="noopener noreferrer">
              {question.sourceName}
            </a>
          </p>
          <button className="ots-action" onClick={() => void update("next")}>
            {done(run) ? "View results →" : "Next estimate →"}
          </button>
        </div>
      )}
      <details className="ots-scoring">
        <summary>How scoring works</summary>
        <p>
          Each answer starts at {pointsPerQuestion} points and loses points in proportion to its
          distance from the correct value. Estimates at least as far from zero as the answer earn 0.
        </p>
        <p>The speed ranking adds the time spent entering all seven answers; lower is faster.</p>
      </details>
    </section>
  );
}
