import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { mockDeep } from 'vitest-mock-extended';
import { createMcpServer } from '@ai-ireland/adapters';
import { AccessError } from '@ai-ireland/application';
import type { Assessments, GuestAssessments, Principal } from '@ai-ireland/application';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import { assessment, id, saved } from '../fixtures';

const fixtureUri = `ui://ai-ireland/assessment-${createHash('sha256').update('<main>Assessment</main>').digest('hex')}.html`;

export async function rpc(
  handler: ReturnType<typeof createMcpHandler>,
  method: string,
  params: Record<string, unknown> = {},
) {
  const response = await handler.fetch(
    new Request('https://ai.example.com/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
  );
  const text = await response.text();
  const json = text.startsWith('event:')
    ? (text
        .split('\n')
        .find((line) => line.startsWith('data: '))
        ?.slice(6) ?? '{}')
    : text;
  const parsed: unknown = JSON.parse(json);
  return z
    .object({ result: z.record(z.string(), z.unknown()).optional(), error: z.unknown().optional() })
    .parse(parsed);
}
function setup(principal: Principal | null = null) {
  const assessments = mockDeep<Assessments>();
  const handler = createMcpHandler(() =>
    createMcpServer({
      html: '<main>Assessment</main>',
      origin: 'https://ai.example.com',
      uiOrigin: 'https://widget.ai.example.com',
      principal,
      assessments,
    }),
  );
  const call = (name: string, args: Record<string, unknown> = {}) =>
    rpc(handler, 'tools/call', { name, arguments: args });
  return { handler, assessments, call };
}
describe('MCP public contract', () => {
  it('advertises schemas, annotations, scoped auth, and UI on the render tool only', async () => {
    const { handler } = setup();
    const result = await rpc(handler, 'tools/list');
    const tools = z
      .array(
        z.object({
          name: z.string(),
          securitySchemes: z.array(z.record(z.string(), z.unknown())),
          inputSchema: z.unknown(),
          outputSchema: z.unknown(),
          annotations: z.object({
            readOnlyHint: z.boolean(),
            destructiveHint: z.boolean(),
            openWorldHint: z.boolean(),
          }),
          _meta: z.record(z.string(), z.unknown()),
        }),
      )
      .parse(result.result?.tools);
    expect(tools).toHaveLength(16);
    expect(tools.find((tool) => tool.name === 'assess_readiness')?.securitySchemes).toEqual([
      { type: 'noauth' },
      { type: 'oauth2', scopes: ['assessments:read'] },
    ]);
    for (const tool of tools) expect(tool.securitySchemes).toEqual(tool._meta.securitySchemes);
    expect(
      tools.filter((tool) => tool._meta.ui && Object.hasOwn(tool._meta.ui, 'resourceUri')),
    ).toHaveLength(1);
    expect(tools.find((tool) => tool.name === 'render_assessment')?._meta.ui).toMatchObject({
      resourceUri: fixtureUri,
    });
    expect(tools.filter((tool) => tool._meta['openai/outputTemplate'])).toHaveLength(1);
    expect(tools.find((tool) => tool.name === 'render_assessment')?._meta).toMatchObject({
      'openai/outputTemplate': fixtureUri,
      'openai/toolInvocation/invoking': 'Preparing assessment',
      'openai/toolInvocation/invoked': 'Assessment prepared',
    });
    expect(tools.find((tool) => tool.name === 'delete_account')?.annotations.destructiveHint).toBe(
      true,
    );
  });
  it('serves a versioned MCP Apps resource with narrow CSP', async () => {
    const { handler } = setup();
    const resources = await rpc(handler, 'resources/list');
    expect(resources.result?.resources).toBeDefined();
    const result = await rpc(handler, 'resources/read', {
      uri: fixtureUri,
    });
    expect(result.result?.contents).toMatchObject([
      {
        mimeType: 'text/html;profile=mcp-app',
        _meta: {
          ui: {
            domain: 'https://widget.ai.example.com',
            csp: { connectDomains: [], resourceDomains: [] },
          },
          'openai/widgetDomain': 'https://widget.ai.example.com',
          'openai/ui': { availableDisplayModes: ['inline'] },
          'openai/widgetPrefersBorder': true,
          'openai/widgetCSP': { connect_domains: [], resource_domains: [] },
        },
      },
    ]);
    const contents = z
      .array(z.object({ _meta: z.object({ 'openai/widgetDescription': z.string() }) }))
      .parse(result.result?.contents);
    for (const content of contents)
      expect(content._meta['openai/widgetDescription']).toContain(
        'does not prove the component loaded',
      );
  });
  it('serves the current component at earlier resource addresses retained by existing clients', async () => {
    const { handler, assessments } = setup();
    const current = await rpc(handler, 'resources/read', {
      uri: fixtureUri,
    });
    const schema = z.array(
      z.object({ uri: z.string(), text: z.string(), mimeType: z.string(), _meta: z.unknown() }),
    );
    const expected = schema
      .parse(current.result?.contents)
      .map((content) => ({ ...content, uri: 'retained-address' }));
    const legacyUris = [
      'ui://ai-ireland/assessment.html',
      ...Array.from(
        { length: 8 },
        (_, index) => `ui://ai-ireland/assessment-v${String(index + 1)}.html`,
      ),
    ];
    for (const uri of legacyUris) {
      const response = await rpc(handler, 'resources/read', { uri });
      expect(response.error).toBeUndefined();
      const contents = schema.parse(response.result?.contents);
      expect(contents.map((content) => content.uri)).toEqual([uri]);
      expect(contents.map((content) => ({ ...content, uri: 'retained-address' }))).toEqual(
        expected,
      );
    }
    expect(assessments.save).not.toHaveBeenCalled();
  });
  it('evaluates and renders without saving, with equivalent text and structured results', async () => {
    const { call, assessments } = setup();
    expect((await call('get_assessment', { track: 'company' })).result?.structuredContent).toEqual(
      questionnaire('company'),
    );
    const result = await call('evaluate_assessment', { assessment: assessment() });
    expect(result.result?.structuredContent).toEqual(evaluate(assessment()));
    const view = {
      assessment: assessment(),
      questionnaire: questionnaire('personal'),
      result: evaluate(assessment()),
    };
    expect((await call('render_assessment', { view })).result?.structuredContent).toEqual({ view });
    expect(assessments.save).not.toHaveBeenCalled();
    expect(JSON.stringify(result.result?.content)).toContain('Building');
  });
  it('loads and renders historical questions with their original scoring version', async () => {
    const { call } = setup();
    const input = assessment({ rubricVersion: '2026-10-v1' });
    const questions = questionnaire('personal', undefined, input.rubricVersion);
    expect(
      (await call('get_assessment', { track: 'personal', rubricVersion: input.rubricVersion }))
        .result?.structuredContent,
    ).toEqual(questions);
    const view = { assessment: input, questionnaire: questions, result: evaluate(input) };
    expect((await call('render_assessment', { view })).result?.structuredContent).toEqual({ view });
  });
  it('advertises one direct entry point for “start the assessment”', async () => {
    const { handler, call, assessments } = setup();
    const discovery = await rpc(handler, 'tools/list');
    const tools = z
      .array(z.object({ name: z.string(), title: z.string().optional(), description: z.string() }))
      .parse(discovery.result?.tools);
    const starters = tools.filter((tool) => tool.title?.startsWith('Start '));
    expect(starters.map((tool) => tool.name)).toEqual(['render_assessment']);
    const [starter] = starters;
    expect(starter?.description).toContain('start the assessment');
    if (!starter) throw new Error('Missing assessment launcher');
    const view = { screen: 'welcome' };
    expect((await call(starter.name, { view })).result?.structuredContent).toEqual({ view });
    expect(assessments.save).not.toHaveBeenCalled();
  });
  it('gives text-only clients a browser fallback without claiming the component opened', async () => {
    const { handler, call, assessments } = setup();
    const discovery = await rpc(handler, 'tools/list');
    const tools = z
      .array(z.object({ name: z.string(), description: z.string() }))
      .parse(discovery.result?.tools);
    const description = tools.find((tool) => tool.name === 'render_assessment')?.description;
    expect(description).toContain('not confirmation that the component opened');
    expect(description).toContain('https://ai.example.com/preview');
    const view = { screen: 'welcome' };
    const response = await call('render_assessment', { view });
    expect(response.result?.structuredContent).toEqual({ view });
    const content = z
      .array(z.object({ type: z.literal('text'), text: z.string() }))
      .parse(response.result?.content);
    expect(JSON.parse(content[0]?.text ?? '{}')).toEqual({ view });
    expect(content[1]?.text).toContain("host's Retry once");
    expect(content[1]?.text).toContain(
      '[Open the assessment in your browser](https://ai.example.com/preview)',
    );
    expect(content[1]?.text).toContain('get_assessment');
    expect(assessments.save).not.toHaveBeenCalled();
  });
  it('renders history, saved records and receipts through the same resource without account side effects', async () => {
    const { call, assessments } = setup();
    for (const view of [
      { screen: 'history', assessments: [] },
      { screen: 'saved', record: saved() },
      { screen: 'receipt', action: 'saved' },
      { screen: 'receipt', action: 'assessment_deleted' },
      { screen: 'receipt', action: 'account_deleted' },
    ]) {
      const rendered = await call('render_assessment', { view });
      expect(rendered.result?.structuredContent).toEqual({ view });
      expect(JSON.stringify(rendered.result?.content)).toContain(view.screen);
    }
    expect(assessments.list).not.toHaveBeenCalled();
    expect(assessments.get).not.toHaveBeenCalled();
    expect(assessments.save).not.toHaveBeenCalled();
    expect(assessments.delete).not.toHaveBeenCalled();
    expect(assessments.deleteAccount).not.toHaveBeenCalled();
    for (const view of [
      { screen: 'saved', record: { id } },
      { screen: 'receipt', action: 'invented' },
      { screen: 'history', assessments: [], rawAnswers: 'private' },
    ]) {
      const invalid = await call('render_assessment', { view });
      expect(invalid.error ?? invalid.result?.isError).toBeTruthy();
    }
  });
  it('rejects invalid tool inputs before evaluation', async () => {
    const { call } = setup();
    const response = await call('evaluate_assessment', {
      assessment: { ...assessment(), painPoint: 'password: private' },
    });
    expect(response.error ?? response.result?.isError).toBeTruthy();
  });
  it('saves, lists, retrieves and deletes the signed-in user’s data', async () => {
    const { assessments, call } = setup({
      userId: 'owner',
      scopes: ['assessments:read', 'assessments:write', 'account:delete'],
    });
    assessments.complete.mockResolvedValue(saved());
    assessments.list.mockResolvedValue([]);
    assessments.get.mockResolvedValue(saved());
    expect(
      (
        await call('save_assessment', {
          assessment: assessment(),
          idempotencyKey: id,
          consent: true,
        })
      ).result?.structuredContent,
    ).toEqual(saved());
    expect((await call('list_assessments')).result?.structuredContent).toEqual({ assessments: [] });
    expect((await call('get_saved_assessment', { id })).result?.structuredContent).toEqual(saved());
    expect((await call('delete_assessment', { id })).result?.structuredContent).toEqual({
      deleted: true,
    });
    assessments.deleteAccount.mockResolvedValue({ status: 'complete' });
    expect(
      (await call('delete_account', { confirmation: 'delete' })).result?.structuredContent,
    ).toEqual({ status: 'complete' });
  });
  it.each(['unauthorized', 'forbidden', 'not_found', 'conflict'] as const)(
    'returns a safe %s error and auth challenge where needed',
    async (code) => {
      const { assessments, call } = setup();
      assessments.list.mockRejectedValue(new AccessError(code));
      const result = await call('list_assessments');
      expect(result.result?.isError).toBe(true);
      if (code === 'unauthorized' || code === 'forbidden')
        expect(JSON.stringify(result.result?._meta)).toContain('error_description=');
      else expect(result.result?._meta).not.toHaveProperty('mcp/www_authenticate');
    },
  );
  it('accepts only bounded anonymous metric categories', async () => {
    const { call } = setup();
    expect(
      (await call('record_event', { event: 'completed', track: 'personal', duration: '2_to_5m' }))
        .result?.structuredContent,
    ).toEqual({ accepted: true });
    const metrics: unknown[] = [];
    const handler = createMcpHandler(() =>
      createMcpServer({
        html: '',
        origin: 'https://ai.example.com',
        uiOrigin: 'https://widget.ai.example.com',
        principal: null,
        assessments: mockDeep<Assessments>(),
        recordEvent: (event) => {
          metrics.push(event);
        },
      }),
    );
    await rpc(handler, 'tools/call', {
      name: 'record_event',
      arguments: { event: 'started', track: 'company' },
    });
    expect(metrics).toEqual([{ event: 'started', track: 'company' }]);
  });
  it('surfaces infrastructure failures as tool errors', async () => {
    const { assessments, call } = setup();
    assessments.list.mockRejectedValue(new Error('offline'));
    const result = await call('list_assessments');
    expect(result.error ?? result.result?.isError).toBeTruthy();
  });
});

describe('client metadata side channel', () => {
  it('uses optional metadata on every tool without exposing diagnostics to the model or granting access', async () => {
    const reports: unknown[] = [];
    const assessments = mockDeep<Assessments>();
    assessments.list.mockRejectedValue(new AccessError('unauthorized'));
    const handler = createMcpHandler(() =>
      createMcpServer({
        html: '<main>Assessment</main>',
        origin: 'https://ai.example.com',
        uiOrigin: 'https://widget.ai.example.com',
        principal: null,
        assessments,
        recordClient: (report) => {
          reports.push(report);
        },
      }),
    );
    const meta = {
      'openai/locale': 'en-IE',
      'openai/userAgent': 'ChatGPT iOS',
      'openai/subject': 'must-not-retain',
      'openai/session': 'must-not-retain-session',
      'openai/userLocation': { city: 'Dublin' },
      'ai-ireland/client': {
        viewport: { width: 390, height: 844 },
        touch: true,
        reducedMotion: true,
        email: 'private@example.com',
        platform: 'invented',
      },
    };
    for (const [name, args] of [
      ['get_assessment', { track: 'personal' }],
      ['render_assessment', { view: { screen: 'welcome' } }],
      ['record_event', { event: 'started', track: 'personal' }],
      ['list_assessments', {}],
    ] as const) {
      const response = await rpc(handler, 'tools/call', { name, arguments: args, _meta: meta });
      expect(response.error).toBeUndefined();
      expect(response.result?._meta, name).toMatchObject({
        'ai-ireland/client': {
          layout: 'compact',
          platform: 'unknown',
          motion: 'reduced',
          input: 'touch',
          locale: 'en-IE',
        },
      });
      expect(JSON.stringify(response.result?.content)).not.toContain('client_context');
      expect(JSON.stringify(response.result?.structuredContent ?? {})).not.toContain(
        'ai-ireland/client',
      );
    }
    expect(reports).toHaveLength(4);
    expect(reports[0]).toMatchObject({
      environment: { locale: 'en-IE', userAgent: 'ChatGPT iOS' },
    });
    expect(JSON.stringify(reports)).not.toMatch(/private@example|must-not-retain|Dublin|invented/);
    expect(assessments.list).toHaveBeenCalledWith(null);
  });
  it('keeps tools usable when hints are absent and the optional metrics sink fails', async () => {
    const handler = createMcpHandler(() =>
      createMcpServer({
        html: '<main>Assessment</main>',
        origin: 'https://ai.example.com',
        uiOrigin: 'https://widget.ai.example.com',
        principal: null,
        assessments: mockDeep<Assessments>(),
        recordClient: () => {
          throw new Error('Metrics unavailable');
        },
      }),
    );
    const response = await rpc(handler, 'tools/call', {
      name: 'get_assessment',
      arguments: { track: 'personal' },
      _meta: { 'ai-ireland/client': 'invalid' },
    });
    expect(response.result?.isError).not.toBe(true);
    expect(response.result?._meta).toMatchObject({
      'ai-ireland/client': { platform: 'unknown', layout: 'regular' },
    });
  });
});

describe('component cache invalidation', () => {
  it('changes the resource key when component content changes and retains the previous version aliases', async () => {
    const make = (html: string) =>
      createMcpHandler(() =>
        createMcpServer({
          html,
          origin: 'https://ai.example.com',
          uiOrigin: 'https://widget.ai.example.com',
          principal: null,
          assessments: mockDeep<Assessments>(),
        }),
      );
    const first = make('<main>First</main>');
    const second = make('<main>Second</main>');
    const schema = z.object({
      tools: z.array(
        z.object({
          name: z.string(),
          _meta: z.object({ 'openai/outputTemplate': z.string().optional() }),
        }),
      ),
    });
    const getUri = async (handler: ReturnType<typeof createMcpHandler>) =>
      schema
        .parse((await rpc(handler, 'tools/list')).result)
        .tools.find((tool) => tool.name === 'render_assessment')?._meta['openai/outputTemplate'];
    const firstUri = await getUri(first);
    const secondUri = await getUri(second);
    expect(firstUri).toMatch(/^ui:\/\/ai-ireland\/assessment-[a-f0-9]{64}\.html$/);
    expect(firstUri).not.toBe(secondUri);
    expect(await getUri(make('<main>First</main>'))).toBe(firstUri);
    expect(
      (await rpc(second, 'resources/read', { uri: secondUri })).result?.contents,
    ).toMatchObject([{ text: '<main>Second</main>' }]);
    expect((await rpc(second, 'resources/read', { uri: firstUri })).result?.contents).toMatchObject(
      [{ uri: firstUri, text: '<main>Second</main>' }],
    );
    for (const uri of ['ui://ai-ireland/assessment-invalid.html', 'ui://other/assessment.html'])
      expect((await rpc(second, 'resources/read', { uri })).error).toBeDefined();
    expect(
      (await rpc(second, 'resources/read', { uri: 'ui://ai-ireland/assessment-v8.html' })).result
        ?.contents,
    ).toMatchObject([{ uri: 'ui://ai-ireland/assessment-v8.html', text: '<main>Second</main>' }]);
  });
});

it('rejects incomplete, reordered, duplicated or cross-track render data and uses canonical question wording', async () => {
  const { call } = setup();
  const questions = questionnaire('personal');
  const view = { assessment: assessment({ answers: {} }), questionnaire: questions, result: null };
  for (const candidate of [
    { ...questions, questions: questions.questions.slice(0, 1) },
    { ...questions, questions: [...questions.questions].reverse() },
    {
      ...questions,
      questions: questions.questions.map((question) => ({ ...question, id: 'use' })),
    },
    questionnaire('company'),
    {
      ...questions,
      questions: questions.questions.map((question) => ({ ...question, options: [] })),
    },
    {
      ...questions,
      questions: questions.questions.map((question) => ({
        ...question,
        options: question.options.map((option) => ({ ...option, value: '0' })),
      })),
    },
  ]) {
    const response = await call('render_assessment', {
      view: { ...view, questionnaire: candidate },
    });
    expect(response.error ?? response.result?.isError).toBeTruthy();
  }
  const mismatch = await call('render_assessment', {
    view: { ...view, result: evaluate(assessment({ track: 'company' })) },
  });
  expect(mismatch.error ?? mismatch.result?.isError).toBeTruthy();
  const changed = {
    ...questions,
    questions: questions.questions.map((question) => ({ ...question, title: 'Invented question' })),
  };
  const response = await call('render_assessment', { view: { ...view, questionnaire: changed } });
  expect(response.result?.structuredContent).toEqual({ view });
});
describe('GDPR MCP surfaces', () => {
  it('returns source-backed privacy answers and a renderable privacy screen', async () => {
    const { call } = setup();
    const { privacyInformationSchema } = await import('@ai-ireland/contracts');
    const information = privacyInformationSchema.parse(
      (await call('get_privacy_information')).result?.structuredContent,
    );
    expect(information.answers.some((item) => item.question.includes('GDPR'))).toBe(true);
    expect(
      (await call('render_assessment', { view: information.view })).result?.structuredContent,
    ).toEqual({ view: information.view });
    expect(
      (
        await call('render_assessment', {
          view: {
            ...information.view,
            accountUrl: 'https://malicious.example/phish',
            supportUrl: 'javascript:alert(1)',
          },
        })
      ).result?.structuredContent,
    ).toEqual({ view: information.view });
    expect(
      (await call('delete_account', { confirmation: 'DELETE MY ACCOUNT' })).result?.isError,
    ).toBe(true);
  });
  it('restricts exports and deletions to app controls, hides export content from the model and handles access failures', async () => {
    const { handler, call, assessments } = setup({
      userId: 'owner',
      scopes: ['account:export', 'account:delete'],
    });
    const { accountData } = await import('../fixtures');
    const tools = z
      .array(
        z.object({
          name: z.string(),
          _meta: z.object({ ui: z.object({ visibility: z.array(z.string()) }).optional() }),
        }),
      )
      .parse((await rpc(handler, 'tools/list')).result?.tools);
    for (const name of ['export_account_data', 'delete_account'])
      expect(tools.find((tool) => tool.name === name)?._meta.ui?.visibility).toEqual(['app']);
    assessments.exportAccount.mockResolvedValue(accountData());
    const response = (await call('export_account_data')).result;
    expect(response?.structuredContent).toEqual({ filename: 'ai-ireland-data.json' });
    expect(JSON.stringify(response?.content)).not.toContain('owner@example.com');
    expect(z.record(z.string(), z.unknown()).parse(response?._meta)['ai-ireland/export']).toEqual(
      accountData(),
    );
    assessments.exportAccount.mockRejectedValue(new AccessError('unauthorized'));
    expect((await call('export_account_data')).result?.isError).toBe(true);
  });
});

it('attaches scoped preferences privately to illustrated entry points without persisting answers', async () => {
  const settings = { preferredTrack: 'company' as const, includeConfidence: false };
  const { assessments, call } = setup({ userId: 'owner', scopes: ['assessments:read'] });
  assessments.preferences.mockResolvedValue(settings);
  for (const [name, args] of [
    ['render_assessment', { view: { screen: 'welcome' } }],
    ['get_assessment', { track: 'personal' }],
  ] as const) {
    const response = await call(name, args);
    expect(response.result?._meta).toMatchObject({ 'ai-ireland/preferences': settings });
    expect(JSON.stringify(response.result?.structuredContent)).not.toContain('includeConfidence');
    expect(JSON.stringify(response.result?.content)).not.toContain('preferredTrack');
  }
  expect(assessments.list).not.toHaveBeenCalled();
  expect(assessments.save).not.toHaveBeenCalled();
  assessments.preferences.mockRejectedValueOnce(new AccessError('unauthorized'));
  expect(
    (await call('render_assessment', { view: { screen: 'welcome' } })).result?._meta,
  ).toMatchObject({ 'ai-ireland/preferences': { preferredTrack: 'ask', includeConfidence: true } });
  const noScope = setup({ userId: 'owner', scopes: ['assessments:write'] });
  await noScope.call('get_assessment', { track: 'company' });
  expect(noScope.assessments.preferences).not.toHaveBeenCalled();
});

it('keeps guest exports private and requires a valid recovery key for guest deletion', async () => {
  const guests = mockDeep<GuestAssessments>();
  guests.read.mockResolvedValue([saved()]);
  guests.delete.mockResolvedValue(undefined);
  const handler = createMcpHandler(() =>
    createMcpServer({
      html: '<main/>',
      origin: 'https://ai.example.com',
      uiOrigin: 'https://widget.ai.example.com',
      principal: null,
      assessments: mockDeep<Assessments>(),
      guests,
    }),
  );
  const meta = { 'ai-ireland/guest-key': 'a'.repeat(64) };
  const exported = await rpc(handler, 'tools/call', {
    name: 'export_guest_assessments',
    arguments: {},
    _meta: meta,
  });
  expect(exported.result?.structuredContent).toEqual({ filename: 'ai-ireland-guest-data.json' });
  expect(exported.result?._meta).toMatchObject({
    'ai-ireland/guest-data': { assessments: [saved()] },
  });
  expect(JSON.stringify(exported.result?.content)).not.toContain('answers');
  await rpc(handler, 'tools/call', {
    name: 'delete_guest_assessments',
    arguments: { confirmation: 'delete' },
    _meta: meta,
  });
  expect(guests.delete).toHaveBeenCalledWith('a'.repeat(64));
  const invalid = await rpc(handler, 'tools/call', {
    name: 'delete_guest_assessments',
    arguments: { confirmation: 'delete' },
  });
  expect(invalid.result?.isError).toBe(true);
  const missing = setup();
  for (const name of ['export_guest_assessments', 'delete_guest_assessments']) {
    const result = await rpc(missing.handler, 'tools/call', {
      name,
      arguments: name.startsWith('delete') ? { confirmation: 'delete' } : {},
      _meta: meta,
    });
    expect(result.result?.isError).toBe(true);
  }
});
