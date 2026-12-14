import { z } from 'zod';
const chunkSchema = z.discriminatedUnion('done', [
  z.object({ done: z.literal(true) }),
  z.object({ done: z.literal(false), value: z.instanceof(Uint8Array) }),
]);
export async function boundedRequest(request: Request): Promise<Request | Response> {
  if (Number(request.headers.get('Content-Length') ?? 0) > 32768)
    return new Response('Request too large', { status: 413 });
  if (!request.body) return request;
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const chunk: unknown = await reader.read();
    const parsed = chunkSchema.parse(chunk);
    if (parsed.done) break;
    const bytes = new Uint8Array(parsed.value);
    size += bytes.byteLength;
    if (size > 32768) {
      await reader.cancel();
      return new Response('Request too large', { status: 413 });
    }
    chunks.push(bytes);
  }
  return new Request(request, { body: new Blob(chunks) });
}
