import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createMcpHandler, createRequestStateCodec } from '@modelcontextprotocol/server';
import { mockDeep } from 'vitest-mock-extended';
import { createMcpServer } from '@ai-ireland/adapters';
import type { Assessments, Principal } from '@ai-ireland/application';
import { DEFAULT_PREFERENCES, nativeResultSchema } from '@ai-ireland/contracts';
import type { Personalization, Preferences } from '@ai-ireland/contracts';

const secret = 'native-test-secret-with-at-least-32-bytes';
const meta = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientCapabilities': {
    elicitation: { form: {} },
    extensions: { 'openai/elicitation': { form: {} } },
  },
};
const pendingSchema = z.object({
  inputRequests: z.record(
    z.string(),
    z.object({
      params: z.object({
        _meta: z.object({
          'openai/elicitation': z.object({
            requestedSchema: z.object({ properties: z.record(z.string(), z.unknown()) }),
          }),
        }),
      }),
    }),
  ),
  requestState: z.string(),
});
function setup(
  principal: Principal | null = null,
  preferences: Preferences = DEFAULT_PREFERENCES,
  key = secret,
) {
  const assessments = mockDeep<Assessments>();
  assessments.preferences.mockResolvedValue(preferences);
  const handler = createMcpHandler(() =>
    createMcpServer({
      html: '',
      origin: 'https://ai.example.com',
      uiOrigin: 'https://widget.ai.example.com',
      principal,
      assessments,
      nativeStateSecret: key,
    }),
  );
  async function request(params: Record<string, unknown>, method = 'tools/call') {
    const response = await handler.fetch(
      new Request('https://ai.example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
          ...(params._meta
            ? {}
            : {
                'MCP-Protocol-Version': '2026-07-28',
                'Mcp-Method': method,
                ...(typeof params.name === 'string' ? { 'Mcp-Name': params.name } : {}),
              }),
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { _meta: meta, ...params } }),
      }),
    );
    const body = await response.text();
    const data = body.startsWith('event:')
      ? (body
          .split('\n')
          .find((line) => line.startsWith('data: '))
          ?.slice(6) ?? '{}')
      : body;
    const parsed: unknown = JSON.parse(data);
    return z
      .object({
        result: z.record(z.string(), z.unknown()).optional(),
        error: z.unknown().optional(),
      })
      .parse(parsed);
  }
  const start = (context?: Personalization) =>
    request({
      name: 'assess_readiness',
      arguments: { presentation: 'native', ...(context ? { context } : {}) },
    });
  async function answer(
    previous: unknown,
    choice: unknown,
    action = 'accept',
    fields: Record<string, unknown> = {},
  ) {
    const pending = pendingSchema.parse(previous);
    const key = Object.keys(pending.inputRequests)[0];
    if (!key) throw new Error('No native question');
    return request({
      name: 'assess_readiness',
      arguments: {},
      requestState: pending.requestState,
      inputResponses: {
        [key]: action === 'accept' ? { action, content: { choice, ...fields } } : { action },
      },
    });
  }
  return { request, start, answer, assessments };
}
afterEach(() => {
  vi.useRealTimers();
});
describe('native image-choice assessment over stateless MRTR', () => {
  it('defaults to an illustrated welcome on capable and older hosts and reads only scoped preferences when rendering', async () => {
    const client = setup({ userId: 'owner', scopes: ['assessments:read'] });
    const context: Personalization = { confirmed: true, workflow: 'coding' };
    for (const capabilities of [undefined, {}]) {
      const response = await client.request({
        name: 'assess_readiness',
        arguments: { context },
        ...(capabilities ? { _meta: capabilities } : {}),
      });
      expect(response.error).toBeUndefined();
      expect(response.result?.inputRequests).toBeUndefined();
      expect(response.result?.requestState).toBeUndefined();
      const value = nativeResultSchema.parse(response.result?.structuredContent);
      expect(value).toMatchObject({ status: 'ready', view: { screen: 'welcome', context } });
      expect(value.message).toContain('Call render_assessment');
      const rendered = await client.request({
        name: 'render_assessment',
        arguments: { view: value.view },
      });
      expect(rendered.result?.structuredContent).toEqual({ view: value.view });
    }
    const guest = setup(null, DEFAULT_PREFERENCES, '');
    expect(
      (await guest.request({ name: 'assess_readiness', arguments: {} })).result?.structuredContent,
    ).toMatchObject({ status: 'ready', view: { screen: 'welcome' } });
    expect(
      (
        await client.request({
          name: 'assess_readiness',
          arguments: { presentation: 'illustrated' },
        })
      ).result?.structuredContent,
    ).toMatchObject({ status: 'ready', view: { screen: 'welcome' } });
    const invalid = await client.request({
      name: 'assess_readiness',
      arguments: { presentation: 'invented' },
    });
    expect(invalid.error ?? invalid.result?.isError).toBeTruthy();
    expect(client.assessments.preferences).toHaveBeenCalledTimes(2);
    expect(guest.assessments.preferences).not.toHaveBeenCalled();
    expect(client.assessments.list).not.toHaveBeenCalled();
    expect(client.assessments.save).not.toHaveBeenCalled();
    expect(client.assessments.updatePreferences).not.toHaveBeenCalled();
  });

  it('carries confirmed context across stateless questions, supports opt-out and preserves fallback context', async () => {
    const context: Personalization = {
      confirmed: true,
      role: 'Developer',
      tools: ['Copilot'],
      goal: 'Review fictional code',
      workflow: 'coding',
      explanationStyle: 'technical',
    };
    const client = setup();
    let response = await client.start(context);
    expect(JSON.stringify(response.result)).toContain('Professional context you confirmed');
    expect(JSON.stringify(response.result)).toContain('Developer');
    response = await client.answer(response.result, 'personal', 'accept', { useContext: true });
    response = await client.answer(response.result, 'skip');
    expect(JSON.stringify(response.result)).toContain('writing and reviewing code');
    expect(JSON.stringify(response.result)).toContain('Copilot');
    for (const choice of ['1', '2', '2', '2', '2', '2', 'skip'])
      response = await client.answer(response.result, choice);
    expect(response.result?.structuredContent).toMatchObject({
      status: 'completed',
      view: {
        assessment: { context },
        result: { stage: 'Building' },
      },
    });
    expect(JSON.stringify(response.result?.structuredContent)).toContain('Review fictional code');
    let general = await client.start(context);
    general = await client.answer(general.result, 'company', 'accept', { useContext: false });
    general = await client.answer(general.result, 'skip');
    expect(JSON.stringify(general.result)).not.toContain('Copilot');
    const cancelled = await client.answer(general.result, undefined, 'cancel');
    const value = nativeResultSchema.parse(cancelled.result?.structuredContent);
    expect('assessment' in value.view && value.view.assessment.context).toBeUndefined();
    const fallback = await client.request({
      name: 'assess_readiness',
      arguments: { context, presentation: 'native' },
      _meta: {},
    });
    expect(fallback.result?.structuredContent).toMatchObject({
      status: 'unsupported',
      view: { screen: 'welcome', context },
    });
    const invalid = await client.request({
      name: 'assess_readiness',
      arguments: { context: { ...context, confirmed: false } },
    });
    expect(invalid.error ?? invalid.result?.isError).toBeTruthy();
    expect(client.assessments.save).not.toHaveBeenCalled();
  });

  it('collects explicit choices across requests and returns a full transient result', async () => {
    const { start, answer, assessments } = setup();
    let response = await start();
    expect(response.error).toBeUndefined();
    const first = pendingSchema.parse(response.result);
    expect(JSON.stringify(first.inputRequests)).toContain('x-openai-thumbnail');
    expect(JSON.stringify(first.inputRequests)).toContain(
      'https://ai.example.com/artwork/personal-readiness.webp',
    );
    expect(JSON.stringify(first.inputRequests)).toContain('Assess my company');
    for (const choice of ['personal', '2', '3', '1', '2', '2', 'unknown', 'skip', '4']) {
      response = await answer(response.result, choice);
    }
    const result = nativeResultSchema.parse(response.result?.structuredContent);
    expect(result.status).toBe('completed');
    expect(result.view).toMatchObject({
      assessment: {
        track: 'personal',
        confidenceBefore: 2,
        confidenceAfter: 4,
        answers: {
          use: '3',
          prompting: '1',
          checking: '2',
          safety: '2',
          access: 'unknown',
          improvement: 'skip',
        },
      },
      result: { answered: 4, stage: 'Building' },
    });
    expect(assessments.save).not.toHaveBeenCalled();
    expect(assessments.preferences).not.toHaveBeenCalled();
    expect(assessments.updatePreferences).not.toHaveBeenCalled();
  });
  it('applies connected preferences without submitting preselected answers', async () => {
    const { start, answer, assessments } = setup(
      { userId: 'owner', scopes: ['assessments:read'] },
      { preferredTrack: 'company', includeConfidence: false },
    );
    let response = await start();
    expect(JSON.stringify(response.result)).toContain('"default":"company"');
    for (const choice of ['company', '0', '0', '0', '0', '0', '0'])
      response = await answer(response.result, choice);
    expect(nativeResultSchema.parse(response.result?.structuredContent).view).toMatchObject({
      assessment: { track: 'company' },
      result: { confidenceBefore: null, confidenceAfter: null, stage: 'Starting' },
    });
    expect(assessments.preferences).toHaveBeenCalledTimes(1);
    expect(assessments.save).not.toHaveBeenCalled();
  });
  it('allows skipped confidence, cancellation and decline without fabricating answers', async () => {
    const client = setup();
    let response = await client.start();
    response = await client.answer(response.result, 'company');
    response = await client.answer(response.result, 'skip');
    response = await client.answer(response.result, '2');
    const cancelled = await client.answer(response.result, undefined, 'cancel');
    expect(cancelled.result?.structuredContent).toMatchObject({
      status: 'cancelled',
      view: { assessment: { track: 'company', answers: { use: '2' } }, result: null },
    });
    expect(
      (await client.answer((await client.start()).result, undefined, 'decline')).result
        ?.structuredContent,
    ).toMatchObject({ status: 'cancelled', view: { screen: 'welcome' } });
    response = await client.start();
    for (const choice of [
      'personal',
      'skip',
      'skip',
      'skip',
      'skip',
      'skip',
      'skip',
      'skip',
      'skip',
    ])
      response = await client.answer(response.result, choice);
    expect(response.result?.structuredContent).toMatchObject({
      status: 'completed',
      view: { result: { stage: null, answered: 0 } },
    });
  });
  it('rejects tampered, expired, unbound and invalid form responses', async () => {
    const client = setup();
    const initial = pendingSchema.parse((await client.start()).result);
    expect(
      (
        await client.request({
          name: 'assess_readiness',
          arguments: {},
          requestState: initial.requestState + 'x',
        })
      ).error,
    ).toBeDefined();
    expect(
      (
        await setup({ userId: 'other', scopes: [] }).request({
          name: 'assess_readiness',
          arguments: {},
          requestState: initial.requestState,
        })
      ).error,
    ).toBeDefined();
    expect((await client.answer(initial, 'invented')).result?.isError).toBe(true);
    expect(
      (
        await client.request({
          name: 'assess_readiness',
          arguments: {},
          inputResponses: { readiness_0: { action: 'accept', content: { choice: 'personal' } } },
        })
      ).result?.isError,
    ).toBe(true);
    expect(
      (
        await client.request({
          name: 'assess_readiness',
          arguments: {},
          requestState: initial.requestState,
          inputResponses: { wrong: { action: 'cancel' } },
        })
      ).result?.isError,
    ).toBe(true);
    const codec = createRequestStateCodec({
      key: secret,
      bind: () => ['tools/call', 'native-assessment', 'guest', '0'].join('\0'),
    });
    const malformed = await codec.mint({ flow: 'invented' }, mockDeep());
    expect(
      (await client.request({ name: 'assess_readiness', arguments: {}, requestState: malformed }))
        .result?.isError,
    ).toBe(true);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 601_000);
    expect(
      (
        await client.request({
          name: 'assess_readiness',
          arguments: {},
          requestState: initial.requestState,
        })
      ).error,
    ).toBeDefined();
  });
  it('falls back for missing capabilities or server secret and tolerates unavailable preferences', async () => {
    const client = setup();
    expect(
      (
        await client.request({
          name: 'assess_readiness',
          arguments: { presentation: 'native' },
          _meta: {},
        })
      ).result?.structuredContent,
    ).toMatchObject({ status: 'unsupported', view: { screen: 'welcome' } });
    expect(
      (await setup(null, DEFAULT_PREFERENCES, '').start()).result?.structuredContent,
    ).toMatchObject({ status: 'unsupported' });
    const account = setup({ userId: 'owner', scopes: ['assessments:read'] });
    account.assessments.preferences.mockRejectedValue(new Error('Offline'));
    expect(pendingSchema.safeParse((await account.start()).result).success).toBe(true);
  });
});
