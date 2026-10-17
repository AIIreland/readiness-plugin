import { z } from 'zod';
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
