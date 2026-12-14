import { guestRoute } from './guest-routes';
import { authRoutes } from '@ai-ireland/adapters';
import {
  PRIVACY_ANSWERS,
  PRIVACY_SOURCES,
  assessmentSchema,
  eventSchema,
  trackSchema,
  toolContracts,
} from '@ai-ireland/contracts';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import { z } from 'zod';
import type { Env } from './environment';
import { mcp } from './mcp-handler';
import { publicClient, recordMetric } from './metrics';
import { services } from './services';
import { choiceArtwork, marketingArtwork, widgetHtml, widgetStyles } from './ui.generated';
import { page, publicPage, websiteLogin } from './website';
export async function publicHandler(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const staticResponse = publicAsset(request, env, url);
  if (staticResponse) return staticResponse;
  if (url.pathname === '/mcp') return await mcp(request, env, null);
  if (url.pathname.startsWith('/public/tools/') && request.method === 'POST')
    return await publicTool(request, env, url);
  const auth = await authRoutes(
    request,
    env,
    (owner) => services(env).connectionVersion(owner),
    widgetStyles,
  );
  if (auth) return auth;
  if (['/account/login', '/account/callback'].includes(url.pathname) && request.method === 'GET')
    return await websiteLogin(request, {
      origin: env.PUBLIC_ORIGIN,
      secret: env.SESSION_SECRET,
      oauth: env.OAUTH_PROVIDER,
      clients: env.OAUTH_KV,
    });
  if (url.pathname === '/account/save' || url.pathname.startsWith('/guest/'))
    return await guestRoute(request, env);
  if (url.pathname.startsWith('/account'))
    return page(
      'Connect account',
      '<h1>Save your progress</h1><p>Connect your account to revisit full answers, results, and action plans.</p><p><a class="account-cta" href="/account/login">Connect my account</a></p>',
    );
  const publicResponse = publicPage(
    url.pathname,
    env.SUPPORT_EMAIL,
    url.search,
    env.PUBLISHER_NAME ?? '',
  );
  if (publicResponse) return publicResponse;
  const asset = await assetResponse(request, env);
  if (asset) return asset;
  return new Response('Not found', { status: 404 });
}

async function publicTool(request: Request, env: Env, url: URL): Promise<Response> {
  if (
    typeof request.headers.get('Origin') === 'string' &&
    request.headers.get('Origin') !== '' &&
    request.headers.get('Origin') !== env.PUBLIC_ORIGIN
  )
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
        const { track, context, rubricVersion } = toolContracts.get_assessment.input.parse(input);
        return questionnaire(track, context, rubricVersion);
      })(),
    );
  if (url.pathname === '/public/tools/evaluate_assessment')
    return Response.json(
      evaluate(z.strictObject({ assessment: assessmentSchema }).parse(input).assessment),
    );
  return new Response('Use the connected app to save assessments.', { status: 401 });
}

async function assetResponse(request: Request, env: Env): Promise<Response | null> {
  if (env.ASSETS && ['GET', 'HEAD'].includes(request.method)) {
    const response = await env.ASSETS.fetch(request.url, { method: request.method });
    const headers = new Headers(response.headers);
    if (
      response.status === 200 &&
      Object.values(marketingArtwork).includes(new URL(request.url).pathname)
    )
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self' https: data:; media-src https:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, { status: response.status, headers });
  }

  return null;
}

function publicAsset(request: Request, env: Env, url: URL): Response | null {
  if (url.pathname === '/.well-known/openai-apps-challenge') {
    const challenge = z.string().min(1).safeParse(env.OPENAI_DOMAIN_CHALLENGE);
    return new Response(challenge.success ? challenge.data : 'Not configured', {
      status: challenge.success ? 200 : 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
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

  return null;
}
