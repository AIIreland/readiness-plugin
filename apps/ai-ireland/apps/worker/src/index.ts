import type { ExecutionContext, ScheduledController } from '@cloudflare/workers-types';
import { z } from 'zod';
import { cleanupDeletions } from './cleanup';
import type { Env } from './environment';
import { mcp } from './mcp-handler';
import { provider } from './oauth-provider';
import { publicHandler } from './public-routes';
import { boundedRequest } from './request-limits';
import { rateLimited } from './rate-limits';
import { cookie } from './website';
export { protectedHandler } from './account-routes';
export { AccountCleanup, cleanupDeletions, revokeAccount } from './cleanup';
export type { Env } from './environment';
export { mcp } from './mcp-handler';
export { recordClientMetric, recordMetric } from './metrics';
export { provider, validateTokenExchange } from './oauth-provider';
export { publicHandler } from './public-routes';
export { boundedRequest } from './request-limits';
export { services } from './services';
export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await cleanupDeletions(env);
  },
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const { oauth, helpers } = provider(env);
      env = { ...env, OAUTH_PROVIDER: helpers };
      const url = new URL(request.url);
      const rejected = validateOrigin(request, env, url);
      if (rejected) return rejected;
      const throttled = await rateLimited(request, env);
      if (throttled) return throttled;
      const bounded = await boundedRequest(request);
      if (bounded instanceof Response) return bounded;
      request = bounded;
      if (url.pathname === '/mcp' && !request.headers.has('Authorization'))
        return await mcp(request, env, null);
      request = accountRequest(request, url);
      // Login callbacks are public even if a previous session is still present.
      if (url.pathname === '/account/login' || url.pathname === '/account/callback')
        return await publicHandler(request, env);
      if (url.pathname.startsWith('/account') && !request.headers.has('Authorization'))
        return await publicHandler(request, env);
      const response = await oauth.fetch(request, env, ctx);
      if (url.pathname.startsWith('/account') && response.status === 401)
        return await publicHandler(request, env);
      return response;
    } catch (error) {
      if (error instanceof z.ZodError || error instanceof SyntaxError)
        return new Response(
          'Please check the supplied information. Avoid restricted information.',
          { status: 400 },
        );
      return new Response('Service temporarily unavailable. Please try again.', { status: 503 });
    }
  },
};

function validateOrigin(request: Request, env: Env, url: URL): Response | null {
  if (url.origin !== env.PUBLIC_ORIGIN) return new Response('Host not allowed', { status: 403 });
  if (
    url.pathname === '/mcp' &&
    request.headers.has('Origin') &&
    ![env.PUBLIC_ORIGIN, 'https://chatgpt.com', 'https://chat.openai.com'].includes(
      request.headers.get('Origin') ?? '',
    )
  )
    return new Response('Origin not allowed', { status: 403 });

  return null;
}
function accountRequest(request: Request, url: URL): Request {
  const token = cookie(request, '__Host-session');
  if (
    url.pathname.startsWith('/account') &&
    typeof token === 'string' &&
    token !== '' &&
    !['/account/login', '/account/callback'].includes(url.pathname)
  ) {
    const headers = new Headers(request.headers);
    headers.set('Authorization', `Bearer ${token}`);
    request = new Request(request, { headers });
  }

  return request;
}
