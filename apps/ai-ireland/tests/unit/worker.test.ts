import type {
  ExecutionContext,
  D1PreparedStatement,
  D1Meta,
  AnalyticsEngineDataset,
} from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import worker, {
  boundedRequest,
  recordMetric,
  recordClientMetric,
  mcp,
  provider,
  protectedHandler,
  publicHandler,
  revokeAccount,
  services,
} from '../../apps/worker/src/index';
import { validateTokenExchange } from '../../apps/worker/src/oauth-provider';
import type { TokenExchangeCallbackOptions } from '@cloudflare/workers-oauth-provider';
import type { Env } from '../../apps/worker/src/environment';
import type { GrantSummary } from '@cloudflare/workers-oauth-provider';
import { describeClient } from '@ai-ireland/adapters';
import { environment, id, saved } from '../fixtures';
import { marketingArtwork } from '../../apps/worker/src/ui.generated';
const request = (path: string, init?: RequestInit) =>
  new Request(`https://ai.example.com${path}`, init);

it('caches only successful versioned public photos while private pages stay uncached', async () => {
  const env = environment();
  env.ASSETS = mockDeep<NonNullable<typeof env.ASSETS>>();
  for (const path of Object.values(marketingArtwork)) {
    env.ASSETS.fetch.mockResolvedValueOnce(new Response('synthetic photo'));
    const response = await publicHandler(request(path), env);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  }
  env.ASSETS.fetch.mockResolvedValueOnce(new Response('missing', { status: 404 }));
  expect(
    (await publicHandler(request(marketingArtwork.workshop), env)).headers.get('Cache-Control'),
  ).toBeNull();
  expect((await publicHandler(request('/account'), env)).headers.get('Cache-Control')).toBe(
    'no-store',
  );
  expect((await publicHandler(request('/preview'), env)).headers.get('Cache-Control')).toBe(
    'no-store',
  );
});
function context() {
  const ctx = mockDeep<ExecutionContext>();
  Reflect.set(ctx, 'props', { userId: 'owner' });
  Reflect.set(ctx, 'auth', {
    scope: ['assessments:read', 'assessments:write', 'account:export', 'account:delete'],
  });
  return ctx;
}
function row() {
  const record = saved();
  return {
    id,
    created_at: record.createdAt,
    assessment: JSON.stringify(record.assessment),
    result: JSON.stringify(record.result),
  };
}
function setup() {
  const env = environment();
  const stmt = mockDeep<D1PreparedStatement>();
  const stateStatement = mockDeep<D1PreparedStatement>();
  let state: { version: number; pending: number } | null = null;
  stateStatement.bind.mockReturnValue(stateStatement);
  stateStatement.first.mockImplementation(() => Promise.resolve(state));
  env.DB.prepare.mockImplementation((query) =>
    query.startsWith('SELECT version, pending') ? stateStatement : stmt,
  );
  env.DB.batch.mockImplementation(() => {
    state = { version: 1, pending: 1 };
    return Promise.resolve([]);
  });
  stmt.bind.mockReturnValue(stmt);
  stmt.first.mockResolvedValue(row());
  stmt.all.mockResolvedValue({
    success: true,
    results: [],
    meta: mockDeep<D1Meta & Record<string, unknown>>(),
  });
  return { env, stmt, ctx: context() };
}
describe('Worker routing and access', () => {
  it('serves public information, health and the component preview', async () => {
    const { env } = setup();
    for (const path of ['/', '/privacy', '/terms', '/support', '/health', '/preview', '/account'])
      expect((await publicHandler(request(path), env)).status).toBe(200);
    expect((await publicHandler(request('/missing'), env)).status).toBe(404);
    expect(await (await publicHandler(request('/preview'), env)).text()).toContain('root');
    env.PUBLISHER_NAME = 'Example Publisher';
    for (const path of ['/privacy', '/terms', '/support']) {
      const html = await (await publicHandler(request(path), env)).text();
      expect(html).toContain('provided by Example Publisher');
      expect(html).toContain('mailto:support@example.com');
    }
    expect(env.DB.prepare).not.toHaveBeenCalled();
  });
  it('serves generated public assets with restrictive headers without exposing private data', async () => {
    const { env } = setup();
    env.ASSETS = mockDeep<NonNullable<typeof env.ASSETS>>();
    env.ASSETS.fetch.mockResolvedValue(
      new Response('<h1>Public article</h1>', { headers: { 'Content-Type': 'text/html' } }),
    );
    const response = await publicHandler(request('/2026/10/16/article/'), env);
    expect(await response.text()).toContain('Public article');
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect((await publicHandler(request('/unknown', { method: 'POST' }), env)).status).toBe(404);
    expect(env.DB.prepare).not.toHaveBeenCalled();
  });
  it('provides deterministic guest tools without writing to D1', async () => {
    const { env } = setup();
    const questions = await publicHandler(
      request('/public/tools/get_assessment', {
        method: 'POST',
        body: JSON.stringify({ track: 'personal' }),
      }),
      env,
    );
    expect(questions.status).toBe(200);
    const result = await publicHandler(
      request('/public/tools/evaluate_assessment', {
        method: 'POST',
        body: JSON.stringify({ assessment: saved().assessment }),
      }),
      env,
    );
    expect(await result.text()).toContain('Building');
    expect(env.DB.prepare).not.toHaveBeenCalled();
    expect(
      (
        await publicHandler(
          request('/public/tools/save_assessment', { method: 'POST', body: '{}' }),
          env,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await publicHandler(
          request('/public/tools/get_assessment', {
            method: 'POST',
            headers: { Origin: 'https://evil.example' },
            body: '{}',
          }),
          env,
        )
      ).status,
    ).toBe(403);
  });
  it('serves public OAuth consent through the configured adapter', async () => {
    const { env } = setup();
    env.AUTH0_DOMAIN = '';
    expect((await publicHandler(request('/authorize'), env)).status).toBe(503);
    env.SESSION_SECRET = '';
    expect((await publicHandler(request('/account/login'), env)).status).toBe(200);
  });
  it('supports account list, review, record deletion and sign-out', async () => {
    const { env, stmt, ctx } = setup();
    expect((await protectedHandler(request('/account'), env, ctx)).status).toBe(200);
    expect(
      await (await protectedHandler(request(`/account/assessment/${id}`), env, ctx)).text(),
    ).toContain('Your 30-day plan');
    expect(
      (
        await protectedHandler(
          request(`/account/assessment/${id}/delete`, {
            method: 'POST',
            headers: { Origin: env.PUBLIC_ORIGIN },
          }),
          env,
          ctx,
        )
      ).status,
    ).toBe(303);
    expect(stmt.run).toHaveBeenCalled();
    const logout = await protectedHandler(
      request('/account/logout', { method: 'POST', headers: { Origin: env.PUBLIC_ORIGIN } }),
      env,
      ctx,
    );
    expect(logout.headers.get('Set-Cookie')).toContain('Max-Age=0');
    expect((await protectedHandler(request('/account/unknown'), env, ctx)).status).toBe(404);
    expect((await protectedHandler(request('/account/assessment/not-uuid'), env, ctx)).status).toBe(
      404,
    );
    expect(
      (await protectedHandler(request(`/account/assessment/${id}/delete`), env, ctx)).status,
    ).toBe(404);
  });
  it('requires same-origin requests and explicit confirmation for account deletion', async () => {
    const { env, ctx } = setup();
    env.OAUTH_PROVIDER.listUserGrants.mockResolvedValue({ items: [] });
    expect(
      (await protectedHandler(request('/account/delete', { method: 'POST' }), env, ctx)).status,
    ).toBe(403);
    expect(
      (
        await protectedHandler(
          request('/account/delete', {
            method: 'POST',
            headers: { Origin: env.PUBLIC_ORIGIN },
            body: new URLSearchParams({ confirm: 'no' }),
          }),
          env,
          ctx,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await protectedHandler(
          request('/account/delete', {
            method: 'POST',
            headers: { Origin: env.PUBLIC_ORIGIN },
            body: new URLSearchParams({ confirm: 'delete' }),
          }),
          env,
          ctx,
        )
      ).status,
    ).toBe(200);
    expect(env.DB.batch).toHaveBeenCalled();
  });
  it('uses generic errors for missing records and missing scopes, and propagates outages', async () => {
    const { env, stmt, ctx } = setup();
    stmt.first.mockResolvedValue(null);
    expect((await protectedHandler(request(`/account/assessment/${id}`), env, ctx)).status).toBe(
      404,
    );
    Reflect.set(ctx, 'auth', { scope: [] });
    expect((await protectedHandler(request('/account'), env, ctx)).status).toBe(403);
    Reflect.set(ctx, 'auth', { scope: ['assessments:read'] });
    stmt.all.mockRejectedValue(new Error('storage offline'));
    await expect(protectedHandler(request('/account'), env, ctx)).rejects.toThrow(
      'storage offline',
    );
  });
  it('revokes every page of user grants and passes owner identity', async () => {
    const env = environment();
    env.OAUTH_PROVIDER.listUserGrants
      .mockResolvedValueOnce({
        items: [mockDeep<GrantSummary>({ id: 'grant-1', metadata: { accountVersion: 0 } })],
        cursor: 'next',
      })
      .mockResolvedValueOnce({
        items: [mockDeep<GrantSummary>({ id: 'grant-2', metadata: { accountVersion: 0 } })],
      });
    await revokeAccount(env.OAUTH_PROVIDER, 'owner');
    expect(env.OAUTH_PROVIDER.revokeGrant).toHaveBeenCalledWith('grant-1', 'owner');
    expect(env.OAUTH_PROVIDER.revokeGrant).toHaveBeenCalledWith('grant-2', 'owner');
    expect(env.OAUTH_PROVIDER.listUserGrants).toHaveBeenLastCalledWith('owner', { cursor: 'next' });
    const stmt = mockDeep<D1PreparedStatement>();
    env.DB.prepare.mockImplementation((query) => {
      if (query.startsWith('SELECT version, pending')) {
        const state = mockDeep<D1PreparedStatement>();
        state.bind.mockReturnValue(state);
        state.first.mockResolvedValue(null);
        return state;
      }
      return stmt;
    });
    stmt.bind.mockReturnValue(stmt);
    stmt.first.mockResolvedValue(row());
    expect(
      (
        await services(env).save(
          { userId: 'owner', scopes: ['assessments:write'] },
          { assessment: saved().assessment, idempotencyKey: id, consent: true },
        )
      ).id,
    ).toBe(id);
  });
  it('supports MCP without authentication and rejects invalid bearer tokens', async () => {
    const { env, ctx } = setup();
    const init = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json,text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    };
    expect((await mcp(request('/mcp', init), env, null)).status).toBe(200);
    expect((await protectedHandler(request('/mcp', init), env, ctx)).status).toBe(200);
    expect((await publicHandler(request('/mcp', init), env)).status).toBe(200);
    expect((await worker.fetch(request('/mcp', init), env, ctx)).status).toBe(200);
    expect(
      (
        await worker.fetch(
          request('/mcp', {
            ...init,
            headers: { ...init.headers, Authorization: 'Bearer invalid' },
          }),
          env,
          ctx,
        )
      ).status,
    ).toBe(401);
  });
  it('rejects incorrect hosts, origins, oversized requests, and malformed input', async () => {
    const { env, ctx } = setup();
    provider(env);
    expect((await worker.fetch(new Request('https://evil.example/'), env, ctx)).status).toBe(403);
    expect(
      (
        await worker.fetch(
          request('/mcp', { headers: { Origin: 'https://evil.example' } }),
          env,
          ctx,
        )
      ).status,
    ).toBe(403);
    expect(
      (await worker.fetch(request('/health', { headers: { 'Content-Length': '40000' } }), env, ctx))
        .status,
    ).toBe(413);
    expect(
      (
        await worker.fetch(
          request('/public/tools/get_assessment', { method: 'POST', body: '{' }),
          env,
          ctx,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await worker.fetch(
          request('/public/tools/get_assessment', { method: 'POST', body: '{}' }),
          env,
          ctx,
        )
      ).status,
    ).toBe(400);
    expect((await worker.fetch(request('/health'), env, ctx)).status).toBe(200);
    expect((await worker.fetch(request('/account'), env, ctx)).status).toBe(200);
    expect(
      (
        await worker.fetch(
          request('/account', { headers: { Cookie: '__Host-session=invalid' } }),
          env,
          ctx,
        )
      ).status,
    ).toBe(200);
    env.SESSION_SECRET = '';
    expect((await worker.fetch(request('/account/login'), env, ctx)).status).toBe(200);
  });
  it('enforces request limits even without Content-Length', async () => {
    const oversized = await boundedRequest(
      request('/public/tools/get_assessment', { method: 'POST', body: 'x'.repeat(32769) }),
    );
    expect(oversized).toBeInstanceOf(Response);
    const small = await boundedRequest(
      request('/public/tools/get_assessment', { method: 'POST', body: '{}' }),
    );
    expect(await small.text()).toBe('{}');
  });
  it('records categorical events without answers or identity', async () => {
    const { env } = setup();
    env.METRICS = mockDeep<AnalyticsEngineDataset>();
    const response = await publicHandler(
      request('/public/tools/record_event', {
        method: 'POST',
        body: JSON.stringify({
          event: 'completed',
          track: 'company',
          duration: '2_to_5m',
          confidenceDelta: 2,
        }),
      }),
      env,
    );
    expect(response.status).toBe(200);
    expect(env.METRICS.writeDataPoint).toHaveBeenCalledWith({
      blobs: ['completed', 'company', '', '2_to_5m'],
      doubles: [2, 0],
    });
    recordMetric(env, { event: 'usefulness', track: 'personal', useful: true, dimension: 'use' });
    const { METRICS, ...withoutMetrics } = env;
    expect(METRICS).toBeDefined();
    recordMetric(withoutMetrics, { event: 'started', track: 'personal' });
  });
  it('serves only the configured domain verification token as plain text', async () => {
    const { env } = setup();
    env.OPENAI_DOMAIN_CHALLENGE = '';
    expect((await publicHandler(request('/.well-known/openai-apps-challenge'), env)).status).toBe(
      404,
    );
    env.OPENAI_DOMAIN_CHALLENGE = 'exact-token';
    const response = await publicHandler(request('/.well-known/openai-apps-challenge'), env);
    expect(await response.text()).toBe('exact-token');
    expect(response.headers.get('Content-Type')).toContain('text/plain');
  });
  it('returns a safe generic error when dependencies fail', async () => {
    const { env, ctx } = setup();
    env.OAUTH_KV.get.mockRejectedValue(new Error('private error'));
    const result = await worker.fetch(
      request('/mcp', { headers: { Authorization: 'Bearer owner:grant:token' } }),
      env,
      ctx,
    );
    expect(result.status).toBe(503);
    expect(await result.text()).not.toContain('private error');
  });
});

describe('client context diagnostics', () => {
  it('records bounded categories rather than raw client hints, identity or answers', async () => {
    const { env } = setup();
    const metrics = mockDeep<AnalyticsEngineDataset>();
    env.METRICS = metrics;
    const details = {
      platform: 'mobile',
      build: '2026-10-17-client-context-1',
      displayMode: 'inline',
      touch: true,
      reducedMotion: true,
      viewport: { width: 390, height: 844 },
      userAgent: 'ChatGPT iOS',
      email: 'private@example.com',
      availableDisplayModes: ['fullscreen'],
      capabilities: {
        serverTools: true,
        serverResources: false,
        updateModelContext: true,
        message: true,
        openLinks: false,
        downloadFile: false,
      },
    };
    const response = await publicHandler(
      request('/public/tools/get_assessment', {
        method: 'POST',
        headers: { 'X-AI-Ireland-Client': JSON.stringify(details) },
        body: JSON.stringify({ track: 'personal' }),
      }),
      env,
    );
    expect(response.status).toBe(200);
    expect(env.METRICS.writeDataPoint).toHaveBeenCalledWith({
      blobs: ['client_context', 'mobile', 'compact', 'touch', 'reduced', 'inline', 'current'],
      doubles: [1, 1, 1, 1],
    });
    expect(JSON.stringify(metrics.writeDataPoint.mock.calls)).not.toMatch(
      /private@example|ChatGPT|390|844/,
    );
    recordClientMetric(env, describeClient({}));
    const { METRICS, ...withoutMetrics } = env;
    expect(METRICS).toBeDefined();
    recordClientMetric(withoutMetrics, describeClient({}));
    for (const header of ['{bad', 'x'.repeat(4097)]) {
      expect(
        (
          await publicHandler(
            request('/public/tools/get_assessment', {
              method: 'POST',
              headers: { 'X-AI-Ireland-Client': header },
              body: JSON.stringify({ track: 'personal' }),
            }),
            env,
          )
        ).status,
      ).toBe(200);
    }
    metrics.writeDataPoint.mockImplementation(() => {
      throw new Error('Sink unavailable');
    });
    expect(
      (
        await publicHandler(
          request('/public/tools/get_assessment', {
            method: 'POST',
            headers: { 'X-AI-Ireland-Client': '{}' },
            body: JSON.stringify({ track: 'personal' }),
          }),
          env,
        )
      ).status,
    ).toBe(200);
  });
});
describe('privacy routes', () => {
  it('answers GDPR questions without reading or writing account data', async () => {
    const { env } = setup();
    const response = await publicHandler(
      request('/public/tools/get_privacy_information', { method: 'POST', body: '{}' }),
      env,
    );
    expect(await response.text()).toContain('GDPR');
    expect(env.DB.prepare).not.toHaveBeenCalled();
    const account = await (await protectedHandler(request('/account'), env, context())).text();
    expect(account).toContain('pattern="delete"');
    expect(account).not.toContain('type="checkbox"');
  });
  it('downloads an authenticated complete JSON file with no-cache headers', async () => {
    const { vi } = await import('vitest');
    const { env, ctx, stmt } = setup();
    env.OAUTH_PROVIDER.listUserGrants.mockResolvedValue({ items: [] });
    const preferences = mockDeep<D1PreparedStatement>();
    preferences.bind.mockReturnValue(preferences);
    preferences.first.mockResolvedValue(null);
    const prepare = env.DB.prepare.getMockImplementation();
    env.DB.prepare.mockImplementation((query) =>
      query.includes('FROM account_preferences') ? preferences : (prepare?.(query) ?? stmt),
    );
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'synthetic-token' }))
      .mockResolvedValueOnce(Response.json({ user_id: 'owner', email: 'owner@example.com' }));
    vi.stubGlobal('fetch', fetcher);
    const response = await protectedHandler(request('/account/export'), env, ctx);
    expect(response.headers.get('Content-Disposition')).toBe(
      'attachment; filename="ai-ireland-data.json"',
    );
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const { accountExportSchema } = await import('@ai-ireland/contracts');
    const data = accountExportSchema.parse(await response.json());
    expect(data.identity.email).toBe('owner@example.com');
    expect(data.assessments).toEqual([]);
  });
  it.each([true, false])('reports provider cleanup completion honestly: %s', async (complete) => {
    const { env, ctx } = setup();
    const stub =
      mockDeep<ReturnType<ReturnType<typeof environment>['ACCOUNT_CLEANUP']['getByName']>>();
    stub.fetch.mockResolvedValue(new Response(null, { status: complete ? 204 : 503 }));
    env.ACCOUNT_CLEANUP.getByName.mockReturnValue(stub);
    const response = await protectedHandler(
      request('/account/delete', {
        method: 'POST',
        headers: { Origin: env.PUBLIC_ORIGIN },
        body: new URLSearchParams({ confirm: 'delete' }),
      }),
      env,
      ctx,
    );
    expect(response.headers.get('Set-Cookie')).toContain('Max-Age=0');
    expect(await response.text()).toContain(
      complete ? 'Your AI Ireland account has been deleted' : 'Account deletion is in progress',
    );
  });
});

it('rejects identity substitution during token exchange and propagates storage outages', async () => {
  const { env } = setup();
  const options = mockDeep<TokenExchangeCallbackOptions<Env>>();
  options.env = env;
  options.userId = 'owner';
  options.props = { userId: 'other', accountVersion: 0 };
  await expect(validateTokenExchange(options)).rejects.toMatchObject({ code: 'invalid_grant' });
  options.props = { userId: 'owner', accountVersion: 0 };
  env.DB.prepare.mockImplementation(() => {
    throw new Error('Database unavailable');
  });
  await expect(validateTokenExchange(options)).rejects.toThrow('Database unavailable');
});
it('records categorical events through the actual MCP handler', async () => {
  const { env } = setup();
  env.METRICS = mockDeep<AnalyticsEngineDataset>();
  const response = await mcp(
    request('/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json,text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'record_event', arguments: { event: 'started', track: 'personal' } },
      }),
    }),
    env,
    null,
  );
  expect(response.status).toBe(200);
  expect(await response.text()).toContain('accepted');
  expect(env.METRICS.writeDataPoint).toHaveBeenCalled();
});

it('treats absent deployment secrets and verification challenges as unconfigured', async () => {
  const { env } = setup();
  Reflect.deleteProperty(env, 'OPENAI_DOMAIN_CHALLENGE');
  expect((await publicHandler(request('/.well-known/openai-apps-challenge'), env)).status).toBe(
    404,
  );
  Reflect.deleteProperty(env, 'AUTH0_DOMAIN');
  expect((await publicHandler(request('/authorize'), env)).status).toBe(503);
});

it('requires a private guest key and origin, and supports saving, export and deletion without OAuth', async () => {
  const { env, stmt } = setup();
  const headers = {
    Origin: env.PUBLIC_ORIGIN,
    'Content-Type': 'application/json',
    'X-AI-Ireland-Guest-Key': 'a'.repeat(64),
  };
  const send = (path: string, body: unknown = {}) =>
    publicHandler(request(path, { method: 'POST', headers, body: JSON.stringify(body) }), env);
  stmt.first.mockResolvedValue({ payload: JSON.stringify(saved()) });
  const result = await send('/account/save', {
    assessment: saved().assessment,
    idempotencyKey: id,
    consent: true,
  });
  expect(result.status).toBe(200);
  expect(result.headers.get('Cache-Control')).toBe('no-store');
  expect(await result.json()).toEqual(saved());
  stmt.all.mockResolvedValue({
    success: true,
    results: [{ payload: JSON.stringify(saved()) }],
    meta: mockDeep<D1Meta & Record<string, unknown>>(),
  });
  expect(await (await send('/guest/export')).json()).toEqual({ assessments: [saved()] });
  expect(await (await send('/guest/delete', { confirmation: 'delete' })).json()).toEqual({
    deleted: true,
  });
  expect((await send('/guest/missing')).status).toBe(404);
  expect((await publicHandler(request('/guest/export', { headers }), env)).status).toBe(405);
  expect(
    (
      await publicHandler(
        request('/guest/export', {
          method: 'POST',
          headers: { ...headers, Origin: 'https://other.example' },
        }),
        env,
      )
    ).status,
  ).toBe(403);
  expect((await publicHandler(request('/account/save', { method: 'POST' }), env)).status).toBe(401);
  await expect(send('/guest/delete', { confirmation: 'no' })).rejects.toThrow();
  stmt.first.mockResolvedValue(null);
  expect(
    (
      await send('/account/save', {
        assessment: saved().assessment,
        idempotencyKey: id,
        consent: true,
      })
    ).status,
  ).toBe(403);
  stmt.first.mockResolvedValue({
    payload: JSON.stringify(saved({ assessment: { ...saved().assessment, confidenceBefore: 1 } })),
  });
  expect(
    (
      await send('/account/save', {
        assessment: saved().assessment,
        idempotencyKey: id,
        consent: true,
      })
    ).status,
  ).toBe(409);
});
