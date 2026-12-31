import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,beforeEach,describe,it,expect,vi} from "vitest";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import {DirectorPublishing} from "@/components/director/DirectorPublishing";
import {synonymsPublishingAdapter} from "@/director/publishing/synonyms-adapter";
import {synonymsV2Rules} from "./fixtures/synonyms-v2-rules";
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

it("requires all 24 individual semantic review attestations before Synonyms approval",async()=>{
 const plan=synonymsPublishingAdapter.generate("2027-01-04",1,synonymsV2Rules,[],"test-ui");
 const lexicalDraft={...draft,snapshotText:JSON.stringify(plan)};
 api.listDirectorPublishing.mockResolvedValue({games:[{id:"math-decide",name:"Math Decide",connected:true},{id:"synonyms",name:"Synonyms",connected:true}],plans:[],nextWeek:"2027-01-04"});
 api.generateDirectorPublishingDraft.mockResolvedValueOnce({kind:"DRAFT",draft:lexicalDraft});
 show();await waitFor(()=>expect(screen.getByLabelText("Game")).toBeEnabled());
 fireEvent.change(screen.getByLabelText("Game"),{target:{value:"synonyms"}});
 const generate=await screen.findByRole("button",{name:"Generate Synonyms week"});await waitFor(()=>expect(generate).toBeEnabled());fireEvent.click(generate);
 const approve=await screen.findByRole("button",{name:"Approve & Schedule"});expect(approve).toBeDisabled();
 for(const details of document.querySelectorAll("details"))details.open=true;
 const reviews=screen.getAllByRole("checkbox",{name:/Reviewed .*: all answers/});expect(reviews).toHaveLength(24);
 const confirm=screen.getByRole("checkbox",{name:/I reviewed this exact draft/});expect(confirm).toBeDisabled();
 for(const review of reviews)fireEvent.click(review);
 expect(confirm).toBeEnabled();fireEvent.click(confirm);expect(approve).toBeEnabled();fireEvent.click(approve);
 await screen.findByText("Approved & scheduled");expect(api.approveDirectorPublishingDraft.mock.calls[0]?.[0].data.reviewedItemIds).toHaveLength(24);
});
