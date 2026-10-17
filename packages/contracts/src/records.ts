import { z } from 'zod';
import { assessmentSchema, resultSchema, trackSchema } from './assessment';
export const savedSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  assessment: assessmentSchema,
  result: resultSchema,
});
export const summarySchema = savedSchema.omit({ assessment: true, result: true }).extend({
  track: trackSchema,
  stage: resultSchema.shape.stage,
  rubricVersion: z.string(),
});
export const saveInputSchema = z.strictObject({
  assessment: assessmentSchema,
  idempotencyKey: z.uuid(),
  consent: z.literal(true),
});
export const recordIdSchema = z.strictObject({ id: z.uuid() });
export const deletionSchema = z.strictObject({ deleted: z.literal(true) });
export const listSchema = z.strictObject({ assessments: z.array(summarySchema) });
export type SavedAssessment = z.infer<typeof savedSchema>;
export type AssessmentSummary = z.infer<typeof summarySchema>;
export type SaveInput = z.infer<typeof saveInputSchema>;
