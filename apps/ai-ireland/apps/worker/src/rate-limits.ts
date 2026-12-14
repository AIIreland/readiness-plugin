import type { RateLimit } from '@cloudflare/workers-types';
import type { Env } from './environment';

function limiter(path: string, env: Env): RateLimit | undefined {
  if (path === '/mcp' || path.startsWith('/public/tools/')) return env.ASSESSMENT_RATE_LIMIT;
  if (
    path === '/authorize' ||
    ['/oauth/', '/auth/', '/account', '/guest/'].some((prefix) => path.startsWith(prefix))
  )
    return env.ACCOUNT_RATE_LIMIT;
  return undefined;
}

export async function rateLimited(request: Request, env: Env): Promise<Response | null> {
  const binding = limiter(new URL(request.url).pathname, env);
  if (!binding) return null;
  // Cloudflare supplies this header. Never accept caller-controlled forwarded headers.
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip === null || ip === '' || env.SESSION_SECRET.length < 32)
    return new Response('Service temporarily unavailable. Please try again.', { status: 503 });
  const encoder = new TextEncoder();
  const secret = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', secret, encoder.encode(ip));
  const key = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
  const { success } = await binding.limit({ key });
  if (success) return null;
  return Response.json(
    { error: 'rate_limited', message: 'Too many requests. Please try again in one minute.' },
    { status: 429, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' } },
  );
}
