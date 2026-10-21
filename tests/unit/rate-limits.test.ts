import type { ExecutionContext, RateLimit } from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import worker from '../../apps/worker/src/index';
import { rateLimited } from '../../apps/worker/src/rate-limits';
import { environment } from '../fixtures';

function setup() {
  const env = environment();
  const assessment = mockDeep<RateLimit>();
  const account = mockDeep<RateLimit>();
  assessment.limit.mockResolvedValue({ success: true });
  account.limit.mockResolvedValue({ success: true });
  env.ASSESSMENT_RATE_LIMIT = assessment;
  env.ACCOUNT_RATE_LIMIT = account;
  return { env, assessment, account };
}
function request(path: string, ip = '192.0.2.1') {
  return new Request(`https://ai.example.com${path}`, {
    headers: { 'CF-Connecting-IP': ip },
  });
}
describe('Production request throttling', () => {
  it('separates assessment and account budgets without using raw identifiers as keys', async () => {
    const { env, assessment, account } = setup();
    for (const path of ['/mcp', '/public/tools/evaluate_assessment'])
      expect(await rateLimited(request(path), env)).toBeNull();
    for (const path of [
      '/authorize',
      '/oauth/register',
      '/oauth/token',
      '/auth/callback',
      '/account/login',
      '/account/save',
      '/account/delete',
      '/guest/export',
      '/guest/delete',
    ])
      expect(await rateLimited(request(path), env)).toBeNull();
    expect(assessment.limit).toHaveBeenCalledTimes(2);
    expect(account.limit).toHaveBeenCalledTimes(9);
    const key = assessment.limit.mock.calls[0]?.[0].key;
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(key).not.toContain('192.0.2.1');
    expect(account.limit.mock.calls[0]?.[0].key).toBe(key);
    await rateLimited(request('/mcp', '192.0.2.2'), env);
    expect(assessment.limit.mock.calls[2]?.[0].key).not.toBe(key);
    env.SESSION_SECRET = 'different-session-secret-with-more-than-32-characters';
    await rateLimited(request('/mcp'), env);
    expect(assessment.limit.mock.calls[3]?.[0].key).not.toBe(key);
  });
  it('keeps public pages, discovery and health available when API budgets are exhausted', async () => {
    const { env, assessment, account } = setup();
    assessment.limit.mockResolvedValue({ success: false });
    account.limit.mockResolvedValue({ success: false });
    for (const path of [
      '/',
      '/health',
      '/privacy',
      '/preview',
      '/.well-known/oauth-authorization-server',
    ])
      expect(await rateLimited(request(path), env)).toBeNull();
    expect(assessment.limit).not.toHaveBeenCalled();
    expect(account.limit).not.toHaveBeenCalled();
  });
  it('leaves environments without configured bindings unchanged', async () => {
    const env = environment();
    expect(await rateLimited(request('/mcp'), env)).toBeNull();
    expect(await rateLimited(request('/oauth/token'), env)).toBeNull();
  });
  it('does not accept forwarded headers when the trusted Cloudflare address is missing', async () => {
    const { env, assessment } = setup();
    const untrusted = new Request('https://ai.example.com/mcp', {
      headers: { 'X-Forwarded-For': '192.0.2.1' },
    });
    expect((await rateLimited(untrusted, env))?.status).toBe(503);
    expect((await rateLimited(request('/mcp', ''), env))?.status).toBe(503);
    env.SESSION_SECRET = '';
    expect((await rateLimited(request('/mcp'), env))?.status).toBe(503);
    expect(assessment.limit).not.toHaveBeenCalled();
  });
  it('rejects throttled requests before reading bodies, issuing grants or writing assessments', async () => {
    const { env, account } = setup();
    account.limit.mockResolvedValue({ success: false });
    for (const path of ['/oauth/register', '/account/save', '/guest/delete']) {
      const response = await worker.fetch(
        new Request(`https://ai.example.com${path}`, {
          method: 'POST',
          headers: { 'CF-Connecting-IP': '192.0.2.1' },
          body: 'x'.repeat(32769),
        }),
        env,
        mockDeep<ExecutionContext>(),
      );
      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('60');
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(await response.json()).toMatchObject({ error: 'rate_limited' });
    }
    expect(env.DB.prepare).not.toHaveBeenCalled();
    expect(env.OAUTH_KV.put).not.toHaveBeenCalled();
  });
  it('fails closed on limiter errors and still enforces the origin before consuming budgets', async () => {
    const { env, assessment } = setup();
    const ctx = mockDeep<ExecutionContext>();
    assessment.limit.mockRejectedValue(new Error('unavailable'));
    expect((await worker.fetch(new Request('https://evil.example/mcp'), env, ctx)).status).toBe(
      403,
    );
    expect(assessment.limit).not.toHaveBeenCalled();
    expect((await worker.fetch(request('/mcp'), env, ctx)).status).toBe(503);
    expect(env.DB.prepare).not.toHaveBeenCalled();
  });
});
