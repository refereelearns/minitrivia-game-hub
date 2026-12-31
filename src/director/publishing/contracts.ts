import { z } from "zod";
import { contentDateSchema,contentGameIdSchema } from "@/lib/content-contract";
export const itemSchema=z.object({
 id:z.string().min(1).max(200),
 fingerprint:z.string().min(1).max(450),
 payload:z.record(z.string(),z.json()),
 metadata:z.record(z.string(),z.json())
}).strict();
export const snapshotSchema=z.object({
 schemaVersion:z.literal(1),gameId:contentGameIdSchema,week:contentDateSchema,
 ruleVersion:z.number().int().positive(),adapterVersion:z.string().min(1).max(100),
 days:z.array(z.object({day:contentDateSchema,items:z.array(itemSchema).min(1).max(100)}).strict()).length(7),
 reserves:z.array(itemSchema).max(100)
}).strict();
export type ContentSnapshot=z.infer<typeof snapshotSchema>;
export type ContentItem=z.infer<typeof itemSchema>;
export const qualityVersion="director-content-quality-v1";
export type QualityCheck={name:string;passed:boolean;detail:string};
export type QualityReport={version:string;passed:boolean;checks:QualityCheck[];issues:string[];warnings:string[]};
export function parseSnapshot(text:string):ContentSnapshot{
 if(new TextEncoder().encode(text).length>262144)throw new Error("Snapshot exceeds size limit");
 return snapshotSchema.parse(JSON.parse(text));
}
export async function digestSnapshot(text:string):Promise<string>{
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
export const draftStatusSchema=z.enum(["DRAFT","SCHEDULED"]);
