import { preferencePatchSchema, preferencesSchema } from '@ai-ireland/contracts';
import {
  OpenAISettingsReadResultSchema,
  OpenAISettingsUpdateResultSchema,
} from '@openai/mcp-extensions/server';
import { z } from 'zod';
import { registerClientTool } from './client-context';
import { protectedReply, read, security, write } from './mcp-common';
import type { McpRegistration } from './mcp-context';
export function registerPreferences({
  options,
  server,
  registrations,
  principal,
  assessments,
  origin,
}: McpRegistration): void {
  registrations.set(
    'get_preferences',
    registerClientTool(
      server,
      options.recordClient,
      'get_preferences',
      {
        title: 'Read my AI Ireland settings',
        description:
          'Read the signed-in user’s assessment preferences and native settings form schema. Does not save answers or change settings. Requires assessments:read.',
        inputSchema: z.strictObject({}),
        outputSchema: OpenAISettingsReadResultSchema,
        annotations: read,
        _meta: { securitySchemes: security(['assessments:read']) },
      },
      () =>
        protectedReply(
          async () =>
            OpenAISettingsReadResultSchema.parse({
              schema: z.toJSONSchema(preferencesSchema),
              layout: [
                {
                  kind: 'group',
                  title: 'Assessment preferences',
                  items: [
                    { kind: 'property', property: 'preferredTrack' },
                    { kind: 'property', property: 'includeConfidence' },
                  ],
                },
              ],
              values: await assessments.preferences(principal),
            }),
          origin,
          'assessments:read',
        ),
    ),
  );
  registrations.set(
    'update_preferences',
    registerClientTool(
      server,
      options.recordClient,
      'update_preferences',
      {
        title: 'Update my AI Ireland settings',
        description:
          'Change only explicitly selected assessment preferences on the signed-in account. Omitted fields remain unchanged. Does not save assessment answers. Requires assessments:write.',
        inputSchema: z.strictObject({ set: preferencePatchSchema }),
        outputSchema: OpenAISettingsUpdateResultSchema,
        annotations: write,
        _meta: { securitySchemes: security(['assessments:write']) },
      },
      ({ set }) =>
        protectedReply(
          async () => ({ values: await assessments.updatePreferences(principal, set) }),
          origin,
          'assessments:write',
        ),
    ),
  );
}
