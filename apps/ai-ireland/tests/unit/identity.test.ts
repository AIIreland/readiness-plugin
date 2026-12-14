import { describe, expect, it, vi } from 'vitest';
import { AccountIdentity, accountConnections } from '@ai-ireland/adapters';
import { environment } from '../fixtures';
import type { GrantSummary } from '@cloudflare/workers-oauth-provider';
import { mockDeep } from 'vitest-mock-extended';

describe('account identity privacy boundary', () => {
  it('exports only the owner’s profile and never provider access tokens or credentials', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'management-token' }))
      .mockResolvedValueOnce(
        Response.json({
          user_id: 'google-oauth2|owner',
          email: 'owner@example.com',
          username: 'owner',
          multifactor: ['guardian'],
          last_password_reset: '2026-10-16T12:00:00.000Z',
          identities: [
            {
              provider: 'google-oauth2',
              user_id: 'owner',
              access_token: 'never-export',
              profileData: { email: 'linked@example.com', access_token: 'never-export' },
            },
          ],
          password: 'never-export',
        }),
      );
    vi.stubGlobal('fetch', fetcher);
    const identity = new AccountIdentity(environment());
    const result = await identity.profile('google-oauth2|owner');
    expect(result.email).toBe('owner@example.com');
    expect(result.username).toBe('owner');
    expect(result.identities?.[0]?.profileData).toEqual({ email: 'linked@example.com' });
    expect(JSON.stringify(result)).not.toContain('never-export');
    expect(fetcher).toHaveBeenLastCalledWith(
      'https://tenant.auth0.com/api/v2/users/google-oauth2%7Cowner',
      expect.objectContaining({
        method: 'GET',
        redirect: 'manual',
        headers: { Authorization: 'Bearer management-token' },
      }),
    );
  });
  it('rejects redirects without forwarding credentials for profile export and deletion', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const identity = new AccountIdentity(environment());
    for (const method of ['profile', 'delete'] as const) {
      fetcher.mockReset();
      fetcher.mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { Location: 'https://untrusted.example/token' },
        }),
      );
      await expect(identity[method]('owner')).rejects.toThrow('Identity service unavailable');
      expect(fetcher).toHaveBeenCalledExactlyOnceWith(
        'https://tenant.auth0.com/oauth/token',
        expect.objectContaining({ redirect: 'manual', method: 'POST' }),
      );
      fetcher.mockReset();
      fetcher
        .mockResolvedValueOnce(Response.json({ access_token: 'management-token' }))
        .mockResolvedValueOnce(
          new Response(null, {
            status: 307,
            headers: { Location: 'https://untrusted.example/user' },
          }),
        );
      await expect(identity[method]('owner')).rejects.toThrow(
        method === 'profile' ? 'Identity export unavailable' : 'Identity cleanup requires retry',
      );
      expect(fetcher).toHaveBeenCalledTimes(2);
      expect(fetcher).toHaveBeenLastCalledWith(
        'https://tenant.auth0.com/api/v2/users/owner',
        expect.objectContaining({
          redirect: 'manual',
          method: method === 'profile' ? 'GET' : 'DELETE',
        }),
      );
    }
  });
  it('uses an idempotent provider deletion and refuses unconfirmed failures', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const identity = new AccountIdentity(environment());
    for (const status of [204, 404, 403]) {
      fetcher
        .mockResolvedValueOnce(Response.json({ access_token: 'token' }))
        .mockResolvedValueOnce(new Response(null, { status }));
      if (status === 403) await expect(identity.delete('owner')).rejects.toThrow('retry');
      else await identity.delete('owner');
    }
    fetcher.mockResolvedValueOnce(new Response(null, { status: 403 }));
    await expect(identity.delete('owner')).rejects.toThrow('unavailable');
    fetcher
      .mockResolvedValueOnce(Response.json({ access_token: 'token' }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    await expect(identity.profile('owner')).rejects.toThrow('unavailable');
    fetcher
      .mockResolvedValueOnce(Response.json({ access_token: 'token' }))
      .mockResolvedValueOnce(Response.json({ user_id: 'other' }));
    await expect(identity.profile('owner')).rejects.toThrow('mismatch');
    const env = environment();
    env.AUTH0_DOMAIN = 'tenant.auth0.com/evil';
    await expect(new AccountIdentity(env).delete('owner')).rejects.toThrow();
  });
  it('paginates all owner connections and excludes secrets and unrelated grants', async () => {
    const env = environment();
    const grant = {
      ...mockDeep<GrantSummary>(),
      id: 'one',
      clientId: 'client',
      userId: 'owner',
      scope: ['assessments:read'],
      createdAt: 1,
    };
    env.OAUTH_PROVIDER.listUserGrants
      .mockResolvedValueOnce({ items: [grant], cursor: 'next' })
      .mockResolvedValueOnce({ items: [{ ...grant, id: 'two', expiresAt: 2 }] });
    expect(await accountConnections(env.OAUTH_PROVIDER, 'owner')).toEqual([
      { id: 'one', clientId: 'client', scopes: ['assessments:read'], createdAt: 1 },
      { id: 'two', clientId: 'client', scopes: ['assessments:read'], createdAt: 1, expiresAt: 2 },
    ]);
    expect(env.OAUTH_PROVIDER.listUserGrants).toHaveBeenLastCalledWith('owner', { cursor: 'next' });
    env.OAUTH_PROVIDER.listUserGrants.mockResolvedValue({ items: [{ ...grant, userId: 'other' }] });
    await expect(accountConnections(env.OAUTH_PROVIDER, 'owner')).rejects.toThrow('mismatch');
  });
});
