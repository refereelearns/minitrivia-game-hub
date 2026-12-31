import type { Candidate } from "./types";
import { dayNumber } from "./calendar";
import type { Question } from "../../games/math-decide/questions";

export const mathFamilies = ["difference-squares", "fraction-complement", "percentage",
  "rectangle", "successive-discount", "arithmetic-series", "ratio", "powers"] as const;

export function makeMathCandidate(week: string, serial: number): Candidate {
  const weekIndex = dayNumber(week);
  if (!Number.isSafeInteger(serial) || serial < 0 || serial >= 320)
    throw new Error("Invalid candidate serial");
  const family = mathFamilies[serial % mathFamilies.length]!;
  // Bounded operands; week changes the values, serial changes variants.
  const n = 12 + ((weekIndex * 41 + Math.floor(serial / 8) * 13) % 211 + 211) % 211;
  const m = 2 + (n % 7);
  const k = 3 + (n % 11);
  let prompt: string, left: string, right: string, x: number, y: number, solution: string;
  let difficulty: number;
  switch (family) {
    case "difference-squares":
      prompt = "Which number is larger?"; left = n + "^2"; right = (n-m) + " × " + (n+m);
      x = n*n; y = (n-m)*(n+m); difficulty = 3;
      solution = "The square exceeds the product by " + m*m + ".";
      break;
    case "fraction-complement":
      prompt = "Which fraction is larger?"; left = (n-m) + "/" + n; right = (n+k-m) + "/" + (n+k);
      x = (n-m)/n; y = (n+k-m)/(n+k); difficulty = 2;
      solution = "Compare the missing fractions: " + m + "/" + (n+k) + " is smaller than " + m + "/" + n + ".";
      break;
    case "percentage":
      prompt = "Which amount is larger?"; left = m*5 + "% of " + n*10; right = (n*m/2 + 1).toString();
      x = n*m/2; y = x+1; difficulty = 2; solution = "The percentage equals " + x + "; the other amount is " + y + ".";
      break;
    case "rectangle":
      prompt = "Which rectangle has the larger area?"; left = n + " × " + (m+1); right = (n+1) + " × " + m;
      x=n*(m+1); y=(n+1)*m; difficulty=1; solution = "The areas are " + x + " and " + y + " square units respectively.";
      break;
    case "successive-discount": {
      const a = 5*m, b = 5*k;
      prompt = "Which discount saves more on the same item?";
      left = a + "% then " + b + "%"; x = a+b-a*b/100;
      y = Math.floor(x)+1; right = y + "%"; difficulty=4;
      solution = "Successive discounts save " + x.toFixed(2) + "%, below " + y + "%.";
      break;
    }
    case "arithmetic-series":
      prompt = "Which sum is larger?"; left = "1 + 2 + … + " + n; x = n*(n+1)/2;
      y=x+k; right=y.toString(); difficulty=4; solution = "The series is n(n+1)/2 = " + x + ", below " + y + ".";
      break;
    case "ratio":
      prompt="Which ratio is larger?"; left=n + ":" + m; right=(n+k) + ":" + (m+1);
      x=n/m; y=(n+k)/(m+1);
      if (x===y) { right=(n+k+1) + ":" + (m+1); y=(n+k+1)/(m+1); }
      difficulty=3; solution="Compare the cross products: " + n*(m+1) + " versus " + Math.round(y*(m+1))*m + ".";
      break;
    default:
      prompt="Which number is larger?"; left=(m+1) + "^3"; x=(m+1)**3; y=x+n; right=y.toString();
      difficulty=2; solution="The cube equals " + x + ", below " + y + ".";
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || x===y) throw new Error("Invalid generated comparison");
  // Explanations identify values or expressions and remain interpretable when sides swap.
  const swap = ((Math.imul(weekIndex + serial + 1, 0x45d9f3b) >>> 8) & 1) === 0;
  if (family === "rectangle") solution = left + " = " + x + "; " + right + " = " + y + " square units.";
  if (family === "ratio") solution = left + " = " + x.toFixed(5) + "; " + right + " = " + y.toFixed(5) + ".";
  const payload: Question = { prompt, labels: swap ? [right,left] : [left,right],
    values: swap ? [y,x] : [x,y], solution };
  return {gameId:"math-decide",id:"math:"+week+":"+serial,pattern:family,topic:family,
    fingerprint:mathFingerprint(payload),difficulty,evidence:"COMPUTED",source:"director/math-v1",payload,
    answerSide:payload.values[0]>payload.values[1]?0:1};
}
export function mathFingerprint(q: Question): string {
  return JSON.stringify([q.prompt.trim().toLowerCase(), [...q.labels].map((s) => s.normalize("NFKC").replace(/\s+/g,"").toLowerCase()).sort()]);
}
export function validateMath(candidate: Candidate): string[] {
  const match = /^math:(\d{4}-\d{2}-\d{2}):(\d+)$/.exec(candidate.id);
  if (!match) return ["Not a generated math candidate"];
  try {
    const expected = makeMathCandidate(match[1]!, Number(match[2]));
    return JSON.stringify(expected) === JSON.stringify(candidate) ? [] : ["Generated math candidate differs from canonical computation"];
  } catch { return ["Invalid generated math candidate"]; }
}
