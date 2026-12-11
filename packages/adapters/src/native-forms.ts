import { z } from 'zod';
import { OpenAIFormSchema, requestFormInput } from '@openai/mcp-extensions/server';
import type {
  CallToolResult,
  InputRequiredResult,
  RequestStateCodec,
  ServerContext,
} from '@modelcontextprotocol/server';
import {
  assessmentSchema,
  choiceSchema,
  confidenceSchema,
  DEFAULT_PREFERENCES,
  preferencesSchema,
  personalizationSchema,
  RUBRIC_VERSION,
  trackSchema,
} from '@ai-ireland/contracts';
import type { AppView, Preferences, Personalization } from '@ai-ireland/contracts';
import { contextSummary, evaluate, questionnaire } from '@ai-ireland/domain';

const envelopeSchema = z.object({
  'io.modelcontextprotocol/protocolVersion': z
    .string()
    .refine((version) => version >= '2026-07-28'),
  'io.modelcontextprotocol/clientCapabilities': z.object({
    elicitation: z.object({ form: z.object({}) }),
    extensions: z.object({ 'openai/elicitation': z.object({ form: z.object({}) }) }),
  }),
});
const stateSchema = z.strictObject({
  flow: z.literal('ai-ireland-native-v1'),
  step: z.number().int().min(0).max(8),
  preferences: preferencesSchema,
  assessment: assessmentSchema.optional(),
  context: personalizationSchema.optional(),
});
type State = z.infer<typeof stateSchema>;

function result(
  status: 'ready' | 'completed' | 'cancelled' | 'unsupported',
  view: AppView,
): CallToolResult {
  const messages = {
    ready:
      'The illustrated assessment is ready. Call render_assessment with this view to open its image choices, question illustrations and animations. Keep the assessment in that component. For an existing assessment, use get_assessment and render its questions with the explicit answers already collected and result null. Nothing has been saved. Text-only clients can use get_assessment.',
    completed:
      'Your complete readiness result and action plan are ready. Nothing has been saved. Call render_assessment with this view to show the plan. You can describe a specific task in the conversation for further help.',
    cancelled:
      'Assessment stopped. Nothing has been saved. You can resume using render_assessment with this view, or start again.',
    unsupported:
      'Native forms are unavailable in this host. Call render_assessment with this welcome view to use the illustrated assessment, or get_assessment to ask questions in text. Guests receive full results.',
  };
  const message = messages[status];
  const value = { status, message, view };
  return { content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value };
}
function view(state: State, complete: boolean): AppView {
  if (!state.assessment) return { screen: 'welcome' };
  return {
    assessment: state.assessment,
    questionnaire: questionnaire(
      state.assessment.track,
      state.assessment.context,
      state.assessment.rubricVersion,
    ),
    result: complete ? evaluate(state.assessment) : null,
  };
}
function form(state: State, origin: string) {
  if (state.step === 0)
    return {
      message:
        'Where would you like to start? Each assessment takes about five minutes. You can do both. No account is needed for full results.' +
        (state.context
          ? `\nProfessional context you confirmed: ${contextSummary(state.context)}. This is not used as readiness evidence. You can keep the questions general below.`
          : ''),
      requestedSchema: {
        type: 'object',
        required: state.context ? ['choice', 'useContext'] : ['choice'],
        properties: {
          ...(state.context
            ? {
                useContext: {
                  type: 'boolean',
                  title: 'Use these personalised examples',
                  description:
                    'Turn off to use general questions. Context is saved only if you explicitly save the assessment.',
                  default: true,
                },
              }
            : {}),
          choice: {
            type: 'string',
            title: 'Choose an assessment',
            ...(state.preferences.preferredTrack === 'ask'
              ? {}
              : { default: state.preferences.preferredTrack }),
            oneOf: [
              {
                const: 'personal',
                title: 'Assess myself',
                description: 'Build confidence with everyday AI.',
                'x-openai-thumbnail': {
                  src: `${origin}/artwork/personal-readiness.webp`,
                  mimeType: 'image/webp',
                },
              },
              {
                const: 'company',
                title: 'Assess my company',
                description: 'Find a practical path for your team. Results reflect one respondent.',
                'x-openai-thumbnail': {
                  src: `${origin}/artwork/company-readiness.webp`,
                  mimeType: 'image/webp',
                },
              },
            ],
          },
        },
      },
    };
  if (state.step === 1 || state.step === 8)
    return {
      message:
        state.step === 1
          ? 'How confident do you feel using generative AI today?'
          : 'How confident do you feel about your next step now?',
      requestedSchema: {
        type: 'object',
        required: ['choice'],
        properties: {
          choice: {
            type: 'string',
            title: 'Optional confidence check',
            oneOf: [
              { const: '1', title: '1 — Not confident yet' },
              { const: '2', title: '2 — A little confident' },
              { const: '3', title: '3 — Somewhat confident' },
              { const: '4', title: '4 — Confident' },
              { const: '5', title: '5 — Very confident' },
              { const: 'skip', title: 'Skip this question' },
            ],
          },
        },
      },
    };
  const question =
    state.assessment &&
    questionnaire(state.assessment.track, state.assessment.context, state.assessment.rubricVersion)
      .questions[state.step - 2];
  if (!question) throw new Error('Invalid assessment step');
  return {
    message: `${String(state.step - 1)} of 6 — ${question.title}\n${question.help}${typeof question.example === 'string' && question.example !== '' ? `\nExample: ${question.example}` : ''}`,
    requestedSchema: {
      type: 'object',
      required: ['choice'],
      properties: {
        choice: {
          type: 'string',
          title: question.title,
          oneOf: question.options.map((option) => ({ const: option.value, title: option.label })),
        },
      },
    },
  };
}
function advance(state: State, value: unknown, useContext: unknown): State {
  if (state.step === 0) {
    const assessment = assessmentSchema.parse({
      rubricVersion: RUBRIC_VERSION,
      track: trackSchema.parse(value),
      answers: {},
      ...(state.context && z.boolean().parse(useContext) ? { context: state.context } : {}),
    });
    const next = { ...state, assessment, step: state.preferences.includeConfidence ? 1 : 2 };
    if (!assessment.context) delete next.context;
    return next;
  }
  const assessment = assessmentSchema.parse(state.assessment);
  if (state.step === 1 || state.step === 8) {
    if (value !== 'skip') {
      const confidence = confidenceSchema.parse(Number(value));
      if (state.step === 1) assessment.confidenceBefore = confidence;
      else assessment.confidenceAfter = confidence;
    }
  } else {
    const question = questionnaire(assessment.track, assessment.context, assessment.rubricVersion)
      .questions[state.step - 2];
    if (!question) throw new Error('Invalid question');
    assessment.answers[question.id] = choiceSchema.parse(value);
  }
  return { ...state, assessment, step: state.step + 1 };
}
interface NativeOptions {
  presentation: 'illustrated' | 'native';
  context: ServerContext;
  codec: RequestStateCodec | undefined;
  origin: string;
  preferences: () => Promise<Preferences>;
  personalization: Personalization | undefined;
}
export async function nativeAssessment(
  options: NativeOptions,
): Promise<CallToolResult | InputRequiredResult> {
  const { context, codec, origin } = options;
  if (
    options.presentation === 'illustrated' &&
    context.mcpReq.requestState() === undefined &&
    context.mcpReq.inputResponses === undefined
  )
    return result('ready', {
      screen: 'welcome',
      ...(options.personalization ? { context: options.personalization } : {}),
    });
  if (!codec || !envelopeSchema.safeParse(context.mcpReq.envelope).success)
    return result('unsupported', {
      screen: 'welcome',
      ...(options.personalization ? { context: options.personalization } : {}),
    });
  let state = await initialFormState(options);
  const key = `readiness_${String(state.step)}`;
  const params = form(state, origin);
  const response = requestFormInput(context, {
    mode: 'form',
    ...params,
    requestedSchema: OpenAIFormSchema.parse(params.requestedSchema),
    key,
    requestState: await codec.mint(state, context),
  });
  if ('resultType' in response) return response;
  if (response.action !== 'accept') return result('cancelled', view(state, false));
  state = advance(state, response.content.choice, response.content.useContext);
  if (state.step === 9 || (state.step === 8 && !state.preferences.includeConfidence))
    return result('completed', view(state, true));
  const next = requestFormInput(context, {
    mode: 'form',
    ...form(state, origin),
    requestedSchema: OpenAIFormSchema.parse(form(state, origin).requestedSchema),
    key: `readiness_${String(state.step)}`,
    requestState: await codec.mint(state, context),
  });
  if (!('resultType' in next)) throw new Error('Unexpected next-question response');
  return next;
}

async function initialFormState(options: NativeOptions): Promise<State> {
  const { context } = options;
  const raw: unknown = context.mcpReq.requestState();
  const state: State =
    raw === undefined
      ? {
          flow: 'ai-ireland-native-v1',
          step: 0,
          ...(options.personalization ? { context: options.personalization } : {}),
          preferences: preferencesSchema.parse(
            await options.preferences().catch(() => DEFAULT_PREFERENCES),
          ),
        }
      : stateSchema.parse(raw);
  if (context.mcpReq.inputResponses !== undefined && raw === undefined)
    throw new Error('A verified form request is required');
  const key = `readiness_${String(state.step)}`;
  if (
    context.mcpReq.inputResponses !== undefined &&
    (Object.keys(context.mcpReq.inputResponses).length !== 1 ||
      !Object.hasOwn(context.mcpReq.inputResponses, key))
  )
    throw new Error('Form response does not match the current question');

  return state;
}
