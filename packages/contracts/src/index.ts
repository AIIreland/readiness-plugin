import { z } from 'zod';

export const RUBRIC_VERSION = '2026-10-v1';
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
// Free text is optional, bounded, and treated as untrusted data by every consumer.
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
// A small user-confirmed task context, never a transcript or memory export.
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
  rubricVersion: z.literal(RUBRIC_VERSION),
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
  options: z.array(z.strictObject({ value: choiceSchema, label: z.string() })),
});
export const questionnaireSchema = z.strictObject({
  track: trackSchema,
  rubricVersion: z.literal(RUBRIC_VERSION),
  questions: z.array(questionSchema),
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
  rubricVersion: z.literal(RUBRIC_VERSION),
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
export const viewSchema = z.strictObject({
  assessment: assessmentSchema,
  questionnaire: questionnaireSchema,
  result: resultSchema.nullable(),
});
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
export const accountDeletionSchema = z.strictObject({
  confirmation: z.literal('delete'),
});
export type Track = z.infer<typeof trackSchema>;
export type Dimension = z.infer<typeof dimensionSchema>;
export type Choice = z.infer<typeof choiceSchema>;
export type Assessment = z.infer<typeof assessmentSchema>;
export type Questionnaire = z.infer<typeof questionnaireSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Result = z.infer<typeof resultSchema>;
export type Action = z.infer<typeof actionSchema>;
export type View = z.infer<typeof viewSchema>;
export type SavedAssessment = z.infer<typeof savedSchema>;
export type AssessmentSummary = z.infer<typeof summarySchema>;
export type SaveInput = z.infer<typeof saveInputSchema>;
export const eventSchema = z.strictObject({
  event: z.enum(['started', 'answered', 'completed', 'usefulness', 'reassessed']),
  track: trackSchema,
  dimension: dimensionSchema.optional(),
  duration: z.enum(['under_2m', '2_to_5m', '5_to_10m', 'over_10m']).optional(),
  confidenceDelta: z.number().int().min(-4).max(4).optional(),
  useful: z.boolean().optional(),
});
export type MetricEvent = z.infer<typeof eventSchema>;

export const preferencesSchema = z.strictObject({
  preferredTrack: z.enum(['ask', 'personal', 'company']).meta({
    title: 'Preferred assessment',
    description: 'Highlight your preferred assessment. You can still choose either track.',
  }),
  includeConfidence: z.boolean().meta({
    title: 'Include confidence questions',
    description: 'Offer optional confidence questions before and after an assessment.',
  }),
});
export const preferencePatchSchema = preferencesSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, 'Choose at least one setting to update.');
export const DEFAULT_PREFERENCES = preferencesSchema.parse({
  preferredTrack: 'ask',
  includeConfidence: true,
});
export const PREFERENCES_META_KEY = 'ai-ireland/preferences';
export type Preferences = z.infer<typeof preferencesSchema>;
export type PreferencePatch = z.infer<typeof preferencePatchSchema>;
export const nativeResultSchema = z.strictObject({
  status: z.enum(['ready', 'completed', 'cancelled', 'unsupported']),
  message: z.string(),
  view: appViewSchema,
});
export {
  archiveEntrySchema,
  archiveQuerySchema,
  wordpressContentSchema,
  wordpressTermSchema,
} from './content';
export type { ArchiveEntry } from './content';

export {
  CLIENT_META_KEY,
  CLIENT_BUILD,
  clientEnvironmentSchema,
  clientPolicySchema,
  readClientEnvironment,
} from './client';
export type { ClientEnvironment, ClientPolicy, ClientReport } from './client';

export const identityProfileSchema = z.object({
  user_id: z.string(),
  name: z.string().optional(),
  nickname: z.string().optional(),
  username: z.string().optional(),
  multifactor: z.array(z.string()).optional(),
  multifactor_last_modified: z.string().optional(),
  last_password_reset: z.string().optional(),
  given_name: z.string().optional(),
  family_name: z.string().optional(),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
  phone_number: z.string().optional(),
  phone_verified: z.boolean().optional(),
  picture: z.string().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  last_login: z.string().optional(),
  last_ip: z.string().optional(),
  logins_count: z.number().optional(),
  blocked: z.boolean().optional(),
  identities: z
    .array(
      z.object({
        provider: z.string(),
        user_id: z.string(),
        connection: z.string().optional(),
        isSocial: z.boolean().optional(),
        profileData: z
          .object({
            email: z.string().optional(),
            email_verified: z.boolean().optional(),
            name: z.string().optional(),
            username: z.string().optional(),
            given_name: z.string().optional(),
            family_name: z.string().optional(),
            phone_number: z.string().optional(),
            phone_verified: z.boolean().optional(),
          })
          .optional(),
      }),
    )
    .optional(),
  user_metadata: z.record(z.string(), z.unknown()).optional(),
  app_metadata: z.record(z.string(), z.unknown()).optional(),
});
export type IdentityProfile = z.infer<typeof identityProfileSchema>;
export const connectionSchema = z.strictObject({
  id: z.string(),
  clientId: z.string(),
  scopes: z.array(z.string()),
  createdAt: z.number(),
  expiresAt: z.number().optional(),
});
export type AccountConnection = z.infer<typeof connectionSchema>;
export const accountExportSchema = z.strictObject({
  formatVersion: z.literal(1),
  exportedAt: z.iso.datetime(),
  accountId: z.string(),
  authorizationVersion: z.number().int().nonnegative(),
  identity: identityProfileSchema,
  preferences: preferencesSchema,
  assessments: z.array(savedSchema),
  connections: z.array(connectionSchema),
  retention: z.string(),
});
export type AccountExport = z.infer<typeof accountExportSchema>;
export const accountDeletionResultSchema = z.strictObject({
  status: z.enum(['complete', 'pending']),
});
export const privacyInformationSchema = z.strictObject({
  view: privacyViewSchema,
  answers: z.array(z.strictObject({ question: z.string(), answer: z.string() })),
  sources: z.array(z.strictObject({ title: z.string(), url: z.url() })),
});
export const PRIVACY_ANSWERS = [
  {
    question: 'What information does AI Ireland keep?',
    answer:
      'Guest assessments are transient in AI Ireland. Connecting an account alone does not save answers. Choosing Save stores your answers, optional task and confirmed professional context, confidence responses, results and action plan. Changed assessment preferences are stored separately. Auth0 holds your sign-in profile; Cloudflare holds connected access records. ChatGPT manages its own conversations and memories.',
  },
  {
    question: 'What rights do I have under GDPR?',
    answer:
      'GDPR provides rights to access your personal data, correct inaccurate data, request erasure, restrict processing and object in applicable circumstances. Data portability applies to certain data you provide where processing is automated and based on consent or a contract. These rights have conditions and exceptions. Use the download and deletion controls here or contact support for other rights requests. You can complain to the Irish Data Protection Commission or your relevant supervisory authority.',
  },
  {
    question: 'What is in my download?',
    answer:
      'A JSON file contains all assessments saved to your AI Ireland account, their full answers and plans, your stored preferences, sign-in profile and connection details. It excludes passwords, access tokens, other people’s data, and ChatGPT conversations or memories. Security and provider logs that are not available through the app can be requested through support. The file contains personal information: keep it somewhere safe.',
  },
  {
    question: 'What happens when I delete my account?',
    answer:
      'Type delete in the confirmation box. This permanently removes your live saved assessments and preferences, invalidates your existing AI Ireland sessions and connections, and deletes your AI Ireland Auth0 sign-in profile. Provider cleanup is retried if temporarily unavailable. A minimal account identifier, authorization version and cleanup status remain to reject deleted sessions and finish cleanup; they contain no answers. Cloudflare recovery history can retain deleted data for up to 30 days. Restores must reapply deletions before making data available. Provider security logs follow their own retention policies.',
  },
  {
    question: 'Does deletion remove my ChatGPT, Google or GitHub account?',
    answer:
      'No. It deletes your AI Ireland account and data. Your ChatGPT conversations, memories and host-managed widget state are controlled by your ChatGPT settings. Your Google or GitHub account remains with that provider. Clear those separately if you want them removed.',
  },
  {
    question: 'Can AI Ireland read my ChatGPT memories?',
    answer:
      'AI Ireland cannot read your memory store. ChatGPT may suggest a small professional summary from context available under your settings. We use it only after you confirm it. You can choose general questions instead. We do not ask for memory exports or unrelated personal details.',
  },
] satisfies { question: string; answer: string }[];
export const PRIVACY_SOURCES = [
  { title: 'EU GDPR: Articles 15–21', url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng' },
  {
    title: 'Irish Data Protection Commission: your rights',
    url: 'https://www.dataprotection.ie/en/individuals/rights-individuals-under-general-data-protection-regulation',
  },
] satisfies { title: string; url: string }[];
export const DATA_RETENTION =
  'Live assessments and preferences are erased on account deletion. A minimal authorization revocation marker remains; recovery history can retain deleted data for up to 30 days. Provider security logs have separate retention. Contact support for access requests beyond this download.';
