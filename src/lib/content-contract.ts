import { z } from "zod";
export const contentGameIdSchema=z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/);
export const contentDateSchema=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const mathDeliveryVersion="math-decide-v1";
export const mathQuestionSchema=z.object({
  prompt:z.string().trim().min(1).max(160),
  labels:z.tuple([z.string().trim().min(1).max(100),z.string().trim().min(1).max(100)]),
  values:z.tuple([z.number().finite(),z.number().finite()]),
  solution:z.string().trim().min(1).max(1000)
}).strict().refine(q=>q.values[0]!==q.values[1]&&q.labels[0]!==q.labels[1],"Tied or identical comparison");
export const mathDaySchema=z.array(mathQuestionSchema).length(10);
export const publicContentSchema=z.discriminatedUnion("status",[
  z.object({status:z.literal("MISSING"),day:contentDateSchema}).strict(),
  z.object({status:z.literal("AVAILABLE"),day:contentDateSchema,adapterVersion:z.string().min(1).max(100),items:z.array(z.record(z.string(),z.json())).min(1).max(100)}).strict()
]);
