import {
  AuthorizationError,
  CimdFetchError,
  authorizationErrorRedirect,
} from '@cloudflare/workers-oauth-provider';
import type { ConsentDescription, OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';

export interface AuthEnv {
  OAUTH_PROVIDER: OAuthHelpers;
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
  PUBLIC_ORIGIN: string;
}
const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${String(char.charCodeAt(0))};`);
export function consentPage(details: ConsentDescription, handle: string, styles = ''): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" type="image/png" href="/brand/ai-ireland.png"><title>Connect AI Ireland</title><style>${styles}</style></head><body class="account-site"><div class="account-shell"><main class="account-consent"><a class="account-brand" href="/"><img class="account-logo" src="/brand/ai-ireland.png" alt="AI Ireland" width="480" height="466"></a><section class="account-panel"><p class="account-kicker">Account connection</p><h1>Connect ${escape(details.clientName)} to AI Ireland?</h1><p>${typeof details.clientDomain === 'string' && details.clientDomain !== '' ? `Published by ${escape(details.clientDomain)}.` : 'This client’s name is self-declared.'}</p><p>Access returns to <strong>${escape(details.redirectHost)}</strong>.</p>${details.redirectIsLoopback ? '<p>Continue only if you just started signing in from an app on this computer.</p>' : ''}<p>Requested permissions</p><ul class="permission-list">${details.scope.map((scope) => `<li>${escape(scope)}</li>`).join('')}</ul><p>Connecting does not save your answers. Save only when you choose to.</p><form method="post" class="actions"><input type="hidden" name="handle" value="${escape(handle)}"><button name="decision" value="approve">Allow and sign in</button><button class="secondary" name="decision" value="deny">Deny</button></form></section></main></div></body></html>`;
}
const authConfigurationSchema = z.object({
  AUTH0_DOMAIN: z.string().min(1),
  AUTH0_CLIENT_ID: z.string().min(1),
  AUTH0_CLIENT_SECRET: z.string().min(1),
});
const upstreamSchema = z.strictObject({ verifier: z.string(), nonce: z.string() });
const tokenSchema = z.object({ id_token: z.string() });
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
function jwks(domain: string) {
  let keys = jwksCache.get(domain);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));
    jwksCache.set(domain, keys);
  }
  return keys;
}
export async function authRoutes(
  request: Request,
  env: AuthEnv,
  connectionVersion: (owner: string) => Promise<number>,
  styles = '',
): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (path !== '/authorize' && path !== '/auth/callback') return null;
  if (!authConfigurationSchema.safeParse(env).success)
    return new Response('Account connection is not configured.', { status: 503 });
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (path === '/authorize' && request.method === 'GET')
      return await showConsent(request, oauth, styles);
    if (path === '/authorize' && request.method === 'POST')
      return await submitConsent(request, env);
    if (path !== '/auth/callback' || request.method !== 'GET')
      return new Response('Method not allowed', { status: 405 });
    return await finishConsent(request, env, connectionVersion);
  } catch (error) {
    return authorizationFailure(error);
  }
}

async function showConsent(
  request: Request,
  oauth: OAuthHelpers,
  styles: string,
): Promise<Response> {
  const original = await oauth.parseAuthRequest(request);
  const details = await oauth.describeConsent(original);
  const consent = await oauth.beginConsent(original);
  consent.headers.set('Content-Type', 'text/html; charset=utf-8');
  return new Response(consentPage(details, consent.handle, styles), {
    headers: consent.headers,
  });
}
async function submitConsent(request: Request, env: AuthEnv): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  const form = await request.formData();
  const handle = z.string().parse(form.get('handle'));
  if (form.get('decision') !== 'approve') {
    const denied = await oauth.denyConsent(request, handle);
    return new Response(null, { status: 302, headers: denied.headers });
  }
  const approved = await oauth.approveConsent(request, handle);
  const verifier = crypto.randomUUID() + crypto.randomUUID();
  const nonce = crypto.randomUUID();
  const transaction = await oauth.beginUpstream(approved.request, {
    data: { verifier, nonce },
    headers: approved.headers,
  });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const url = new URL(`https://${env.AUTH0_DOMAIN}/authorize`);
  url.search = new URLSearchParams({
    client_id: env.AUTH0_CLIENT_ID,
    redirect_uri: `${env.PUBLIC_ORIGIN}/auth/callback`,
    response_type: 'code',
    scope: 'openid',
    state: transaction.state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  transaction.headers.set('Location', url.href);
  return new Response(null, { status: 302, headers: transaction.headers });
}
async function finishConsent(
  request: Request,
  env: AuthEnv,
  connectionVersion: (owner: string) => Promise<number>,
): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  const transaction = await oauth.finishUpstream(request);
  const url = new URL(request.url);
  if (url.searchParams.has('error')) {
    transaction.headers.set(
      'Location',
      authorizationErrorRedirect(transaction.request, 'access_denied'),
    );
    return new Response(null, { status: 302, headers: transaction.headers });
  }
  const data = upstreamSchema.parse(transaction.data);
  const code = url.searchParams.get('code');
  if (!(typeof code === 'string' && code !== ''))
    return new Response('Missing authorization code.', { status: 400 });
  const tokens = await fetch(`https://${env.AUTH0_DOMAIN}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code,
      client_id: env.AUTH0_CLIENT_ID,
      client_secret: env.AUTH0_CLIENT_SECRET,
      redirect_uri: `${env.PUBLIC_ORIGIN}/auth/callback`,
      code_verifier: data.verifier,
    }),
  });
  if (!tokens.ok)
    return new Response('Sign-in is temporarily unavailable. Please start again.', {
      status: 502,
    });
  const token = tokenSchema.parse(await tokens.json());
  const { payload } = await jwtVerify(token.id_token, jwks(env.AUTH0_DOMAIN), {
    issuer: `https://${env.AUTH0_DOMAIN}/`,
    audience: env.AUTH0_CLIENT_ID,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
  });
  if (payload.nonce !== data.nonce || !(typeof payload.sub === 'string' && payload.sub !== ''))
    return new Response('Sign-in could not be verified.', { status: 400 });
  const accountVersion = await connectionVersion(payload.sub);
  const completed = await oauth.completeAuthorization({
    request: transaction.request,
    userId: payload.sub,
    metadata: { accountVersion },
    scope: transaction.request.scope,
    props: { userId: payload.sub, accountVersion },
  });
  transaction.headers.set('Location', completed.redirectTo);
  return new Response(null, { status: 302, headers: transaction.headers });
}

function authorizationFailure(error: unknown): Response {
  if (
    error instanceof AuthorizationError &&
    typeof error.redirectTo === 'string' &&
    error.redirectTo !== ''
  )
    return Response.redirect(error.redirectTo, 302);
  if (
    error instanceof AuthorizationError ||
    error instanceof CimdFetchError ||
    error instanceof z.ZodError
  )
    return new Response('This connection could not be verified. Please start again.', {
      status: 400,
    });
  throw error;
}
