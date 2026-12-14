import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import { jwtVerify } from 'jose';
import type * as Jose from 'jose';
import type { JWTVerifyResult } from 'jose';
import { AuthorizationError, CimdFetchError } from '@cloudflare/workers-oauth-provider';
import type { AuthRequest, ConsentDescription } from '@cloudflare/workers-oauth-provider';
import { authRoutes as realAuthRoutes, consentPage } from '@ai-ireland/adapters';
import { environment } from '../fixtures';
import { widgetStyles } from '../../apps/worker/src/ui.generated';
const authRoutes = (request: Request, env: Parameters<typeof realAuthRoutes>[1]) =>
  realAuthRoutes(request, env, () => Promise.resolve(0));
vi.mock('jose', async (importOriginal) => {
  const actual = await importOriginal<typeof Jose>();
  return { ...actual, jwtVerify: vi.fn() };
});
function setup() {
  const env = environment();
  const oauth = env.OAUTH_PROVIDER;
  const original = mockDeep<AuthRequest>();
  original.scope = ['assessments:read'];
  original.redirectUri = 'https://client.example/callback';
  original.state = 'client-state';
  oauth.parseAuthRequest.mockResolvedValue(original);
  const details: ConsentDescription = {
    clientId: 'client',
    clientName: 'Example',
    clientDomain: 'client.example',
    redirectUri: original.redirectUri,
    redirectHost: 'client.example',
    redirectIsLoopback: false,
    scope: original.scope,
  };
  oauth.describeConsent.mockResolvedValue(details);
  oauth.beginConsent.mockResolvedValue({
    handle: 'handle',
    headers: new Headers({ 'X-Frame-Options': 'DENY' }),
  });
  oauth.approveConsent.mockResolvedValue({ request: original, headers: new Headers() });
  oauth.denyConsent.mockResolvedValue({
    request: original,
    redirectTo: 'https://client.example/denied',
    headers: new Headers({ Location: 'https://client.example/denied' }),
  });
  oauth.beginUpstream.mockResolvedValue({ state: 'upstream-state', headers: new Headers() });
  oauth.finishUpstream.mockResolvedValue({
    request: original,
    data: { verifier: 'test-verifier', nonce: 'nonce' },
    headers: new Headers(),
  });
  oauth.completeAuthorization.mockResolvedValue({ redirectTo: 'https://client.example/success' });
  const verified = mockDeep<JWTVerifyResult>();
  verified.payload = { sub: 'auth0|user', nonce: 'nonce' };
  vi.mocked(jwtVerify).mockResolvedValue(verified);
  return { env, oauth, original, details };
}
const request = (path: string, init?: RequestInit) =>
  new Request(`https://ai.example.com${path}`, init);
beforeEach(() => {
  vi.clearAllMocks();
});
describe('OAuth consent and identity handoff', () => {
  it('renders untrusted client metadata as text and shows destination and scopes', () => {
    const { details } = setup();
    const html = consentPage(
      {
        ...details,
        clientName: '<script>alert(1)</script>',
        clientDomain: 'bad<&',
        redirectIsLoopback: true,
      },
      '"bad',
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&#60;');
    expect(html).toContain('client.example');
    expect(html).toContain('this computer');
    const { clientDomain, ...unverified } = details;
    expect(clientDomain).toBeDefined();
    expect(consentPage(unverified, 'h')).toContain('self-declared');
  });
  it('leaves unrelated routes alone and fails closed when auth config is missing', async () => {
    const { env } = setup();
    expect(await authRoutes(request('/'), env)).toBeNull();
    env.AUTH0_DOMAIN = '';
    expect((await authRoutes(request('/authorize'), env))?.status).toBe(503);
    env.AUTH0_DOMAIN = 'tenant.auth0.com';
    env.AUTH0_CLIENT_ID = '';
    expect((await authRoutes(request('/authorize'), env))?.status).toBe(503);
    env.AUTH0_CLIENT_ID = 'id';
    env.AUTH0_CLIENT_SECRET = '';
    expect((await authRoutes(request('/authorize'), env))?.status).toBe(503);
  });
  it('begins browser-bound consent using provider headers', async () => {
    const { env, oauth } = setup();
    const response = await realAuthRoutes(
      request('/authorize'),
      env,
      () => Promise.resolve(0),
      widgetStyles,
    );
    expect(response?.headers.get('X-Frame-Options')).toBe('DENY');
    const html = await response?.text();
    expect(html).toContain('Allow and sign in');
    expect(html).toContain(`<style>${widgetStyles}</style>`);
    expect(oauth.beginConsent).toHaveBeenCalled();
  });
  it('honours Deny without redirecting to the identity provider', async () => {
    const { env, oauth } = setup();
    const response = await authRoutes(
      request('/authorize', {
        method: 'POST',
        body: new URLSearchParams({ handle: 'handle', decision: 'deny' }),
      }),
      env,
    );
    expect(response?.status).toBe(302);
    expect(oauth.beginUpstream).not.toHaveBeenCalled();
  });
  it('redirects to Auth0 only after approval with state, nonce and S256 PKCE', async () => {
    const { env, oauth } = setup();
    const response = await authRoutes(
      request('/authorize', {
        method: 'POST',
        body: new URLSearchParams({ handle: 'handle', decision: 'approve' }),
      }),
      env,
    );
    const location = new URL(response?.headers.get('Location') ?? 'https://bad.example');
    expect(location.hostname).toBe('tenant.auth0.com');
    expect(location.searchParams.get('state')).toBe('upstream-state');
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(location.searchParams.get('nonce')).toBeTruthy();
    expect(oauth.approveConsent.mock.invocationCallOrder[0]).toBeLessThan(
      oauth.beginUpstream.mock.invocationCallOrder[0] ?? 0,
    );
  });
  it('returns unsupported methods locally', async () => {
    const { env } = setup();
    expect((await authRoutes(request('/authorize', { method: 'DELETE' }), env))?.status).toBe(405);
    expect((await authRoutes(request('/auth/callback', { method: 'POST' }), env))?.status).toBe(
      405,
    );
  });
  it('finishes the browser-bound handoff and verifies issuer, audience, signature algorithm and nonce', async () => {
    const { env, oauth } = setup();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(() => Promise.resolve(Response.json({ id_token: 'signed-token' }))),
    );
    for (let count = 0; count < 2; count++)
      expect(
        (await authRoutes(request('/auth/callback?code=code'), env))?.headers.get('Location'),
      ).toBe('https://client.example/success');
    expect(jwtVerify).toHaveBeenCalledWith(
      'signed-token',
      expect.anything(),
      expect.objectContaining({
        issuer: 'https://tenant.auth0.com/',
        audience: 'test-client',
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
      }),
    );
    expect(oauth.completeAuthorization).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'auth0|user',
        props: { userId: 'auth0|user', accountVersion: 0 },
        scope: ['assessments:read'],
      }),
    );
  });
  it('passes upstream denial back only through the validated downstream request', async () => {
    const { env, oauth } = setup();
    const response = await authRoutes(request('/auth/callback?error=access_denied'), env);
    expect(response?.headers.get('Location')).toContain('error=access_denied');
    expect(oauth.completeAuthorization).not.toHaveBeenCalled();
  });
  it('rejects missing codes, unavailable token exchange, malformed payloads and nonce or subject mismatch', async () => {
    const { env } = setup();
    expect((await authRoutes(request('/auth/callback'), env))?.status).toBe(400);
    const fetcher = vi.fn().mockResolvedValue(new Response('bad', { status: 502 }));
    vi.stubGlobal('fetch', fetcher);
    expect((await authRoutes(request('/auth/callback?code=x'), env))?.status).toBe(502);
    fetcher.mockResolvedValue(Response.json({ bad: true }));
    expect((await authRoutes(request('/auth/callback?code=x'), env))?.status).toBe(400);
    fetcher.mockImplementation(() => Promise.resolve(Response.json({ id_token: 'token' })));
    const verified = mockDeep<JWTVerifyResult>();
    verified.payload = { sub: 'auth0|user', nonce: 'different' };
    vi.mocked(jwtVerify).mockResolvedValue(verified);
    expect((await authRoutes(request('/auth/callback?code=x'), env))?.status).toBe(400);
    verified.payload = { nonce: 'nonce' };
    expect((await authRoutes(request('/auth/callback?code=x'), env))?.status).toBe(400);
  });
  it('redirects only validated authorization errors and keeps invalid requests local', async () => {
    const { env, oauth } = setup();
    oauth.parseAuthRequest.mockRejectedValue(
      new AuthorizationError('invalid_scope', {
        description: 'bad scope',
        redirectUri: 'https://client.example/callback',
      }),
    );
    expect((await authRoutes(request('/authorize'), env))?.status).toBe(302);
    oauth.parseAuthRequest.mockRejectedValue(
      new AuthorizationError('invalid_request', { description: 'bad client' }),
    );
    expect((await authRoutes(request('/authorize'), env))?.status).toBe(400);
    oauth.parseAuthRequest.mockRejectedValue(
      new CimdFetchError('https://client.example/metadata', new Error('offline')),
    );
    expect((await authRoutes(request('/authorize'), env))?.status).toBe(400);
    oauth.parseAuthRequest.mockRejectedValue(new Error('storage offline'));
    await expect(authRoutes(request('/authorize'), env)).rejects.toThrow('storage offline');
  });
});
