import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import type { ExecutionContext, ScheduledController } from '@cloudflare/workers-types';
import type { ClientInfo } from '@cloudflare/workers-oauth-provider';
import { z } from 'zod';
import worker, { provider, services, cleanupDeletions } from '../../apps/worker/src/index';
import type { Env } from '../../apps/worker/src/index';
import { websiteLogin } from '../../apps/worker/src/website';
import { D1AssessmentStore } from '@ai-ireland/adapters';
import { environment, id, assessment, saved } from '../fixtures';
import { memoryKV, sqliteDatabase } from '../persistence';

const closers: (() => void)[] = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});
function setup() {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        url.endsWith('/oauth/token')
          ? Response.json({ access_token: 'synthetic-token' })
          : new Response(null, { status: 204 }),
      ),
    ),
  );
  const { db, sqlite } = sqliteDatabase();
  closers.push(() => {
    sqlite.close();
  });
  const { kv, failListing, entries } = memoryKV();
  const env: Env = { ...environment(), DB: db, OAUTH_KV: kv };
  const { helpers } = provider(env);
  env.OAUTH_PROVIDER = helpers;
  const store = new D1AssessmentStore(db);
  const fetchWorker = (path: string, init?: RequestInit) =>
    worker.fetch(
      new Request(`${env.PUBLIC_ORIGIN}${path}`, init),
      env,
      mockDeep<ExecutionContext>(),
    );
  async function rpc(token: string, name: string, args: Record<string, unknown> = {}) {
    const response = await fetchWorker('/mcp', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json,text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
    });
    return { status: response.status, text: await response.text() };
  }
  async function createAuthorization(owner = 'owner', version = 0) {
    const client = await helpers.createClient({
      redirectUris: ['https://client.example/callback'],
      tokenEndpointAuthMethod: 'none',
      grantTypes: ['authorization_code', 'refresh_token'],
      responseTypes: ['code'],
    });
    return authorizeClient(client, owner, version);
  }
  async function authorizeClient(
    client: ClientInfo,
    owner: string,
    version: number,
    challenge?: string,
    redirectUri = 'https://client.example/callback',
  ) {
    const verifier = 'v'.repeat(64);
    const scopes = ['assessments:read', 'assessments:write', 'account:delete', 'offline_access'];
    const completed = await helpers.completeAuthorization({
      request: {
        clientId: client.clientId,
        redirectUri,
        responseType: 'code',
        scope: scopes,
        state: 'test',
        resource: env.PUBLIC_ORIGIN,
        codeChallenge:
          challenge ??
          Buffer.from(
            await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)),
          ).toString('base64url'),
        codeChallengeMethod: 'S256',
      },
      userId: owner,
      props: { userId: owner, accountVersion: version },
      scope: scopes,
      metadata: { accountVersion: version },
    });
    const code = new URL(completed.redirectTo).searchParams.get('code') ?? '';
    return { client, code, verifier, redirectUri };
  }
  async function exchange(auth: Awaited<ReturnType<typeof createAuthorization>>, refresh?: string) {
    return fetchWorker('/oauth/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: refresh ? 'refresh_token' : 'authorization_code',
        client_id: auth.client.clientId,
        ...(refresh
          ? { refresh_token: refresh }
          : { code: auth.code, redirect_uri: auth.redirectUri, code_verifier: auth.verifier }),
        resource: env.PUBLIC_ORIGIN,
      }),
    });
  }
  async function issue(owner = 'owner', version = 0) {
    const auth = await createAuthorization(owner, version);
    const response = await exchange(auth);
    expect(response.status).toBe(200);
    const token = z
      .object({ access_token: z.string(), refresh_token: z.string() })
      .parse(await response.json());
    return { auth, ...token, grantId: token.access_token.split(':')[1] ?? '' };
  }
  return {
    env,
    store,
    helpers,
    failListing,
    entries,
    rpc,
    issue,
    createAuthorization,
    authorizeClient,
    exchange,
    sqlite,
  };
}
describe('OAuth and durable account deletion', () => {
  it('uses the real registered website client through authorization and token exchange, including reuse', async () => {
    const { env, helpers, authorizeClient } = setup();
    const options = {
      origin: env.PUBLIC_ORIGIN,
      secret: env.SESSION_SECRET,
      oauth: helpers,
      clients: env.OAUTH_KV,
    };
    const login = await websiteLogin(new Request(`${env.PUBLIC_ORIGIN}/account/login`), options);
    const url = new URL(login.headers.get('Location') ?? '');
    const client = await helpers.lookupClient(url.searchParams.get('client_id') ?? '');
    expect(client).not.toBeNull();
    if (!client) throw new Error('Missing registered client');
    const second = await websiteLogin(new Request(`${env.PUBLIC_ORIGIN}/account/login`), options);
    expect(new URL(second.headers.get('Location') ?? '').searchParams.get('client_id')).toBe(
      client.clientId,
    );
    const originalFetch = globalThis.fetch;
    vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) =>
      worker.fetch(new Request(input, init), env, mockDeep<ExecutionContext>()),
    );
    const auth = await authorizeClient(
      client,
      'owner',
      0,
      url.searchParams.get('code_challenge') ?? '',
      `${env.PUBLIC_ORIGIN}/account/callback`,
    );
    const callback = await websiteLogin(
      new Request(
        `${env.PUBLIC_ORIGIN}/account/callback?state=${url.searchParams.get('state') ?? ''}&code=${encodeURIComponent(auth.code)}`,
        { headers: { Cookie: login.headers.get('Set-Cookie')?.split(';')[0] ?? '' } },
      ),
      options,
    );
    expect(callback.status).toBe(302);
    expect(callback.headers.get('Set-Cookie')).toContain('__Host-session=');
    vi.stubGlobal('fetch', originalFetch);
  });
  it('invalidates every old connection immediately and completes partial cleanup without caller authentication', async () => {
    const { env, store, helpers, rpc, issue, failListing } = setup();
    const tokens = [await issue(), await issue()];
    const other = await issue('other');
    const grants = await helpers.listUserGrants('owner');
    const first = tokens.find((token) => token.grantId === grants.items[0]?.id);
    const second = tokens.find((token) => token.grantId === grants.items[1]?.id);
    if (!first || !second) throw new Error('Missing grants');
    await rpc(first.access_token, 'save_assessment', {
      assessment: assessment(),
      idempotencyKey: id,
      consent: true,
    });
    expect(await store.list('owner')).toHaveLength(1);
    failListing(`token:owner:${second.grantId}:`);
    expect(
      (await rpc(first.access_token, 'delete_account', { confirmation: 'delete' })).text,
    ).toContain('pending');
    expect(await store.state('owner')).toEqual({ version: 1, pending: true });
    expect(await store.list('owner')).toEqual([]);
    expect(
      (await rpc(first.access_token, 'delete_account', { confirmation: 'delete' })).status,
    ).toBe(401);
    expect((await rpc(second.access_token, 'list_assessments')).text).toContain('unauthorized');
    expect(
      (
        await rpc(second.access_token, 'save_assessment', {
          assessment: assessment(),
          idempotencyKey: id,
          consent: true,
        })
      ).text,
    ).toContain('unauthorized');
    await expect(services(env).connectionVersion('owner')).rejects.toThrow('unauthorized');
    await expect(cleanupDeletions(env)).rejects.toThrow('cleanup requires retry');
    failListing(null);
    await worker.scheduled(mockDeep<ScheduledController>(), env);
    expect(await store.state('owner')).toEqual({ version: 1, pending: false });
    expect((await helpers.listUserGrants('owner')).items).toEqual([]);
    expect((await rpc(other.access_token, 'list_assessments')).text).toContain('assessments');
    const fresh = await issue('owner', await services(env).connectionVersion('owner'));
    await services(env).resumeDeletion({ owner: 'owner', version: 1, identity: false });
    expect(
      (
        await rpc(fresh.access_token, 'save_assessment', {
          assessment: assessment(),
          idempotencyKey: id,
          consent: true,
        })
      ).text,
    ).toContain('Building');
  });
  it('rejects old authorization codes and refresh tokens after deletion while new grants remain valid', async () => {
    const { env, store, issue, createAuthorization, exchange } = setup();
    const old = await issue();
    const unused = await createAuthorization();
    const job = await store.deleteAccount('owner');
    await store.completeDeletion(job);
    expect((await exchange(old.auth, old.refresh_token)).status).toBe(400);
    expect((await exchange(unused)).status).toBe(400);
    const fresh = await issue('owner', 1);
    expect((await exchange(fresh.auth, fresh.refresh_token)).status).toBe(200);
    await services(env).resumeDeletion({ owner: 'owner', version: 0, identity: false });
  });
  it('atomically prevents an in-flight old save, isolates owners and preserves fresh grants during delayed cleanup', async () => {
    const { env, store, issue, rpc, helpers } = setup();
    const old = await issue();
    const job = await store.deleteAccount('owner');
    await expect(store.save('owner', id, saved(), 0)).rejects.toThrow('unauthorized');
    await store.completeDeletion(job);
    await expect(store.save('owner', id, saved(), 0)).rejects.toThrow('unauthorized');
    const fresh = await issue('owner', 1);
    await store.save('owner', id, saved(), 1);
    expect(await store.list('owner', 0)).toEqual([]);
    expect(await store.get('owner', id, 0)).toBeNull();
    await store.delete('owner', id, 0);
    expect(await store.get('owner', id, 1)).not.toBeNull();
    // A delayed cleanup invocation may already have captured the old version.
    const { revokeAccount } = await import('../../apps/worker/src/index');
    await revokeAccount(helpers, 'owner', 1);
    expect((await rpc(old.access_token, 'list_assessments')).status).toBe(401);
    expect((await rpc(fresh.access_token, 'list_assessments')).text).toContain('assessments');
    await store.save('other', id, saved(), 0);
    expect(await store.list('other')).toHaveLength(1);
    await expect(
      services(env).deleteAccount({
        userId: 'owner',
        accountVersion: 0,
        scopes: ['account:delete'],
      }),
    ).rejects.toThrow('unauthorized');
    await expect(store.deleteAccount('owner', 0)).rejects.toThrow('unauthorized');
  });
  it('continues past a full page of failing cleanup jobs', async () => {
    const { env, store, sqlite, failListing } = setup();
    const insert = sqlite.prepare(
      'INSERT INTO account_state (owner, version, pending) VALUES (?, 1, 1)',
    );
    for (let index = 0; index < 100; index++)
      insert.run(`failed-${String(index).padStart(3, '0')}`);
    insert.run('z-healthy');
    failListing(/^grant:failed-/);
    await expect(cleanupDeletions(env)).rejects.toThrow('cleanup requires retry');
    expect(await store.state('z-healthy')).toEqual({ version: 1, pending: false });
    expect(await store.state('failed-000')).toEqual({ version: 1, pending: true });
    expect(await store.pendingDeletions('failed-099')).toEqual([]);
  });
});
