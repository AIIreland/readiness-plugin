import { z } from 'zod';
import {
  assessmentSchema,
  personalizationSchema,
  questionnaireSchema,
  resultSchema,
  rubricVersionSchema,
  trackSchema,
} from './assessment';
import { eventSchema } from './events';
import { nativeResultSchema } from './native';
import {
  accountDeletionResultSchema,
  accountDeletionSchema,
  privacyInformationSchema,
} from './privacy';
import {
  deletionSchema,
  listSchema,
  recordIdSchema,
  savedSchema,
  saveInputSchema,
} from './records';
import { renderedViewSchema } from './views';

const definitions = {
  assess_readiness: {
    input: z.strictObject({
      context: personalizationSchema.optional(),
      presentation: z.enum(['illustrated', 'native']).default('illustrated'),
    }),
    output: nativeResultSchema,
  },
  get_assessment: {
    input: z.strictObject({
      track: trackSchema,
      context: personalizationSchema.optional(),
      rubricVersion: rubricVersionSchema.optional(),
    }),
    output: questionnaireSchema,
  },
  evaluate_assessment: {
    input: z.strictObject({ assessment: assessmentSchema }),
    output: resultSchema,
  },
  render_assessment: { input: renderedViewSchema, output: renderedViewSchema },
  export_guest_assessments: {
    input: z.strictObject({}),
    output: z.strictObject({ filename: z.literal('ai-ireland-guest-data.json') }),
  },
  delete_guest_assessments: {
    input: z.strictObject({ confirmation: z.literal('delete') }),
    output: deletionSchema,
  },
  save_assessment: { input: saveInputSchema, output: savedSchema },
  list_assessments: { input: z.strictObject({}), output: listSchema },
  get_saved_assessment: { input: recordIdSchema, output: savedSchema },
  delete_assessment: { input: recordIdSchema, output: deletionSchema },
  delete_account: { input: accountDeletionSchema, output: accountDeletionResultSchema },
  get_privacy_information: { input: z.strictObject({}), output: privacyInformationSchema },
  record_event: { input: eventSchema, output: z.strictObject({ accepted: z.boolean() }) },
  export_account_data: {
    input: z.strictObject({}),
    output: z.strictObject({ filename: z.literal('ai-ireland-data.json') }),
  },
};
export type ToolName = keyof typeof definitions;
export type ToolInputs = { [K in ToolName]: z.input<(typeof definitions)[K]['input']> };
export type ToolOutputs = { [K in ToolName]: z.output<(typeof definitions)[K]['output']> };
export const toolContracts = definitions;
const outputSchemas: { [K in ToolName]: z.ZodType<ToolOutputs[K]> } = {
  assess_readiness: definitions.assess_readiness.output,
  get_assessment: definitions.get_assessment.output,
  evaluate_assessment: definitions.evaluate_assessment.output,
  render_assessment: definitions.render_assessment.output,
  save_assessment: definitions.save_assessment.output,
  export_guest_assessments: definitions.export_guest_assessments.output,
  delete_guest_assessments: definitions.delete_guest_assessments.output,
  list_assessments: definitions.list_assessments.output,
  get_saved_assessment: definitions.get_saved_assessment.output,
  delete_assessment: definitions.delete_assessment.output,
  delete_account: definitions.delete_account.output,
  get_privacy_information: definitions.get_privacy_information.output,
  record_event: definitions.record_event.output,
  export_account_data: definitions.export_account_data.output,
};
export function parseToolOutput<K extends ToolName>(name: K, value: unknown): ToolOutputs[K] {
  return outputSchemas[name].parse(value);
}
export type ToolCaller = <K extends ToolName>(
  name: K,
  input: ToolInputs[K],
) => Promise<ToolOutputs[K]>;
