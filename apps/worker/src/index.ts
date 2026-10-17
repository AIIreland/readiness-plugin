import type {
  D1Database,
  KVNamespace,
  ExecutionContext,
  AnalyticsEngineDataset,
  ScheduledController,
} from '@cloudflare/workers-types';
import OAuthProvider, { getOAuthApi, OAuthError } from '@cloudflare/workers-oauth-provider';
import type {
  OAuthHelpers,
  TokenExchangeCallbackOptions,
} from '@cloudflare/workers-oauth-provider';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { ClientReport, MetricEvent } from '@ai-ireland/contracts';
import {
  assessmentSchema,
  CLIENT_BUILD,
  PRIVACY_ANSWERS,
  PRIVACY_SOURCES,
  accountDeletionSchema,
  eventSchema,
  trackSchema,
  personalizationSchema,
} from '@ai-ireland/contracts';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import { Assessments, AccessError } from '@ai-ireland/application';
import type { Principal } from '@ai-ireland/application';
import {
  authRoutes,
  AccountIdentity,
  accountConnections,
  createMcpServer,
  describeClient,
  D1AssessmentStore,
} from '@ai-ireland/adapters';
import { choiceArtwork, widgetHtml, widgetStyles } from './ui.generated';
import { accountPage, cookie, page, publicPage, recordPage, websiteLogin } from './website';

export interface Env {
  ASSETS?: { fetch(url: string, init: { method: string }): Promise<Response> } | undefined;
  METRICS?: AnalyticsEngineDataset;
  DB: D1Database;
  OAUTH_KV: KVNamespace;
  OAUTH_PROVIDER: OAuthHelpers;
  OPENAI_DOMAIN_CHALLENGE: string;
  PUBLIC_ORIGIN: string;
  UI_ORIGIN: string;
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  SUPPORT_EMAIL: string;
}
export async function revokeAccount(
  oauth: OAuthHelpers,
  owner: string,
  beforeVersion = 1,
): Promise<void> {
  let cursor: string | undefined;
  do {
    const result = await oauth.listUserGrants(owner, cursor ? { cursor } : {});
    for (const grant of result.items) {
      const { accountVersion } = z
        .object({ accountVersion: z.number().int().nonnegative().default(0) })
        .parse(grant.metadata);
      if (accountVersion < beforeVersion) await oauth.revokeGrant(grant.id, owner);
    }
    cursor = result.cursor;
  } while (cursor);
}
export function recordMetric(env: Env, event: MetricEvent): void {
  env.METRICS?.writeDataPoint({
    blobs: [event.event, event.track, event.dimension ?? '', event.duration ?? ''],
    doubles: [event.confidenceDelta ?? 0, event.useful === true ? 1 : 0],
  });
}
export function recordClientMetric(env: Env, report: ClientReport): void {
  env.METRICS?.writeDataPoint({
    blobs: [
      'client_context',
      report.policy.platform,
      report.policy.layout,
      report.policy.input,
      report.policy.motion,
      report.environment.displayMode ?? 'unknown',
      report.environment.build === CLIENT_BUILD ? 'current' : 'other_or_unknown',
    ],
    doubles: [
      Number(report.environment.capabilities?.serverTools === true),
      Number(report.environment.capabilities?.updateModelContext === true),
      Number(report.environment.capabilities?.message === true),
      Number(report.environment.availableDisplayModes?.includes('fullscreen') === true),
    ],
  });
}
function publicClient(request: Request, env: Env): void {
  const header = request.headers.get('X-AI-Ireland-Client');
  if (!header || header.length > 4096) return;
  try {
    const value: unknown = JSON.parse(header);
    recordClientMetric(env, describeClient(value));
  } catch {
    // Missing, malformed or unavailable diagnostics cannot block guest tools.
  }
}
export function services(env: Env): Assessments {
  return new Assessments({
    store: new D1AssessmentStore(env.DB),
    now: () => new Date(),
    id: () => crypto.randomUUID(),
    identity: (owner) => new AccountIdentity(env).profile(owner),
    deleteIdentity: (owner) => new AccountIdentity(env).delete(owner),
    connections: (owner) => accountConnections(env.OAUTH_PROVIDER, owner),
    revokeAccount: (owner, beforeVersion) =>
      revokeAccount(env.OAUTH_PROVIDER, owner, beforeVersion),
  });
}
export function mcp(request: Request, env: Env, principal: Principal | null): Promise<Response> {
  const handler = createMcpHandler(() =>
    createMcpServer({
      html: widgetHtml,
      nativeStateSecret: env.SESSION_SECRET,
      origin: env.PUBLIC_ORIGIN,
      uiOrigin: env.UI_ORIGIN,
      principal,
      assessments: services(env),
      recordClient: (report) => {
        recordClientMetric(env, report);
      },
      recordEvent: (event) => {
        recordMetric(env, event);
      },
    }),
  );
  return handler.fetch(request);
}
const principalSchema = z.object({
  userId: z.string().min(1),
  accountVersion: z.number().int().nonnegative().default(0),
});
const authSchema = z.object({ scope: z.array(z.string()) });
export async function protectedHandler(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const props = principalSchema.parse(ctx.props);
  const auth = authSchema.parse(Reflect.get(ctx, 'auth'));
  const principal = { ...props, scopes: auth.scope };
  if (new URL(request.url).pathname === '/mcp') return mcp(request, env, principal);
  const path = new URL(request.url).pathname;
  const assessments = services(env);
  if (request.method === 'POST' && request.headers.get('Origin') !== env.PUBLIC_ORIGIN)
    return new Response('Request origin not allowed', { status: 403 });
  try {
    if (path === '/account' && request.method === 'GET')
      return accountPage(await assessments.list(principal));
    if (path === '/account/export' && request.method === 'GET')
      return new Response(JSON.stringify(await assessments.exportAccount(principal), null, 2), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="ai-ireland-data.json"',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
        },
      });
    if (path === '/account/logout' && request.method === 'POST')
      return new Response(null, {
        status: 303,
        headers: {
          Location: '/',
          'Set-Cookie': '__Host-session=; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
        },
      });
    if (path === '/account/delete' && request.method === 'POST') {
      const form = await request.formData();
      if (!accountDeletionSchema.safeParse({ confirmation: form.get('confirm') }).success)
        return new Response('Confirm deletion first.', { status: 400 });
      const result = await assessments.deleteAccount(principal);
      const response = page(
        result.status === 'complete' ? 'Account deleted' : 'Deletion in progress',
        result.status === 'complete'
          ? '<h1>Your AI Ireland account has been deleted</h1><p>Your saved assessments, preferences and sign-in profile have been removed, and connected access has been revoked.</p><p>A minimal security record and recovery copies have limited retention. <a href="/privacy">Read the deletion details</a>.</p>'
          : '<h1>Account deletion is in progress</h1><p>Your live saved assessments and preferences have been removed and existing sessions are invalid. Provider cleanup is pending and will be retried automatically. Contact support if you need an update.</p>',
      );
      response.headers.set(
        'Set-Cookie',
        '__Host-session=; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
      );
      return response;
    }
    const match = /^\/account\/assessment\/([a-f\d-]+)(\/delete)?$/.exec(path);
    const id = z.uuid().safeParse(match?.[1]);
    if (id.success) {
      if (match?.[2] && request.method === 'POST') {
        await assessments.delete(principal, id.data);
        return Response.redirect(`${env.PUBLIC_ORIGIN}/account`, 303);
      }
      if (!match?.[2] && request.method === 'GET')
        return recordPage(await assessments.get(principal, id.data));
    }
    return new Response('Not found', { status: 404 });
  } catch (error) {
    if (error instanceof AccessError)
      return new Response('Assessment unavailable.', {
        status: error.code === 'not_found' ? 404 : 403,
      });
    throw error;
  }
}
export async function publicHandler(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === '/.well-known/openai-apps-challenge')
    return new Response(env.OPENAI_DOMAIN_CHALLENGE || 'Not configured', {
      status: env.OPENAI_DOMAIN_CHALLENGE ? 200 : 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  const artwork = /^\/artwork\/(personal|company)-readiness\.webp$/.exec(url.pathname);
  const artTrack = trackSchema.safeParse(artwork?.[1]);
  if (artTrack.success && request.method === 'GET')
    return new Response(
      Uint8Array.from(atob(choiceArtwork[artTrack.data]), (character) => character.charCodeAt(0)),
      {
        headers: {
          'Content-Type': 'image/webp',
          'Cache-Control': 'public, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
        },
      },
    );
  if (url.pathname === '/health') return Response.json({ status: 'ok', version: '0.1.0' });
  if (url.pathname === '/preview' && request.method === 'GET')
    return new Response(widgetHtml, {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  if (url.pathname === '/mcp') return mcp(request, env, null);
  if (url.pathname.startsWith('/public/tools/') && request.method === 'POST') {
    if (request.headers.get('Origin') && request.headers.get('Origin') !== env.PUBLIC_ORIGIN)
      return new Response('Request origin not allowed', { status: 403 });
    publicClient(request, env);
    const input: unknown = await request.json();
    if (url.pathname === '/public/tools/get_privacy_information') {
      z.strictObject({}).parse(input);
      return Response.json({
        view: {
          screen: 'privacy',
          accountUrl: `${env.PUBLIC_ORIGIN}/account`,
          privacyUrl: `${env.PUBLIC_ORIGIN}/privacy`,
          supportUrl: `${env.PUBLIC_ORIGIN}/support`,
        },
        answers: PRIVACY_ANSWERS,
        sources: PRIVACY_SOURCES,
      });
    }
    if (url.pathname === '/public/tools/record_event') {
      const event = eventSchema.parse(input);
      recordMetric(env, event);
      return Response.json({ accepted: true });
    }
    if (url.pathname === '/public/tools/get_assessment')
      return Response.json(
        (() => {
          const { track, context } = z
            .strictObject({ track: trackSchema, context: personalizationSchema.optional() })
            .parse(input);
          return questionnaire(track, context);
        })(),
      );
    if (url.pathname === '/public/tools/evaluate_assessment')
      return Response.json(
        evaluate(z.strictObject({ assessment: assessmentSchema }).parse(input).assessment),
      );
    return new Response('Use the connected app to save assessments.', { status: 401 });
  }
  const auth = await authRoutes(
    request,
    env,
    (owner) => services(env).connectionVersion(owner),
    widgetStyles,
  );
  if (auth) return auth;
  if (['/account/login', '/account/callback'].includes(url.pathname) && request.method === 'GET')
    return websiteLogin(request, {
      origin: env.PUBLIC_ORIGIN,
      secret: env.SESSION_SECRET,
      oauth: env.OAUTH_PROVIDER,
      clients: env.OAUTH_KV,
    });
  if (url.pathname.startsWith('/account'))
    return page(
      'Connect account',
      '<h1>Save your progress</h1><p>Connect your account to revisit full answers, results, and action plans.</p><p><a href="/account/login">Connect my account</a></p>',
    );
  const publicResponse = publicPage(url.pathname, env.SUPPORT_EMAIL, url.search);
  if (publicResponse) return publicResponse;
  if (env.ASSETS && ['GET', 'HEAD'].includes(request.method)) {
    const response = await env.ASSETS.fetch(request.url, { method: request.method });
    const headers = new Headers(response.headers);
    headers.set(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self' https: data:; media-src https:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, { status: response.status, headers });
  }
  return new Response('Not found', { status: 404 });
}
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
export function provider(env: Env) {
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
export async function boundedRequest(request: Request): Promise<Request | Response> {
  if (Number(request.headers.get('Content-Length') ?? 0) > 32768)
    return new Response('Request too large', { status: 413 });
  if (!request.body) return request;
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 32768) {
      await reader.cancel();
      return new Response('Request too large', { status: 413 });
    }
    chunks.push(value);
  }
  return new Request(request, { body: new Blob(chunks) });
}
export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await cleanupDeletions(env);
  },
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const { oauth, helpers } = provider(env);
      env = { ...env, OAUTH_PROVIDER: helpers };
      const url = new URL(request.url);
      if (url.origin !== env.PUBLIC_ORIGIN)
        return new Response('Host not allowed', { status: 403 });
      if (
        url.pathname === '/mcp' &&
        request.headers.has('Origin') &&
        ![env.PUBLIC_ORIGIN, 'https://chatgpt.com', 'https://chat.openai.com'].includes(
          request.headers.get('Origin') ?? '',
        )
      )
        return new Response('Origin not allowed', { status: 403 });
      const bounded = await boundedRequest(request);
      if (bounded instanceof Response) return bounded;
      request = bounded;
      if (url.pathname === '/mcp' && !request.headers.has('Authorization'))
        return await mcp(request, env, null);
      const token = cookie(request, '__Host-session');
      if (
        url.pathname.startsWith('/account') &&
        token &&
        !['/account/login', '/account/callback'].includes(url.pathname)
      ) {
        const headers = new Headers(request.headers);
        headers.set('Authorization', `Bearer ${token}`);
        request = new Request(request, { headers });
      }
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
