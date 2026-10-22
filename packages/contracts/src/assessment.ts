import { z } from 'zod';
export const RUBRIC_VERSION = '2026-10-v2';
export const rubricVersionSchema = z.enum(['2026-10-v1', RUBRIC_VERSION]);
export type RubricVersion = z.infer<typeof rubricVersionSchema>;
export const trackSchema = z.enum(['personal', 'company']);
export const dimensionSchema = z.enum([
  'use',
  'prompting',
  'checking',
  'safety',
  'access',
  'improvement',
]);
export const choiceSchema = z.enum(['0', '1', '2', '3', 'unknown', 'skip']);
export const confidenceSchema = z.number().int().min(1).max(5);
export const answersSchema = z.strictObject({
  use: choiceSchema.optional(),
  prompting: choiceSchema.optional(),
  checking: choiceSchema.optional(),
  safety: choiceSchema.optional(),
  access: choiceSchema.optional(),
  improvement: choiceSchema.optional(),
});
export const safeTextSchema = z
  .string()
  .trim()
  .max(600)
  .refine(
    (value) =>
      !/(?:sk-[a-zA-Z0-9_-]{16,}|-----BEGIN [\w ]*PRIVATE KEY-----|(?:\d[ -]?){13,19}|\b(?:password|api[_ -]?key|passport|pps\s*number|diagnosed|patient\s*id)\s*[:=])/i.test(
        value,
      ),
    'Please remove credentials, financial identifiers, government identifiers, or personal medical details.',
  );
const contextTextSchema = safeTextSchema
  .min(1)
  .max(160)
  .refine(
    (value) =>
      !/(?:[^\s@]+@[^\s@]+\.[^\s@]+|(?:\d[ ()+.-]?){7,}|\b\d{4}-\d{2}-\d{2}\b)/.test(value),
    'Use professional context without contact details, dates of birth or identifiers.',
  );
export const workflowSchema = z.enum([
  'writing',
  'research',
  'analysis',
  'coding',
  'customer_support',
  'operations',
  'general',
]);
export const personalizationSchema = z
  .strictObject({
    confirmed: z.literal(true),
    role: contextTextSchema.optional(),
    industry: contextTextSchema.optional(),
    companySize: z.enum(['solo', '2–10', '11–50', '51–250', '251+', 'unknown']).optional(),
    tools: z.array(contextTextSchema.max(60)).min(1).max(5).optional(),
    goal: contextTextSchema.optional(),
    workflow: workflowSchema.optional(),
    explanationStyle: z.enum(['simple', 'practical', 'technical']).optional(),
  })
  .refine(
    (context) => Object.keys(context).length > 1,
    'Include at least one useful context field.',
  );
export type Personalization = z.infer<typeof personalizationSchema>;
export type Workflow = z.infer<typeof workflowSchema>;
export const assessmentSchema = z.strictObject({
  rubricVersion: rubricVersionSchema,
  track: trackSchema,
  answers: answersSchema,
  confidenceBefore: confidenceSchema.optional(),
  confidenceAfter: confidenceSchema.optional(),
  painPoint: safeTextSchema.optional(),
  context: personalizationSchema.optional(),
});
export const questionSchema = z.strictObject({
  id: dimensionSchema,
  title: z.string(),
  help: z.string(),
  example: z.string().optional(),
  followUp: z.string().optional(),
  options: z
    .array(z.strictObject({ value: choiceSchema, label: z.string() }))
    .length(6)
    .refine(
      (options) => new Set(options.map((option) => option.value)).size === 6,
      'Include each answer choice exactly once.',
    ),
});
export const questionnaireSchema = z.strictObject({
  track: trackSchema,
  rubricVersion: rubricVersionSchema,
  questions: z
    .array(questionSchema)
    .length(6)
    .refine(
      (questions) =>
        questions.every((question, index) => question.id === dimensionSchema.options[index]),
      'Include all six rubric dimensions in their canonical order.',
    ),
});
export const actionSchema = z.strictObject({
  dimension: dimensionSchema,
  title: z.string(),
  task: z.string(),
  example: z.string(),
  minutes: z.number().int().positive(),
  doneWhen: z.string(),
  week: z.number().int().min(1).max(4),
});
export const resultSchema = z.strictObject({
  rubricVersion: rubricVersionSchema,
  track: trackSchema,
  stage: z.enum(['Starting', 'Exploring', 'Building', 'Leading']).nullable(),
  provisional: z.boolean(),
  answered: z.number().int().min(0).max(6),
  explanation: z.string(),
  evidence: z.array(z.string()),
  strengths: z.array(z.string()),
  opportunities: z.array(z.string()),
  actions: z.array(actionSchema).length(3),
  exercise: z.string(),
  learningTopics: z.array(z.string()),
  trainingFormats: z.array(z.string()),
  respondentNote: z.string().nullable(),
  confidenceBefore: confidenceSchema.nullable(),
  confidenceAfter: confidenceSchema.nullable(),
});
export type Track = z.infer<typeof trackSchema>;
export type Dimension = z.infer<typeof dimensionSchema>;
export type Choice = z.infer<typeof choiceSchema>;
export type Assessment = z.infer<typeof assessmentSchema>;
export type Questionnaire = z.infer<typeof questionnaireSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Result = z.infer<typeof resultSchema>;
export type Action = z.infer<typeof actionSchema>;
