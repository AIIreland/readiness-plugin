import { afterEach, describe, expect, it } from 'vitest';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { OpenAISettingsReadResultSchema } from '@openai/mcp-extensions/server';
import { z } from 'zod';
import { Assessments, performDeletion } from '@ai-ireland/application';
import { createMcpServer, D1AssessmentStore } from '@ai-ireland/adapters';
import { DEFAULT_PREFERENCES } from '@ai-ireland/contracts';
import { publicHandler } from '../../apps/worker/src/index';
import { sqliteDatabase } from '../persistence';
import { environment, id } from '../fixtures';

const close: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of close.splice(0)) cleanup();
});
const owner = {
  userId: 'owner',
  scopes: ['assessments:read', 'assessments:write', 'account:delete'],
};
function setup() {
  const { db, sqlite } = sqliteDatabase();
  close.push(() => {
    sqlite.close();
  });
  const store = new D1AssessmentStore(db);
  const service = new Assessments({
    identity: (owner) => Promise.resolve({ user_id: owner }),
    connections: () => Promise.resolve([]),
    cleanup: (job) =>
      performDeletion(
        { store, deleteIdentity: () => Promise.resolve(), revokeAccount: () => Promise.resolve() },
        job,
      ),
    store,
    id: () => id,
    now: () => new Date(),
  });
  return { service, store, sqlite };
}
async function rpc(
  handler: ReturnType<typeof createMcpHandler>,
  method: string,
  params: Record<string, unknown> = {},
) {
  const response = await handler.fetch(
    new Request('https://ai.example.com/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
  );
  const text = await response.text();
  const json = text.startsWith('event:')
    ? (text
        .split('\n')
        .find((line) => line.startsWith('data: '))
        ?.slice(6) ?? '{}')
    : text;
  const parsed: unknown = JSON.parse(json);
  return z
    .object({ result: z.record(z.string(), z.unknown()).optional(), error: z.unknown().optional() })
    .parse(parsed);
}
describe('native plugin settings', () => {
  it('reads defaults without writing and updates only specified fields, isolated by owner', async () => {
    const { service, sqlite } = setup();
    expect(await service.preferences(owner)).toEqual(DEFAULT_PREFERENCES);
    expect(sqlite.prepare('SELECT * FROM account_preferences').all()).toEqual([]);
    expect(await service.updatePreferences(owner, { preferredTrack: 'company' })).toEqual({
      preferredTrack: 'company',
      includeConfidence: true,
    });
    expect(await service.updatePreferences(owner, { includeConfidence: false })).toEqual({
      preferredTrack: 'company',
      includeConfidence: false,
    });
    await service.updatePreferences(owner, { includeConfidence: true });
    await service.updatePreferences(
      { ...owner, userId: 'other' },
      { preferredTrack: 'personal', includeConfidence: false },
    );
    expect(await service.preferences(owner)).toEqual({
      preferredTrack: 'company',
      includeConfidence: true,
    });
    expect(sqlite.prepare('SELECT * FROM assessments').all()).toEqual([]);
  });
  it('rejects missing identity/scopes, empty or unknown patches and stale writes during and after deletion', async () => {
    const { service, store, sqlite } = setup();
    await expect(service.preferences(null)).rejects.toThrow('unauthorized');
    await expect(service.updatePreferences(null, { preferredTrack: 'personal' })).rejects.toThrow(
      'unauthorized',
    );
    await expect(service.preferences({ ...owner, scopes: [] })).rejects.toThrow('forbidden');
    await expect(
      service.updatePreferences(
        { ...owner, scopes: ['assessments:read'] },
        { includeConfidence: false },
      ),
    ).rejects.toThrow('forbidden');
    await expect(service.updatePreferences(owner, {})).rejects.toThrow();
    await service.updatePreferences(owner, { preferredTrack: 'personal' });
    await store.updatePreferences('other', { preferredTrack: 'company' });
    const job = await store.deleteAccount('owner');
    expect(sqlite.prepare('SELECT owner FROM account_preferences').all()).toEqual([
      { owner: 'other' },
    ]);
    await expect(store.preferences('owner', 0)).rejects.toThrow('unauthorized');
    await expect(store.updatePreferences('owner', { includeConfidence: false }, 0)).rejects.toThrow(
      'unauthorized',
    );
    await store.completeDeletion(job);
    await expect(
      store.updatePreferences('owner', { preferredTrack: 'company' }, 0),
    ).rejects.toThrow('unauthorized');
    await expect(service.preferences(owner)).rejects.toThrow('unauthorized');
    expect(await service.preferences({ ...owner, accountVersion: 1 })).toEqual(DEFAULT_PREFERENCES);
    await service.updatePreferences({ ...owner, accountVersion: 1 }, { includeConfidence: false });
    expect(await store.preferences('owner', 1)).toEqual({
      preferredTrack: 'ask',
      includeConfidence: false,
    });
  });
  it('advertises native settings, returns valid layout and effective values, and challenges anonymous use', async () => {
    const { service } = setup();
    const handler = (principal = owner) =>
      createMcpHandler(() =>
        createMcpServer({
          html: '',
          origin: 'https://ai.example.com',
          uiOrigin: 'https://widget.ai.example.com',
          principal,
          assessments: service,
        }),
      );
    const connected = handler();
    const init = await rpc(connected, 'initialize', {
      protocolVersion: '2025-11-25',
      clientInfo: { name: 'test', version: '1' },
      capabilities: {},
    });
    expect(init.result?.capabilities).toMatchObject({
      extensions: {
        'openai/settings': { readTool: 'get_preferences', updateTool: 'update_preferences' },
      },
      experimental: {
        'openai/settings': { readTool: 'get_preferences', updateTool: 'update_preferences' },
      },
    });
    const read = await rpc(connected, 'tools/call', { name: 'get_preferences', arguments: {} });
    const settings = OpenAISettingsReadResultSchema.parse(read.result?.structuredContent);
    expect(settings.values).toEqual(DEFAULT_PREFERENCES);
    expect(settings.schema.properties?.preferredTrack).toMatchObject({
      title: 'Preferred assessment',
    });
    const updated = await rpc(connected, 'tools/call', {
      name: 'update_preferences',
      arguments: { set: { includeConfidence: false } },
    });
    expect(updated.result?.structuredContent).toEqual({
      values: { preferredTrack: 'ask', includeConfidence: false },
    });
    for (const set of [{}, { saveAnswers: true }, { includeConfidence: 'yes' }]) {
      const invalid = await rpc(connected, 'tools/call', {
        name: 'update_preferences',
        arguments: { set },
      });
      expect(invalid.error ?? invalid.result?.isError).toBeTruthy();
    }
    const anonymous = createMcpHandler(() =>
      createMcpServer({
        html: '',
        origin: 'https://ai.example.com',
        uiOrigin: 'https://widget.ai.example.com',
        principal: null,
        assessments: service,
      }),
    );
    const denied = await rpc(anonymous, 'tools/call', { name: 'get_preferences', arguments: {} });
    expect(denied.result?.isError).toBe(true);
    expect(JSON.stringify(denied.result?._meta)).toContain('assessments:read');
    const deniedUpdate = await rpc(anonymous, 'tools/call', {
      name: 'update_preferences',
      arguments: { set: { includeConfidence: false } },
    });
    expect(JSON.stringify(deniedUpdate.result?._meta)).toContain('assessments:write');
  });
  it('serves original thumbnail images without user content or broadening the embedded CSP', async () => {
    for (const track of ['personal', 'company']) {
      const response = await publicHandler(
        new Request(`https://ai.example.com/artwork/${track}-readiness.webp`),
        environment(),
      );
      expect(response.headers.get('Content-Type')).toBe('image/webp');
      expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(30_000);
    }
    expect(
      (await publicHandler(new Request('https://ai.example.com/artwork/other.webp'), environment()))
        .status,
    ).toBe(404);
    expect(
      (
        await publicHandler(
          new Request('https://ai.example.com/artwork/personal-readiness.webp', { method: 'POST' }),
          environment(),
        )
      ).status,
    ).toBe(404);
  });
});
