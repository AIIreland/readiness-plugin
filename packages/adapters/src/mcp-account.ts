import {
  GUEST_META_KEY,
  PRIVACY_ANSWERS,
  PRIVACY_SOURCES,
  toolContracts,
} from '@ai-ireland/contracts';
import { registerClientTool } from './client-context';
import { noauth, protectedReply, read, reply, security, write } from './mcp-common';
import type { McpRegistration } from './mcp-context';
export function registerAccount({
  options,
  server,
  registrations,
  principal,
  assessments,
  origin,
}: McpRegistration): void {
  registrations.set(
    'save_assessment',
    registerClientTool(
      server,
      options.recordClient,
      'save_assessment',
      {
        title: 'Save my assessment',
        description:
          'Save full answers, confirmed professional context and the recalculated result. The illustrated component calls this on completion after disclosing automatic saving. Conversation-only callers must obtain an explicit save request. Guests require the private component recovery key; OAuth links the current result to the account. Requires consent true. Reuse the same idempotencyKey when retrying. After success, render_assessment can show a saved receipt.',
        inputSchema: toolContracts.save_assessment.input,
        outputSchema: toolContracts.save_assessment.output,
        annotations: write,
        _meta: { securitySchemes: [...noauth, ...security(['assessments:write'])] },
      },
      async (input, context) => {
        const result = await protectedReply(
          async () => ({
            ...(await assessments.complete(
              principal,
              input,
              options.guests,
              context.mcpReq._meta?.[GUEST_META_KEY],
            )),
          }),
          origin,
          'assessments:write',
        );
        return {
          ...result,
          _meta: {
            ...result._meta,
            'ai-ireland/account-saved': principal !== null && result.isError !== true,
          },
        };
      },
    ),
  );
  registrations.set(
    'list_assessments',
    registerClientTool(
      server,
      options.recordClient,
      'list_assessments',
      {
        title: 'List my saved assessments',
        description:
          'List the signed-in user’s most recent 100 saved assessments, without full answers. For a visual history, pass this list to render_assessment with screen history.',
        inputSchema: toolContracts.list_assessments.input,
        outputSchema: toolContracts.list_assessments.output,
        annotations: read,
        _meta: { securitySchemes: security(['assessments:read']) },
      },
      () =>
        protectedReply(
          async () => ({ assessments: await assessments.list(principal) }),
          origin,
          'assessments:read',
        ),
    ),
  );
  registrations.set(
    'get_saved_assessment',
    registerClientTool(
      server,
      options.recordClient,
      'get_saved_assessment',
      {
        title: 'Open my saved assessment',
        description:
          'Retrieve one of the signed-in user’s assessments and its original versioned result. For a visual saved plan, pass this record to render_assessment with screen saved.',
        inputSchema: toolContracts.get_saved_assessment.input,
        outputSchema: toolContracts.get_saved_assessment.output,
        annotations: read,
        _meta: { securitySchemes: security(['assessments:read']) },
      },
      ({ id }) =>
        protectedReply(
          async () => ({ ...(await assessments.get(principal, id)) }),
          origin,
          'assessments:read',
        ),
    ),
  );
  registrations.set(
    'delete_assessment',
    registerClientTool(
      server,
      options.recordClient,
      'delete_assessment',
      {
        title: 'Delete my saved assessment',
        description:
          'Permanently delete a specified saved assessment after the user requests deletion. Safe to retry. After success, render_assessment can show an assessment_deleted receipt.',
        inputSchema: toolContracts.delete_assessment.input,
        outputSchema: toolContracts.delete_assessment.output,
        annotations: { ...write, destructiveHint: true },
        _meta: { securitySchemes: security(['assessments:write']) },
      },
      ({ id }) =>
        protectedReply(
          async () => {
            await assessments.delete(principal, id);
            return { deleted: true };
          },
          origin,
          'assessments:write',
        ),
    ),
  );
  registrations.set(
    'delete_account',
    registerClientTool(
      server,
      options.recordClient,
      'delete_account',
      {
        title: 'Delete my AI Ireland account data',
        description:
          'App-only account deletion after the user types delete in the confirmation box. Permanently removes saved assessments, preferences and the AI Ireland sign-in profile; invalidates sessions and revokes connections. Pending provider cleanup is retried. Minimal revocation markers and recovery history have separate retention. Never report pending as complete.',
        inputSchema: toolContracts.delete_account.input,
        outputSchema: toolContracts.delete_account.output,
        annotations: { ...write, destructiveHint: true },
        _meta: { securitySchemes: security(['account:delete']), ui: { visibility: ['app'] } },
      },
      () =>
        protectedReply(
          async () => {
            return await assessments.deleteAccount(principal);
          },
          origin,
          'account:delete',
        ),
    ),
  );
  registrations.set(
    'get_privacy_information',
    registerClientTool(
      server,
      options.recordClient,
      'get_privacy_information',
      {
        title: 'GDPR, privacy and my data',
        description:
          'Answer questions about GDPR rights, retained data, memory, downloading all stored AI Ireland data and permanent account deletion. Use these factual answers and sources. For interactive controls, render the returned view using render_assessment. Text-only clients can use the authenticated accountUrl to download data or type delete in the website confirmation box. Do not promise deletion of host conversations, external provider accounts, security markers or immediate backup erasure. Contact support for rights requests beyond the self-service data download.',
        inputSchema: toolContracts.get_privacy_information.input,
        outputSchema: toolContracts.get_privacy_information.output,
        annotations: read,
        _meta: { securitySchemes: noauth },
      },
      () =>
        reply({
          view: {
            screen: 'privacy',
            accountUrl: `${origin}/account`,
            privacyUrl: `${origin}/privacy`,
            supportUrl: `${origin}/support`,
          },
          answers: PRIVACY_ANSWERS,
          sources: PRIVACY_SOURCES,
        }),
    ),
  );
  registrations.set(
    'export_account_data',
    registerClientTool(
      server,
      options.recordClient,
      'export_account_data',
      {
        title: 'Download my AI Ireland data',
        description:
          'App-only complete account data export for the signed-in owner. Return the private payload only to the app for a user-requested JSON file download. No tokens or credentials. Do not send the export to model context.',
        inputSchema: toolContracts.export_account_data.input,
        outputSchema: toolContracts.export_account_data.output,
        annotations: read,
        _meta: { securitySchemes: security(['account:export']), ui: { visibility: ['app'] } },
      },
      async () => {
        let data: unknown;
        const response = await protectedReply(
          async () => {
            data = await assessments.exportAccount(principal);
            return { filename: 'ai-ireland-data.json' };
          },
          origin,
          'account:export',
        );
        return response.isError === true
          ? response
          : { ...response, _meta: { 'ai-ireland/export': data } };
      },
    ),
  );
}
