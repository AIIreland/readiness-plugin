import { describe, expect, it, vi } from 'vitest';
import { jwtVerify } from 'jose';
import {
  accountPage,
  cookie,
  page,
  publicPage,
  recordPage,
  websiteLogin,
} from '../../apps/worker/src/website';
import { memoryKV } from '../persistence';
import { environment, id, saved } from '../fixtures';
function request(path: string, cookieValue?: string) {
  return new Request(`https://ai.example.com${path}`, {
    headers: cookieValue ? { Cookie: cookieValue } : {},
  });
}
describe('supporting website', () => {
  it('identifies the publisher and privacy contact on all legal/support pages and escapes them', async () => {
    for (const path of ['/privacy', '/terms', '/support']) {
      const html = await publicPage(path, 'privacy@example.test', '', 'Example Publisher')?.text();
      expect(html).toContain('provided by Example Publisher');
      expect(html).toContain('href="mailto:privacy@example.test"');
      expect(html).not.toContain('before public launch');
      const escaped = await publicPage(path, '"<mail>@example.test', '', '<publisher>')?.text();
      expect(escaped).not.toContain('<publisher>');
      expect(escaped).not.toContain('mailto:"<mail>');
      expect(escaped).toContain('&#60;publisher&#62;');
    }
    expect(await publicPage('/privacy', '', '', 'Example Publisher')?.text()).toContain(
      'provided by Example Publisher',
    );
  });
  it('escapes HTML, includes public information and secure response headers', async () => {
    const response = page('<script>', '<h1>Content</h1>');
    expect(await response.text()).toContain('&#60;script&#62;');
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect(response.headers.get('Referrer-Policy')).toBe('same-origin');
    expect(await publicPage('/support', '"bad@example.com')?.text()).not.toContain(
      'href="mailto:"bad',
    );
    expect(await publicPage('/support', '')?.text()).toContain('before public launch');
    expect(publicPage('/missing', '')).toBeNull();
    for (const path of ['/', '/privacy', '/terms'])
      expect(await publicPage(path, '')?.text()).toContain('<h1>');
  });
  it('shows empty and populated histories without raw answers in the list', async () => {
    expect(await accountPage([]).text()).toContain('no saved assessments');
    const html = await accountPage([
      { id, createdAt: saved().createdAt, track: 'company', stage: null, rubricVersion: 'v1' },
    ]).text();
    expect(html).toContain('Starter guidance');
    expect(html).not.toContain('confidenceBefore');
    expect(await recordPage(saved()).text()).toContain('Full saved answers');
    const record = saved();
    record.result.stage = null;
    record.result.respondentNote = 'Based on one person’s answers.';
    expect(await recordPage(record).text()).toContain('Based on one person');
  });
  it('renders complete saved details readably and escapes professional context', async () => {
    const record = saved();
    record.assessment.painPoint = 'Draft a fictional workshop agenda';
    record.assessment.confidenceBefore = 2;
    record.assessment.confidenceAfter = 4;
    record.assessment.context = {
      confirmed: true,
      role: 'Developer & designer',
      tools: ['ChatGPT'],
      workflow: 'coding',
    };
    const html = await recordPage(record).text();
    expect(html).toContain('Draft a fictional workshop agenda');
    expect(html).toContain('Developer &#38; designer');
    expect(html).toContain('ChatGPT');
    expect(html).toContain('2 / 4');
    expect(html).not.toContain('<pre>');
  });
  it('parses exact cookie names and ignores similar names', () => {
    expect(cookie(request('/'), 'session')).toBeNull();
    expect(cookie(request('/', 'not-session=bad; session=good; other=x'), 'session')).toBe('good');
  });
  it('requires configuration and browser-bound login state', async () => {
    const env = environment();
    const { kv: clients } = memoryKV();
    const options = {
      origin: env.PUBLIC_ORIGIN,
      secret: env.SESSION_SECRET,
      oauth: env.OAUTH_PROVIDER,
      clients,
    };
    expect(
      await (await websiteLogin(request('/account/login'), { ...options, secret: '' })).text(),
    ).toContain('not configured');
    expect((await websiteLogin(request('/account/callback'), options)).status).toBe(400);
    expect(
      (await websiteLogin(request('/account/callback', '__Host-login=invalid'), options)).status,
    ).toBe(400);
  });
  it('registers its own client, uses PKCE, validates state, and establishes an HttpOnly session', async () => {
    const env = environment();
    const { kv: clients, entries } = memoryKV();
    const options = {
      origin: env.PUBLIC_ORIGIN,
      secret: env.SESSION_SECRET,
      oauth: env.OAUTH_PROVIDER,
      clients,
    };
    env.OAUTH_PROVIDER.lookupClient.mockResolvedValue(null);
    env.OAUTH_PROVIDER.createClient.mockResolvedValue({
      clientId: 'generated-website',
      redirectUris: ['https://ai.example.com/account/callback'],
      tokenEndpointAuthMethod: 'none',
    });
    const login = await websiteLogin(request('/account/login'), options);
    expect(env.OAUTH_PROVIDER.createClient).toHaveBeenCalledWith(
      expect.objectContaining({
        redirectUris: ['https://ai.example.com/account/callback'],
      }),
    );
    const location = new URL(login.headers.get('Location') ?? 'https://bad.example');
    const state = location.searchParams.get('state') ?? '';
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(location.searchParams.get('resource')).toBe('https://ai.example.com');
    const flow = login.headers.get('Set-Cookie')?.split(';')[0] ?? '';
    const flowToken = flow.slice('__Host-login='.length);
    const { payload } = await jwtVerify(flowToken, new TextEncoder().encode(env.SESSION_SECRET));
    expect(payload.state).toBe(state);
    expect(payload.clientId).toBe('generated-website');
    expect(location.searchParams.get('client_id')).toBe('generated-website');
    expect(
      (await websiteLogin(request('/account/callback?state=wrong&code=x', flow), options)).status,
    ).toBe(400);
    expect(
      (await websiteLogin(request(`/account/callback?state=${state}`, flow), options)).status,
    ).toBe(400);
    const fetcher = vi.fn().mockResolvedValue(new Response('bad', { status: 400 }));
    vi.stubGlobal('fetch', fetcher);
    expect(
      (await websiteLogin(request(`/account/callback?state=${state}&code=x`, flow), options))
        .status,
    ).toBe(400);
    fetcher.mockResolvedValue(
      Response.json({ access_token: 'opaque-access-token', expires_in: 3600 }),
    );
    const session = await websiteLogin(
      request(`/account/callback?state=${state}&code=x`, flow),
      options,
    );
    expect(session.status).toBe(302);
    expect(session.headers.get('Location')).toBe('/account');
    expect(session.headers.get('Set-Cookie')).toContain('Secure; HttpOnly; SameSite=Lax');
    expect(session.headers.get('Set-Cookie')).toContain('__Host-session=opaque-access-token');
    entries.set('website-client:https://ai.example.com', 'existing');
    env.OAUTH_PROVIDER.lookupClient.mockResolvedValue({
      clientId: 'existing',
      redirectUris: [],
      tokenEndpointAuthMethod: 'none',
    });
    await websiteLogin(request('/account/login'), options);
    expect(env.OAUTH_PROVIDER.createClient).toHaveBeenCalledTimes(1);
  });
});
