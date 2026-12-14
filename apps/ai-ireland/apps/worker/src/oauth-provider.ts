import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { AccessError } from '@ai-ireland/application';
import type { TokenExchangeCallbackOptions } from '@cloudflare/workers-oauth-provider';
import OAuthProvider, { OAuthError, getOAuthApi } from '@cloudflare/workers-oauth-provider';
import { principalSchema, protectedHandler } from './account-routes';
import type { Env } from './environment';
import { publicHandler } from './public-routes';
import { services } from './services';
export async function validateTokenExchange(
  options: TokenExchangeCallbackOptions<Env>,
): Promise<void> {
  const props = principalSchema.parse(options.props);
  if (props.userId !== options.userId)
    throw new OAuthError('invalid_grant', {
      description: 'Account connection is no longer valid.',
    });
  try {
    await services(options.env).assertActive({ ...props, scopes: [] });
  } catch (error) {
    if (error instanceof AccessError)
      throw new OAuthError('invalid_grant', {
        description: 'Account connection is no longer valid.',
      });
    throw error;
  }
}
export function provider(env: Env): { oauth: OAuthProvider<Env>; helpers: OAuthHelpers } {
  const options = {
    apiRoute: ['/mcp', '/account'],
    apiHandler: { fetch: protectedHandler },
    defaultHandler: { fetch: publicHandler },
    authorizeEndpoint: '/authorize',
    tokenEndpoint: '/oauth/token',
    clientRegistrationEndpoint: '/oauth/register',
    scopesSupported: [
      'assessments:read',
      'assessments:write',
      'account:export',
      'account:delete',
      'offline_access',
    ],
    requiredScopes: [],
    accessTokenTTL: 3600,
    refreshTokenTTL: 2592000,
    resourceMetadata: { resource: env.PUBLIC_ORIGIN, authorization_servers: [env.PUBLIC_ORIGIN] },
    clientIdMetadataDocumentEnabled: true,
    tokenExchangeCallback: validateTokenExchange,
  };
  return { oauth: new OAuthProvider<Env>(options), helpers: getOAuthApi(options, env) };
}
