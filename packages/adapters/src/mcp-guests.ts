import { GUEST_META_KEY, guestKeySchema, toolContracts } from '@ai-ireland/contracts';
import { registerClientTool } from './client-context';
import { noauth, read, write, reply } from './mcp-common';
import type { McpRegistration } from './mcp-context';
export function registerGuests({ server, registrations, options }: McpRegistration): void {
  registrations.set(
    'export_guest_assessments',
    registerClientTool(
      server,
      options.recordClient,
      'export_guest_assessments',
      {
        title: 'Export guest results',
        description:
          'Export only results owned by the private guest recovery key. App-only; never ask the model to handle recovery keys.',
        inputSchema: toolContracts.export_guest_assessments.input,
        outputSchema: toolContracts.export_guest_assessments.output,
        annotations: read,
        _meta: { securitySchemes: noauth, ui: { visibility: ['app'] } },
      },
      async (_, context) => {
        const key = guestKeySchema.parse(context.mcpReq._meta?.[GUEST_META_KEY]);
        if (!options.guests) throw new Error('Guest storage unavailable');
        return {
          ...reply({ filename: 'ai-ireland-guest-data.json' }),
          _meta: { 'ai-ireland/guest-data': { assessments: await options.guests.read(key) } },
        };
      },
    ),
  );
  registrations.set(
    'delete_guest_assessments',
    registerClientTool(
      server,
      options.recordClient,
      'delete_guest_assessments',
      {
        title: 'Delete guest results',
        description:
          'Permanently delete results owned by the private guest recovery key, after typing delete in the component. Does not delete linked account records.',
        inputSchema: toolContracts.delete_guest_assessments.input,
        outputSchema: toolContracts.delete_guest_assessments.output,
        annotations: { ...write, destructiveHint: true },
        _meta: { securitySchemes: noauth, ui: { visibility: ['app'] } },
      },
      async (_, context) => {
        const key = guestKeySchema.parse(context.mcpReq._meta?.[GUEST_META_KEY]);
        if (!options.guests) throw new Error('Guest storage unavailable');
        await options.guests.delete(key);
        return reply({ deleted: true });
      },
    ),
  );
}
