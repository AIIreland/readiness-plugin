import { z } from 'zod';
import {
  assessmentSchema,
  personalizationSchema,
  questionnaireSchema,
  resultSchema,
} from './assessment';
import { savedSchema, summarySchema } from './records';
export const viewSchema = z
  .strictObject({
    assessment: assessmentSchema,
    questionnaire: questionnaireSchema,
    result: resultSchema.nullable(),
  })
  .refine(
    (view) =>
      view.assessment.track === view.questionnaire.track &&
      view.assessment.rubricVersion === view.questionnaire.rubricVersion &&
      (view.result === null ||
        (view.result.track === view.assessment.track &&
          view.result.rubricVersion === view.assessment.rubricVersion)),
    'Assessment, questions and result must use the same track and rubric version.',
  );
export const accountViewSchema = z.discriminatedUnion('screen', [
  z.strictObject({ screen: z.literal('history'), assessments: z.array(summarySchema).max(100) }),
  z.strictObject({ screen: z.literal('saved'), record: savedSchema }),
  z.strictObject({
    screen: z.literal('receipt'),
    action: z.enum(['saved', 'assessment_deleted', 'account_deleted', 'account_deletion_pending']),
  }),
]);
export const welcomeViewSchema = z.strictObject({
  screen: z.literal('welcome'),
  context: personalizationSchema.optional(),
});
export const privacyViewSchema = z.strictObject({
  screen: z.literal('privacy'),
  accountUrl: z.url(),
  privacyUrl: z.url(),
  supportUrl: z.url(),
});
export type PrivacyView = z.infer<typeof privacyViewSchema>;
export const appViewSchema = z.union([
  viewSchema,
  accountViewSchema,
  welcomeViewSchema,
  privacyViewSchema,
]);
export const renderedViewSchema = z.strictObject({ view: appViewSchema });
export type AccountView = z.infer<typeof accountViewSchema>;
export type AppView = z.infer<typeof appViewSchema>;
export type View = z.infer<typeof viewSchema>;
