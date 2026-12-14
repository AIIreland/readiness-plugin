import { z } from 'zod';
import { identityProfileSchema, connectionSchema } from '@ai-ireland/contracts';
import type { IdentityProfile, AccountConnection } from '@ai-ireland/contracts';
import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';

export interface IdentityConfiguration {
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
}
const tokenSchema = z.object({ access_token: z.string().min(1) });
export class AccountIdentity {
  constructor(private readonly configuration: IdentityConfiguration) {}
  private async request(owner: string, method: 'GET' | 'DELETE'): Promise<Response> {
    const domain = z
      .string()
      .regex(/^[a-zA-Z0-9.-]+$/)
      .parse(this.configuration.AUTH0_DOMAIN);
    const origin = `https://${domain}`;
    const token = await fetch(`${origin}/oauth/token`, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: this.configuration.AUTH0_CLIENT_ID,
        client_secret: this.configuration.AUTH0_CLIENT_SECRET,
        audience: `${origin}/api/v2/`,
        scope: method === 'GET' ? 'read:users' : 'delete:users',
      }),
    });
    if (!token.ok) throw new Error('Identity service unavailable');
    const access = tokenSchema.parse(await token.json());
    return await fetch(`${origin}/api/v2/users/${encodeURIComponent(owner)}`, {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${access.access_token}` },
    });
  }
  async profile(owner: string): Promise<IdentityProfile> {
    const response = await this.request(owner, 'GET');
    if (!response.ok) throw new Error('Identity export unavailable');
    const profile = identityProfileSchema.parse(await response.json());
    if (profile.user_id !== owner) throw new Error('Identity mismatch');
    return profile;
  }
  async delete(owner: string): Promise<void> {
    const response = await this.request(owner, 'DELETE');
    if (!response.ok && response.status !== 404) throw new Error('Identity cleanup requires retry');
  }
}
export async function accountConnections(
  oauth: OAuthHelpers,
  owner: string,
): Promise<AccountConnection[]> {
  const connections: AccountConnection[] = [];
  let cursor: string | undefined;
  do {
    const page = await oauth.listUserGrants(
      owner,
      typeof cursor === 'string' && cursor !== '' ? { cursor } : {},
    );
    for (const grant of page.items) {
      if (grant.userId !== owner) throw new Error('Connection owner mismatch');
      connections.push(
        connectionSchema.parse({
          id: grant.id,
          clientId: grant.clientId,
          scopes: grant.scope,
          createdAt: grant.createdAt,
          ...(grant.expiresAt === undefined ? {} : { expiresAt: grant.expiresAt }),
        }),
      );
    }
    cursor = page.cursor;
  } while (typeof cursor === 'string' && cursor !== '');
  return connections;
}
