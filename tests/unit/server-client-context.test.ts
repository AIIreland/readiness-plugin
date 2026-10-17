import { describe, expect, it } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import type { ServerContext } from '@modelcontextprotocol/server';
import { clientReport } from '@ai-ireland/adapters';

describe('server client context', () => {
  it('keeps protocol identity separate from the rendered UI host and drops unknown fields', () => {
    const context: ServerContext = mockDeep<ServerContext>();
    context.mcpReq.envelope = {
      'io.modelcontextprotocol/protocolVersion': '2026-07-28',
      'io.modelcontextprotocol/clientInfo': { name: 'Codex', version: '2.1' },
    };
    context.mcpReq._meta = {
      'openai/locale': 'en-IE',
      'openai/userAgent': 'OpenAI Proxy',
      'ai-ireland/client': {
        hostName: 'ChatGPT',
        hostVersion: '1.0',
        userAgent: 'iPhone',
        mcpClientName: 'spoofed',
        location: 'private',
      },
    };
    const report = clientReport(context);
    expect(report.environment).toMatchObject({
      protocolVersion: '2026-07-28',
      hostName: 'ChatGPT',
      hostVersion: '1.0',
      mcpClientName: 'Codex',
      mcpClientVersion: '2.1',
      hostUserAgent: 'OpenAI Proxy',
      userAgent: 'iPhone',
      locale: 'en-IE',
    });
    expect(report.environment).not.toHaveProperty('location');
  });
  it('supports older locale metadata, a transport version and absent or malformed hints', () => {
    const context: ServerContext = mockDeep<ServerContext>();
    context.mcpReq._meta = { 'webplus/i18n': 'en-GB' };
    context.http = {
      req: new Request('https://example.com/mcp', {
        headers: { 'MCP-Protocol-Version': '2025-11-25' },
      }),
    };
    expect(clientReport(context).environment).toMatchObject({
      locale: 'en-GB',
      protocolVersion: '2025-11-25',
    });
    delete context.mcpReq._meta;
    delete context.http;
    delete context.mcpReq.envelope;
    expect(clientReport(context).environment).toEqual({});
  });
});
