import type { Assessments, Principal } from '@ai-ireland/application';
import { AccessError } from '@ai-ireland/application';
import { accountDeletionSchema, saveInputSchema } from '@ai-ireland/contracts';
import type { ExecutionContext } from '@cloudflare/workers-types';
import { z } from 'zod';
import type { Env } from './environment';
import { mcp } from './mcp-handler';
import { services, guestServices } from './services';
import { accountPage, page, recordPage } from './website';
export const principalSchema = z.object({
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
  if (new URL(request.url).pathname === '/mcp') return await mcp(request, env, principal);
  const path = new URL(request.url).pathname;
  const assessments = services(env);
  if (invalidOrigin(request, env.PUBLIC_ORIGIN))
    return new Response('Request origin not allowed', { status: 403 });
  try {
    if (path === '/account/save' && request.method === 'POST')
      return Response.json(
        await assessments.complete(
          principal,
          saveInputSchema.parse(await request.json()),
          guestServices(env),
          request.headers.get('X-AI-Ireland-Guest-Key'),
        ),
        {
          headers: {
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'X-AI-Ireland-Account-Saved': 'true',
          },
        },
      );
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
    if (path === '/account/delete' && request.method === 'POST')
      return await deleteAccountResponse(request, assessments, principal);
    return await recordResponse(request, path, env, assessments, principal);
  } catch (error) {
    if (error instanceof AccessError)
      return new Response('Assessment unavailable.', {
        status: accessStatus(error),
      });
    throw error;
  }
}

async function deleteAccountResponse(
  request: Request,
  assessments: Assessments,
  principal: Principal,
): Promise<Response> {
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
async function recordResponse(
  request: Request,
  path: string,
  env: Env,
  assessments: Assessments,
  principal: Principal,
): Promise<Response> {
  const match = /^\/account\/assessment\/([a-f\d-]+)(\/delete)?$/.exec(path);
  const id = z.uuid().safeParse(match?.[1]);
  if (id.success) {
    if (typeof match?.[2] === 'string' && match[2] !== '' && request.method === 'POST') {
      await assessments.delete(principal, id.data);
      return Response.redirect(`${env.PUBLIC_ORIGIN}/account`, 303);
    }
    if (!(typeof match?.[2] === 'string' && match[2] !== '') && request.method === 'GET')
      return recordPage(await assessments.get(principal, id.data));
  }
  return new Response('Not found', { status: 404 });
}

function accessStatus(error: AccessError): number {
  if (error.code === 'not_found') return 404;
  return error.code === 'conflict' ? 409 : 403;
}

function invalidOrigin(request: Request, origin: string): boolean {
  return request.method === 'POST' && request.headers.get('Origin') !== origin;
}
