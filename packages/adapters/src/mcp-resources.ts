import { registerAppResource, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { ResourceTemplate } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { McpRegistration } from './mcp-context';
export function registerResources({ server, uiOrigin, html, uiUri }: McpRegistration): void {
  const resourceUris = [
    uiUri,
    'ui://ai-ireland/assessment.html',
    ...Array.from(
      { length: 8 },
      (_, index) => `ui://ai-ireland/assessment-v${String(index + 1)}.html`,
    ),
  ];
  const readUi = (uri: string) => ({
    contents: [
      {
        uri,
        mimeType: RESOURCE_MIME_TYPE,
        text: html,
        _meta: {
          ui: {
            domain: uiOrigin,
            prefersBorder: true,
            csp: { connectDomains: [], resourceDomains: [] },
          },
          'openai/ui': { availableDisplayModes: ['inline'] },
          'openai/widgetDomain': uiOrigin,
          'openai/widgetPrefersBorder': true,
          'openai/widgetCSP': { connect_domains: [], resource_domains: [] },
          'openai/widgetDescription':
            'Interactive illustrated AI Ireland readiness assessment with image choices, question artwork and a complete action plan. Users answer and navigate inside this component. Keep accompanying narration brief; do not duplicate its questions as another form. A successful render tool call does not prove the component loaded. If the user reports a blank or failed component, acknowledge the loading problem and offer the public assessment preview as an alternative.',
        },
      },
    ],
  });
  for (const uri of resourceUris) registerAppResource(server, uri, uri, {}, () => readUi(uri));
  server.registerResource(
    'assessment-compatibility',
    new ResourceTemplate('ui://ai-ireland/assessment-{revision}.html', { list: undefined }),
    { mimeType: RESOURCE_MIME_TYPE },
    (uri, variables) => {
      if (
        !z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .safeParse(variables.revision).success
      )
        throw new Error('Unknown assessment resource');
      return readUi(uri.href);
    },
  );
}
