import { guestKeySchema, saveInputSchema, toolContracts } from '@ai-ireland/contracts';
import { AccessError } from '@ai-ireland/application';
import type { Env } from './environment';
import { guestServices } from './services';
export async function guestRoute(request: Request, env: Env): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  const key = guestKeySchema.safeParse(request.headers.get('X-AI-Ireland-Guest-Key'));
  if (!key.success)
    return new Response('Sign in or use your guest recovery key.', { status: 401, headers });
  if (request.headers.get('Origin') !== env.PUBLIC_ORIGIN)
    return new Response('Origin not allowed', { status: 403, headers });
  if (request.method !== 'POST')
    return new Response('Method not allowed', { status: 405, headers });
  const path = new URL(request.url).pathname;
  const guests = guestServices(env);
  try {
    if (path === '/account/save')
      return Response.json(
        await guests.save(key.data, saveInputSchema.parse(await request.json())),
        { headers },
      );
    if (path === '/guest/export')
      return Response.json({ assessments: await guests.read(key.data) }, { headers });
    if (path === '/guest/delete') {
      toolContracts.delete_guest_assessments.input.parse(await request.json());
      await guests.delete(key.data);
      return Response.json({ deleted: true }, { headers });
    }
    return new Response('Not found', { status: 404, headers });
  } catch (error) {
    if (error instanceof AccessError)
      return new Response('Guest results unavailable.', {
        status: error.code === 'conflict' ? 409 : 403,
        headers,
      });
    throw error;
  }
}
