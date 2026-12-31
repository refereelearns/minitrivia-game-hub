import { useCallback, useEffect, useRef, useState } from "react";
import {
  challengeFor,
  isLegacyUnscoredRun,
  isRun,
  matchAnswer,
  normalizeAnswer,
  nextChallengeAt,
  today,
  type Run,
} from "./daily";
import "./game.css";

const key = (day: string) => "minitrivia:synonyms:v1:" + day;
const rarityClass = (rarity: string) => `syn-category-${rarity.toLowerCase()}`;

function read(day: string): Run | null {
  const saved = localStorage.getItem(key(day));
  if (!saved) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    localStorage.removeItem(key(day));
    return null;
  }
  if (isLegacyUnscoredRun(parsed, day)) {
    localStorage.removeItem(key(day));
    return null;
  }
  if (!isRun(parsed, day)) {
    localStorage.removeItem(key(day));
    return null;
  }
  return parsed;
}

export function SynonymsV1() {
  const [day, setDay] = useState("");
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [run, setRun] = useState<Run | null>(null);
  const [answer, setAnswer] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [correctionNotice, setCorrectionNotice] = useState("");
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [answerSearch, setAnswerSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [searchSequence, setSearchSequence] = useState(0);
  const [searchError, setSearchError] = useState("");
  const [answersExpanded, setAnswersExpanded] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(false);
  const answerListRef = useRef<HTMLDetailsElement>(null);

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
      const now = new Date();
      setCurrentTime(now);
      if (today(now) !== day) sync();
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

  useEffect(() => {
    if (!answersExpanded || !submittedSearch || searchError) return;
    const firstMatch = answerListRef.current?.querySelector<HTMLElement>(".syn-answer-highlight");
    firstMatch?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [answersExpanded, searchError, searchSequence, submittedSearch]);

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
          setCorrectionNotice("");
          return;
        }
        if (match.corrections > 0) {
          setAnswer(match.term);
          setAnswerError("");
          setCorrectionNotice(
            `We changed "${answerToSave}" to "${match.term}". Submit again to use it.`,
          );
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
        setCorrectionNotice("");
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
  const secondsUntilNextChallenge = Math.max(
    0,
    Math.floor((nextChallengeAt(currentTime).getTime() - currentTime.getTime()) / 1000),
  );
  const countdown = [
    Math.floor(secondsUntilNextChallenge / 3600),
    Math.floor((secondsUntilNextChallenge % 3600) / 60),
    secondsUntilNextChallenge % 60,
  ]
    .map((unit) => unit.toString().padStart(2, "0"))
    .join(":");
  const groupedScoringTiers = new Map<
    string,
    { points: number; rarity: string; terms: string[] }
  >();
  challenge.answers.forEach((tier) => {
    const key = `${tier.points}-${tier.rarity}`;
    const existing = groupedScoringTiers.get(key);
    if (existing) existing.terms.push(...tier.terms);
    else groupedScoringTiers.set(key, { ...tier, terms: [...tier.terms] });
  });
  const scoringTiers = [...groupedScoringTiers.values()].sort(
    (left, right) => right.points - left.points || left.rarity.localeCompare(right.rarity),
  );
  const normalizedSearch = normalizeAnswer(answerSearch);
  const highlightedTerms = new Set(
    normalizedSearch
      ? scoringTiers
          .flatMap((tier) => tier.terms)
          .filter((term) => normalizeAnswer(term).includes(normalizedSearch))
          .map(normalizeAnswer)
      : [],
  );
  const searchAnswers = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchSequence((sequence) => sequence + 1);
    if (!normalizedSearch) {
      setSubmittedSearch("");
      setSearchError("Enter a word or phrase to search.");
      return;
    }
    const hasMatches = scoringTiers.some((tier) =>
      tier.terms.some((term) => normalizeAnswer(term).includes(normalizedSearch)),
    );
    if (!hasMatches) {
      setSubmittedSearch("");
      setSearchError("No matching answers found in the list.");
      return;
    }
    setSubmittedSearch(normalizedSearch);
    setSearchError("");
    setAnswersExpanded(true);
  };
  return (
    <section className="syn-game">
      <p className="syn-date">Daily challenge · {day}</p>
      <h2>{challenge.word}</h2>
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
                setCorrectionNotice("");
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
          {correctionNotice && <p role="status">{correctionNotice}</p>}
          <small>
            Related ideas count too. Plausible typos are corrected before you lock in your answer.
          </small>
        </form>
      ) : (
        <div className="syn-result" role="status">
          <p className="syn-result-answer">
            Your answer:{" "}
            <strong
              className={run.rarity ? `syn-rarity-text ${rarityClass(run.rarity)}` : undefined}
            >
              {run.matchedAnswer ?? run.answer}
            </strong>
            {run.rarity && (
              <>
                {" "}
                - <span className={`syn-rarity-text ${rarityClass(run.rarity)}`}>{run.rarity}</span>
              </>
            )}
          </p>
          <strong className="syn-total">{run.points} pts</strong>
          <details
            className="syn-answer-list"
            open={answersExpanded}
            onToggle={(event) => setAnswersExpanded(event.currentTarget.open)}
            ref={answerListRef}
          >
            <summary>View all accepted answers and scores</summary>
            <form className="syn-answer-search" onSubmit={searchAnswers}>
              <label htmlFor="syn-answer-search">Search answer list</label>
              <div className="syn-search-entry">
                <input
                  id="syn-answer-search"
                  autoComplete="off"
                  value={answerSearch}
                  onChange={(event) => {
                    setAnswerSearch(event.target.value);
                    setSearchError("");
                  }}
                />
                <button type="submit">Search</button>
              </div>
              {searchError && <p role="alert">{searchError}</p>}
            </form>
            {scoringTiers.map((tier) => (
              <section className={rarityClass(tier.rarity)} key={`${tier.points}-${tier.rarity}`}>
                <h3>
                  <span className="syn-rarity-label">{tier.rarity}</span> · {tier.points} pts
                </h3>
                <ul>
                  {[...tier.terms]
                    .sort((left, right) => left.localeCompare(right))
                    .map((term) => (
                      <li
                        className={
                          highlightedTerms.has(normalizeAnswer(term))
                            ? "syn-answer-highlight"
                            : undefined
                        }
                        key={term}
                      >
                        {term}
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </details>
          <p className="syn-countdown">New challenge in {countdown}</p>
        </div>
      )}
      <details className="syn-scoring">
        <summary>How scoring works</summary>
        <p>
          Answers can be synonyms or closely related words. The rarer the accepted answer, the more
          it scores.
        </p>
        <ul>
          <li>
            <span className={`syn-rarity-label ${rarityClass("Common")}`}>Common</span>: 10 points
          </li>
          <li>
            <span className={`syn-rarity-label ${rarityClass("Related")}`}>Related</span>: 15 points
          </li>
          <li>
            <span className={`syn-rarity-label ${rarityClass("Familiar")}`}>Familiar</span>: 25
            points
          </li>
          <li>
            <span className={`syn-rarity-label ${rarityClass("Uncommon")}`}>Uncommon</span>: 50
            points
          </li>
          <li>
            <span className={`syn-rarity-label ${rarityClass("Rare")}`}>Rare</span>: 75 points
          </li>
          <li>
            <span className={`syn-rarity-label ${rarityClass("Exceptional")}`}>Exceptional</span>:
            100 points
          </li>
        </ul>
        <p>
          Scoring is curated for each word. Only plausible typos are corrected; unrelated guesses
          are rejected so you can try another word.
        </p>
      </details>
    </section>
  );
}
