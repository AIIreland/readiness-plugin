import { AccountIdentity, D1AssessmentStore } from '@ai-ireland/adapters';
import { performDeletion } from '@ai-ireland/application';
import { deletionJobSchema } from '@ai-ireland/contracts';
import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import type { DurableObjectState } from '@cloudflare/workers-types';
import { z } from 'zod';
import type { Env } from './environment';
import { provider } from './oauth-provider';
import { services } from './services';
export async function revokeAccount(
  oauth: OAuthHelpers,
  owner: string,
  beforeVersion = 1,
): Promise<void> {
  let cursor: string | undefined;
  do {
    const result = await oauth.listUserGrants(
      owner,
      typeof cursor === 'string' && cursor !== '' ? { cursor } : {},
    );
    for (const grant of result.items) {
      const { accountVersion } = z
        .object({ accountVersion: z.number().int().nonnegative().default(0) })
        .parse(grant.metadata);
      if (accountVersion < beforeVersion) await oauth.revokeGrant(grant.id, owner);
    }
    cursor = result.cursor;
  } while (typeof cursor === 'string' && cursor !== '');
}
export class AccountCleanup {
  private tail: Promise<void> = Promise.resolve();
  constructor(
    _state: DurableObjectState,
    private readonly env: Env,
  ) {}
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const job = deletionJobSchema.safeParse(await request.json().catch(() => null));
    if (!job.success) return new Response('Invalid cleanup job', { status: 400 });
    const work = this.tail.then(async () => {
      const { helpers } = provider(this.env);
      await performDeletion(
        {
          store: new D1AssessmentStore(this.env.DB),
          revokeAccount: (owner, version) => revokeAccount(helpers, owner, version),
          deleteIdentity: (owner) => new AccountIdentity(this.env).delete(owner),
        },
        job.data,
      );
    });
    this.tail = work.catch(() => undefined);
    try {
      await work;
      return new Response(null, { status: 204 });
    } catch {
      return new Response('Account cleanup requires retry.', { status: 503 });
    }
  }
}
export async function cleanupDeletions(env: Env): Promise<void> {
  const { helpers } = provider(env);
  const configured = { ...env, OAUTH_PROVIDER: helpers };
  const store = new D1AssessmentStore(env.DB);
  let afterOwner = '';
  let failed = false;
  for (;;) {
    const jobs = await store.pendingDeletions(afterOwner);
    const last = jobs.at(-1);
    if (!last) break;
    const results = await Promise.allSettled(
      jobs.map((job) => services(configured).resumeDeletion(job)),
    );
    if (results.some((result) => result.status === 'rejected')) failed = true;
    afterOwner = last.owner;
  }
  if (failed) throw new Error('Account cleanup requires retry.');
}
