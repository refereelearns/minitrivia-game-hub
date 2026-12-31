import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,beforeEach,describe,it,expect,vi} from "vitest";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import {DirectorPublishing} from "@/components/director/DirectorPublishing";
import type {ContentSnapshot,QualityReport} from "@/director/publishing/contracts";
const api=vi.hoisted(()=>({listDirectorPublishing:vi.fn(),loadDirectorPublishingDraft:vi.fn(),generateDirectorPublishingDraft:vi.fn(),approveDirectorPublishingDraft:vi.fn()}));
vi.mock("@/lib/director.functions",()=>api);
vi.mock("@tanstack/react-start",()=>({useServerFn:(fn:unknown)=>fn}));
const quality:QualityReport={version:"director-content-quality-v1",passed:true,checks:[{name:"Independent check",passed:true,detail:"Passed"}],issues:[],warnings:["Review manually"]};
const item=(id:string)=>({id,fingerprint:id,payload:{prompt:"Question",labels:["1","2"],values:[1,2],solution:"2 is larger."},metadata:{family:"test",winner:1,difficulty:1}});
const snapshot:ContentSnapshot={schemaVersion:1,gameId:"math-decide",week:"2027-01-04",ruleVersion:4,adapterVersion:"math-decide-v1",days:Array.from({length:7},(_,i)=>({day:"2027-01-0"+(4+i),items:[item("q"+i)]})).map((d,i)=>({...d,day:i===6?"2027-01-10":d.day})),reserves:[item("reserve")]};
const draft={id:"00000000-0000-4000-8000-000000000001",digest:"a".repeat(64),status:"DRAFT",snapshotText:JSON.stringify(snapshot),approvedAt:null,quality};
beforeEach(()=>{
 Object.values(api).forEach(f=>f.mockReset());
 api.listDirectorPublishing.mockResolvedValue({games:[{id:"math-decide",name:"Math Decide",connected:true},{id:"synonyms",name:"Synonyms",connected:false}],plans:[],nextWeek:"2027-01-04"});
 api.generateDirectorPublishingDraft.mockResolvedValue({kind:"DRAFT",draft});
 api.approveDirectorPublishingDraft.mockResolvedValue({kind:"SCHEDULED",id:draft.id,week:snapshot.week,approvedAt:"2026-12-31T12:00Z"});
});
afterEach(cleanup);
function show(){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><DirectorPublishing/></QueryClientProvider>);}
describe("Human approval publishing screen",()=>{
 it("does not approve on generation and requires explicit confirmation of the exact digest",async()=>{
  show();const generate=await screen.findByRole("button",{name:"Generate Math Decide week"});
  await waitFor(()=>expect(generate).toBeEnabled());fireEvent.click(generate);
  const approve=await screen.findByRole("button",{name:"Approve & Schedule"});
  expect(approve).toBeDisabled();expect(api.approveDirectorPublishingDraft).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox"));expect(approve).toBeEnabled();
  fireEvent.click(approve);
  await screen.findByText("Approved & scheduled");
  expect(api.approveDirectorPublishingDraft).toHaveBeenCalledWith({data:{id:draft.id,digest:draft.digest,confirmed:true}});
 });
 it("shows failed quality and offers no approval when generation is blocked",async()=>{
  api.generateDirectorPublishingDraft.mockResolvedValueOnce({kind:"BLOCKED",quality:{...quality,passed:false,issues:["Invalid math"]}});
  show();const generate=await screen.findByRole("button",{name:"Generate Math Decide week"});await waitFor(()=>expect(generate).toBeEnabled());fireEvent.click(generate);
  expect(await screen.findByText("Invalid math")).toBeTruthy();
  expect(screen.queryByRole("button",{name:"Approve & Schedule"})).toBeNull();expect(api.approveDirectorPublishingDraft).not.toHaveBeenCalled();
 });
});
