import { AccessError } from '@ai-ireland/application';
import type { CallToolResult } from '@modelcontextprotocol/server';
export const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
export const write = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
export const noauth = [{ type: 'noauth' }];
export const security = (scopes: string[]): { type: string; scopes: string[] }[] => [
  { type: 'oauth2', scopes },
];
export function reply(value: Record<string, unknown>): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value };
}
export async function protectedReply(
  action: () => Promise<Record<string, unknown>>,
  origin: string,
  scope: string,
): Promise<CallToolResult> {
  try {
    return reply(await action());
  } catch (error) {
    if (!(error instanceof AccessError))
      return {
        isError: true,
        content: [
          { type: 'text', text: 'This action is temporarily unavailable. Please try again.' },
        ],
      };
    return {
      isError: true,
      content: [{ type: 'text', text: error.code }],
      ...(error.code === 'unauthorized' || error.code === 'forbidden'
        ? {
            _meta: {
              'mcp/www_authenticate': [
                `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource", error="${error.code === 'unauthorized' ? 'invalid_token' : 'insufficient_scope'}", error_description="Connect your account with the required permission to continue.", scope="${scope}"`,
              ],
            },
          }
        : {}),
    };
  }
}
