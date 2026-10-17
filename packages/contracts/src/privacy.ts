import { z } from 'zod';
import { privacyViewSchema } from './views';
export const accountDeletionSchema = z.strictObject({
  confirmation: z.literal('delete'),
});
export const deletionJobSchema = z.strictObject({
  owner: z.string().min(1).max(1024),
  version: z.number().int().nonnegative(),
  identity: z.boolean(),
});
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
      'Completing the illustrated assessment automatically stores your answers, optional task and confirmed professional context, confidence responses, results and action plan. Guest results are stored without an account until you delete them, protected by a private recovery key. Keep that key to export or delete results across chats or devices; losing it prevents us from verifying ownership. Sign in and choose Save to link the current result to your account. Signing in alone does not save unfinished answers. Changed assessment preferences are stored separately. Auth0 holds your sign-in profile; Cloudflare holds connected access records. ChatGPT manages its own conversations and memories.',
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
