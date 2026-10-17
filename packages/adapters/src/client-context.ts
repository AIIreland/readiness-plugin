import type { RegisteredTool } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { CLIENT_META_KEY, readClientEnvironment } from '@ai-ireland/contracts';
import type { ClientReport } from '@ai-ireland/contracts';
import { registerAppTool } from '@modelcontextprotocol/ext-apps/server';
import type { McpUiAppToolConfig } from '@modelcontextprotocol/ext-apps/server';
import type {
  McpServer,
  StandardSchemaWithJSON,
  CallToolResult,
  InputRequiredResult,
  ServerContext,
} from '@modelcontextprotocol/server';

export function clientReport(context: ServerContext): ClientReport {
  const meta = context.mcpReq._meta;
  const envelope = z
    .object({
      'io.modelcontextprotocol/protocolVersion': z.unknown().optional(),
      'io.modelcontextprotocol/clientInfo': z.unknown().optional(),
    })
    .catch({})
    .parse(context.mcpReq.envelope);
  const info = z
    .object({ name: z.unknown().optional(), version: z.unknown().optional() })
    .catch({})
    .parse(envelope['io.modelcontextprotocol/clientInfo']);
  const provided = readClientEnvironment(meta?.[CLIENT_META_KEY]);
  const environment = readClientEnvironment({
    hostName: info.name,
    hostVersion: info.version,
    protocolVersion:
      envelope['io.modelcontextprotocol/protocolVersion'] ??
      context.http?.req?.headers.get('MCP-Protocol-Version'),
    locale: meta?.['openai/locale'] ?? meta?.['webplus/i18n'],
    userAgent: meta?.['openai/userAgent'],
    ...provided,
    mcpClientName: info.name,
    mcpClientVersion: info.version,
    hostUserAgent: meta?.['openai/userAgent'],
  });
  return describeClient(environment);
}

export function describeClient(value: unknown): ClientReport {
  const environment = readClientEnvironment(value);
  const width =
    environment.container?.width ?? environment.container?.maxWidth ?? environment.viewport?.width;
  return {
    environment,
    policy: {
      layout: width !== undefined && width <= 420 ? 'compact' : 'regular',
      platform: environment.platform ?? 'unknown',
      motion: motionPolicy(environment.reducedMotion),
      input: inputPolicy(environment.touch, environment.hover),
      ...(typeof environment.locale === 'string' && environment.locale !== ''
        ? { locale: environment.locale }
        : {}),
    },
  };
}

export function registerClientTool<Input, Output>(
  server: McpServer,
  observe: ((report: ClientReport) => void) | undefined,
  name: string,
  config: Omit<McpUiAppToolConfig, 'inputSchema' | 'outputSchema'> & {
    inputSchema: StandardSchemaWithJSON<unknown, Input>;
    outputSchema: StandardSchemaWithJSON<unknown, Output>;
  },
  handler: (
    args: Input,
    context: ServerContext,
  ) => CallToolResult | InputRequiredResult | Promise<CallToolResult | InputRequiredResult>,
): RegisteredTool {
  return registerAppTool<
    StandardSchemaWithJSON<unknown, Output>,
    StandardSchemaWithJSON<unknown, Input>
  >(server, name, config, async (args: Input, context: ServerContext) => {
    const report = clientReport(context);
    const result = await handler(args, context);
    try {
      observe?.(report);
    } catch {
      // Optional aggregate diagnostics must never block an assessment.
    }
    return { ...result, _meta: { ...result._meta, [CLIENT_META_KEY]: report.policy } };
  });
}

function motionPolicy(reduced: boolean | undefined): ClientReport['policy']['motion'] {
  if (reduced === undefined) return 'unknown';
  return reduced ? 'reduced' : 'standard';
}
function inputPolicy(
  touch: boolean | undefined,
  hover: boolean | undefined,
): ClientReport['policy']['input'] {
  if (touch === true && hover === true) return 'mixed';
  if (touch === true) return 'touch';
  return hover === true ? 'pointer' : 'unknown';
}
