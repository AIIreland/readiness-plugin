import type { AppView } from '@ai-ireland/contracts';
import { DEFAULT_PREFERENCES, toolContracts } from '@ai-ireland/contracts';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import { registerClientTool } from './client-context';
import { noauth, read, reply, security, write } from './mcp-common';
import type { McpRegistration } from './mcp-context';
import { nativeAssessment } from './native-forms';
export function registerAssessment({
  options,
  server,
  registrations,
  principal,
  assessments,
  origin,
  uiUri,
  codec,
  withPreferences,
  renderGuidance,
}: McpRegistration): void {
  registrations.set(
    'assess_readiness',
    registerClientTool(
      server,
      options.recordClient,
      'assess_readiness',
      {
        title: 'Provide native forms or legacy welcome data',
        description:
          'Provide explicitly requested native forms or a legacy illustrated welcome payload. For a new illustrated assessment, call render_assessment directly with {view:{screen:"welcome"}} as the first and only tool in the turn; this tool is not a prerequisite. Set presentation to native only when the user explicitly requests ChatGPT-native forms; unsupported native hosts receive the illustrated welcome view. To resume existing answers, use get_assessment and render the prepared partial assessment. Guests receive complete results without saving. Use optional context only after the user confirms the minimal professional summary. Never export memories or infer scored answers. Never automatically save or change account settings.',
        inputSchema: toolContracts.assess_readiness.input,
        outputSchema: toolContracts.assess_readiness.output,
        annotations: read,
        _meta: { securitySchemes: [...noauth, ...security(['assessments:read'])] },
      },
      (input, context) =>
        nativeAssessment({
          presentation: input.presentation,
          context,
          personalization: input.context,
          codec,
          origin,
          preferences: () =>
            principal?.scopes.includes('assessments:read') === true
              ? assessments.preferences(principal)
              : Promise.resolve(DEFAULT_PREFERENCES),
        }),
    ),
  );
  registrations.set(
    'record_event',
    registerClientTool(
      server,
      options.recordClient,
      'record_event',
      {
        title: 'Record assessment usage',
        description:
          'Record anonymous assessment event categories only. No answers, free text, account IDs, or conversation content are accepted.',
        inputSchema: toolContracts.record_event.input,
        outputSchema: toolContracts.record_event.output,
        annotations: write,
        _meta: { securitySchemes: noauth, ui: { visibility: ['app'] } },
      },
      (event) => {
        options.recordEvent?.(event);
        return reply({ accepted: true });
      },
    ),
  );
  registrations.set(
    'get_assessment',
    registerClientTool(
      server,
      options.recordClient,
      'get_assessment',
      {
        title: 'Get readiness questions',
        description:
          'Get six readiness questions for a personal or company assessment. For interactive UI, pass these questions and the explicit answers collected so far to render_assessment. Text-only clients can ask one question at a time. Optional confirmed professional context customises question wording, examples and followUp prompts without changing answer anchors. Keep the same context in assessment.context when rendering/evaluating. Use followUp only when needed, never to fill answers yourself. Confidence (1–5) and pain point are optional.',
        inputSchema: toolContracts.get_assessment.input,
        outputSchema: toolContracts.get_assessment.output,
        annotations: read,
        _meta: { securitySchemes: [...noauth, ...security(['assessments:read'])] },
      },
      ({ track, context, rubricVersion }) =>
        withPreferences(reply(questionnaire(track, context, rubricVersion))),
    ),
  );
  registrations.set(
    'evaluate_assessment',
    registerClientTool(
      server,
      options.recordClient,
      'evaluate_assessment',
      {
        title: 'Evaluate readiness',
        description:
          'Calculate a directional readiness stage and three practical actions from explicit user answers. Unknown and skipped answers are missing evidence. Does not save answers. For a visual result, pass this result with its assessment and questionnaire to render_assessment.',
        inputSchema: toolContracts.evaluate_assessment.input,
        outputSchema: toolContracts.evaluate_assessment.output,
        annotations: read,
        _meta: { securitySchemes: noauth },
      },
      ({ assessment }) => reply(evaluate(assessment)),
    ),
  );
  registrations.set(
    'render_assessment',
    registerClientTool(
      server,
      options.recordClient,
      'render_assessment',
      {
        title: 'Start the AI Ireland assessment or show a prepared view',
        description:
          'For “start the assessment” in AI Ireland, start the six-question illustrated readiness assessment directly with {view:{screen:"welcome"}}, plus optional user-confirmed view.context, as the first and only tool in the turn. No preliminary data or settings call is needed for welcome. The mounted component fetches questions after the user chooses a track. Keep questions and results inside this component. Also render prepared assessment questions/results, history and receipts in the same style. For an existing assessment or result, supply its actual prepared data; never invent answers or results. For history, first call list_assessments; for a saved record, first call get_saved_assessment. Show a receipt only after the corresponding save_assessment, delete_assessment or delete_account succeeds. This tool renders supplied assessment data and may read the connected account’s assessment preferences. It never loads saved assessments or saves or deletes account data. ' +
          renderGuidance,
        inputSchema: toolContracts.render_assessment.input,
        outputSchema: toolContracts.render_assessment.output,
        annotations: read,
        _meta: {
          securitySchemes: [...noauth, ...security(['assessments:read'])],
          ui: { resourceUri: uiUri, visibility: ['model', 'app'] },
          'openai/outputTemplate': uiUri,
          'openai/toolInvocation/invoking': 'Preparing assessment',
          'openai/toolInvocation/invoked': 'Assessment prepared',
        },
      },
      ({ view }) => {
        const response = reply({
          view: canonicalView(view, origin),
        });
        return withPreferences({
          ...response,
          content: [...response.content, { type: 'text', text: renderGuidance }],
        });
      },
    ),
  );
}

function canonicalView(view: AppView, origin: string): AppView {
  if ('screen' in view) {
    if (view.screen === 'privacy')
      return {
        screen: 'privacy',
        accountUrl: `${origin}/account`,
        privacyUrl: `${origin}/privacy`,
        supportUrl: `${origin}/support`,
      };
    return view;
  }
  return {
    ...view,
    questionnaire: questionnaire(
      view.assessment.track,
      view.assessment.context,
      view.assessment.rubricVersion,
    ),
    result: view.result ? evaluate(view.assessment) : null,
  };
}
