import {describe,it,expect,vi} from "vitest";
vi.mock("@/lib/content.functions",()=>({getPublicDailyContent:vi.fn()}));
import {resolveMathDaily} from "@/games/math-decide/content";
import {questionsFor} from "@/games/math-decide/daily";
const day="2027-01-04";
describe("Current-day public content selection",()=>{
 it("uses the legacy generator only for a confirmed MISSING result",()=>{
  expect(resolveMathDaily(day,JSON.stringify({status:"MISSING",day}))).toEqual(questionsFor(day));
 });
 it("uses the approved payload unchanged, not a second shuffle",()=>{
  const items=questionsFor(day).map((q,i)=>({...q,prompt:"Approved "+i}));
  expect(resolveMathDaily(day,JSON.stringify({status:"AVAILABLE",day,adapterVersion:"math-decide-v1",items}))).toEqual(items);
 });
 it("fails closed for wrong date, wrong version, invalid payload or ties",()=>{
  expect(()=>resolveMathDaily(day,JSON.stringify({status:"MISSING",day:"2027-01-05"}))).toThrow();
  for(const [adapterVersion,items] of [["unknown",questionsFor(day)],["math-decide-v1",[]],["math-decide-v1",questionsFor(day).map(q=>({...q,values:[1,1]}))]]){
   expect(()=>resolveMathDaily(day,JSON.stringify({status:"AVAILABLE",day,adapterVersion,items}))).toThrow();
  }
 });
});
