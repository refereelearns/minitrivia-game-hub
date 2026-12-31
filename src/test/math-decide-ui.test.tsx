import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MathDecide } from "@/games/math-decide/MathDecide";
import { questionsFor, questionsPerRun, winner } from "@/games/math-decide/daily";
import { bank } from "@/games/math-decide/questions";

const content=vi.hoisted(()=>({loadMathDaily:vi.fn()}));
vi.mock("@/games/math-decide/content",()=>content);
beforeEach(()=>{content.loadMathDaily.mockReset();content.loadMathDaily.mockImplementation(async (day:string)=>questionsFor(day));});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("warns at three seconds, restores a timeout, and completes after every question", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00Z"));
  const first = render(<MathDecide />);
  await act(async()=>{fireEvent.click(screen.getByText(/Play today/));});
  act(() => {
    vi.advanceTimersByTime(7040);
  });
  expect(document.querySelector(".md-clock.urgent")).toBeTruthy();
  first.unmount();
  vi.setSystemTime(new Date("2026-11-27T12:01Z"));
  render(<MathDecide />);
  expect(screen.getByText(/Time’s up/)).toBeTruthy();
  for (let i = 1; i < questionsPerRun; i++) {
    fireEvent.click(screen.getByText(/Next round/));
    fireEvent.click(
      document.querySelectorAll(".md-choices button")[1 - winner(questionsFor("2026-11-27")[i]!)]!,
    );
  }
  expect(screen.getByText(questionsFor("2026-11-27").at(-1)!.solution)).toBeTruthy();
  fireEvent.click(screen.getByText("View results →"));
  expect(screen.getByText("Challenge complete")).toBeTruthy();
  expect(document.querySelectorAll(".md-review li")).toHaveLength(questionsPerRun);
  expect(document.querySelector(".md-hearts")).toBeNull();
  cleanup();
  render(<MathDecide />);
  fireEvent.click(screen.getByText("View results →"));
  expect(screen.getByText("Challenge complete")).toBeTruthy();
  act(() => {
    vi.setSystemTime(new Date("2026-11-27T23:00Z"));
    vi.advanceTimersByTime(1000);
  });
  expect(screen.getByText(/Play today/)).toBeTruthy();
});

it("awards 1000 points for a perfect 10-question run", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00Z"));
  render(<MathDecide />);
  await act(async()=>{fireEvent.click(screen.getByText(/Play today/));});
  const rounds = questionsFor("2026-11-27");
  rounds.forEach((q, i) => {
    if (i === 1) fireEvent.keyDown(screen.getByText("Next round →"), { key: "Enter" });
    else if (i > 1) fireEvent.click(screen.getByText(/Next round/));
    fireEvent.click(document.querySelectorAll(".md-choices button")[winner(q)]!);
  });
  fireEvent.keyDown(screen.getByText("View results →"), { key: "Enter" });
  expect(screen.getByText("Challenge complete")).toBeTruthy();
  expect(screen.getAllByText("75 for accuracy + 25 for speed = 100 pts")).toHaveLength(10);
  expect(screen.getByText("1000 pts")).toBeTruthy();
  expect(document.querySelectorAll(".md-review details")).toHaveLength(questionsPerRun);
});

it("trims a saved 15-question run and recalculates its score", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00Z"));
  const day = "2026-11-27";
  const questions = [...questionsFor(day), ...bank.slice(10).map((row) => row[0]!)];
  localStorage.setItem(
    "minitrivia:math-decide:v1:" + day,
    JSON.stringify({
      day,
      questions,
      answers: [{ side: winner(questions[0]!), elapsed: 0, points: 75 }],
      deadline: null,
      roundMs: 10000,
    }),
  );
  render(<MathDecide />);
  expect(screen.getByText("Round 1 / 10")).toBeTruthy();
  expect(screen.getByText("Correct · +100 pts")).toBeTruthy();
});

it("uses published tasks, starts the timer after loading and keeps the original saved run",async()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date("2027-01-04T12:00Z"));
 const day="2027-01-04",published=questionsFor(day).map((q,i)=>({...q,prompt:"Published question "+(i+1)}));
 let finish:(value:typeof published)=>void=()=>{};
 content.loadMathDaily.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 const first=render(<MathDecide/>);
 fireEvent.click(screen.getByText(/Play today/));
 expect(screen.getByText(/Loading today’s challenge/)).toBeTruthy();
 act(()=>{vi.advanceTimersByTime(6000);});
 expect(localStorage.getItem("minitrivia:math-decide:v1:"+day)).toBeNull();
 await act(async()=>{finish(published);});
 expect(screen.getByText("Published question 1")).toBeTruthy();
 expect(screen.getByText("10.0 s")).toBeTruthy();
 first.unmount();content.loadMathDaily.mockClear();
 render(<MathDecide/>);
 expect(screen.getByText("Published question 1")).toBeTruthy();
 expect(content.loadMathDaily).not.toHaveBeenCalled();
});
it("does not start or fall back on a delivery error",async()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date("2027-01-04T12:00Z"));
 content.loadMathDaily.mockRejectedValueOnce(new Error("network"));
 render(<MathDecide/>);
 await act(async()=>{fireEvent.click(screen.getByText(/Play today/));});
 expect(screen.getByRole("alert").textContent).toContain("temporarily unavailable");
 expect(localStorage.getItem("minitrivia:math-decide:v1:2027-01-04")).toBeNull();
 expect(screen.getByText(/Play today/)).toBeTruthy();
});
