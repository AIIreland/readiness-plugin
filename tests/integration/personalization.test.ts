import { afterEach, describe, expect, it } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import type { ExecutionContext } from '@cloudflare/workers-types';
import { Assessments, performDeletion } from '@ai-ireland/application';
import { createMcpServer, D1AssessmentStore } from '@ai-ireland/adapters';
import { createMcpHandler } from '@modelcontextprotocol/server';
import {
  personalizationSchema,
  questionnaireSchema,
  resultSchema,
  viewSchema,
} from '@ai-ireland/contracts';
import { evaluate } from '@ai-ireland/domain';
import { z } from 'zod';
import worker from '../../apps/worker/src/index';
import { assessment, environment, id } from '../fixtures';
import { sqliteDatabase } from '../persistence';

const closers: (() => void)[] = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});
const context = personalizationSchema.parse({
  confirmed: true,
  role: 'Team lead',
  industry: 'Education',
  tools: ['ChatGPT'],
  goal: 'Improve public learning materials',
  workflow: 'writing',
  explanationStyle: 'simple',
});
function setup() {
  const { db, sqlite } = sqliteDatabase();
  closers.push(() => {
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
    now: () => new Date('2026-10-17T09:00:00Z'),
    id: () => id,
  });
  const principal = {
    userId: 'owner',
    scopes: ['assessments:read', 'assessments:write', 'account:delete'],
  };
  const handler = createMcpHandler(() =>
    createMcpServer({
      html: '',
      origin: 'https://ai.example.com',
      uiOrigin: 'https://widget.ai.example.com',
      principal: null,
      assessments: service,
    }),
  );
  async function call(name: string, args: Record<string, unknown>) {
    const response = await handler.fetch(
      new Request('https://ai.example.com/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json,text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      }),
    );
    const raw = await response.text();
    const parsed: unknown = JSON.parse(
      raw.startsWith('event:')
        ? (raw
            .split('\n')
            .find((line) => line.startsWith('data: '))
            ?.slice(6) ?? '{}')
        : raw,
    );
    return z
      .object({
        result: z.record(z.string(), z.unknown()).optional(),
        error: z.unknown().optional(),
      })
      .parse(parsed);
  }
  return { db, sqlite, store, service, principal, call };
}
describe('personalisation boundaries and persistence', () => {
  it('delivers matching contextual text, native fallback and illustrated data without saving', async () => {
    const { sqlite, call } = setup();
    const questionResponse = await call('get_assessment', { track: 'personal', context });
    const questions = questionnaireSchema.parse(questionResponse.result?.structuredContent);
    expect(questions.questions[0]?.title).toContain('drafting and editing');
    expect(JSON.stringify(questionResponse.result?.content)).toContain('Education');
    const input = { ...assessment(), context };
    const result = resultSchema.parse(
      (await call('evaluate_assessment', { assessment: input })).result?.structuredContent,
    );
    expect(result.exercise).toContain('Improve public learning materials');
    const view = viewSchema.parse({ assessment: input, questionnaire: questions, result });
    expect((await call('render_assessment', { view })).result?.structuredContent).toEqual({ view });
    expect((await call('assess_readiness', { context })).result?.structuredContent).toMatchObject({
      view: { screen: 'welcome', context },
    });
    const metric = await call('record_event', { event: 'answered', track: 'personal', context });
    expect(metric.error ?? metric.result?.isError).toBeTruthy();
    expect(sqlite.prepare('SELECT * FROM assessments').all()).toEqual([]);
    expect(sqlite.prepare('SELECT * FROM account_preferences').all()).toEqual([]);
    for (const bad of [
      { ...context, confirmed: false },
      { ...context, memories: 'whole history' },
      { ...context, email: 'person@example.test' },
    ]) {
      const invalid = await call('get_assessment', { track: 'personal', context: bad });
      expect(invalid.error ?? invalid.result?.isError).toBeTruthy();
    }
  });
  it('persists context only through an explicit authorized save and removes it with account deletion', async () => {
    const { service, principal, store, sqlite } = setup();
    const input = { ...assessment(), context };
    await expect(
      service.save(null, { assessment: input, consent: true, idempotencyKey: id }),
    ).rejects.toThrow('unauthorized');
    const saved = await service.save(principal, {
      assessment: input,
      consent: true,
      idempotencyKey: id,
    });
    expect(saved.assessment.context).toEqual(context);
    expect(saved.result).toEqual(evaluate(input));
    expect((await service.get(principal, id)).assessment.context).toEqual(context);
    expect(await store.get('other', id)).toBeNull();
    await service.deleteAccount(principal);
    expect(sqlite.prepare('SELECT * FROM assessments').all()).toEqual([]);
  });
  it('accepts the same bounded context through the standalone public questionnaire endpoint', async () => {
    const { db } = setup();
    const env = { ...environment(), DB: db };
    const response = await worker.fetch(
      new Request(`${env.PUBLIC_ORIGIN}/public/tools/get_assessment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: 'company', context }),
      }),
      env,
      mockDeep<ExecutionContext>(),
    );
    expect(response.status).toBe(200);
    expect(questionnaireSchema.parse(await response.json()).questions[0]?.help).toContain(
      'Education',
    );
  });
});
