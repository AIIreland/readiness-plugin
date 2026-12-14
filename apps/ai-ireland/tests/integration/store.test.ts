import type { D1Database, D1PreparedStatement, D1Meta } from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import { D1AssessmentStore } from '@ai-ireland/adapters';
import { assessment, id, saved } from '../fixtures';
import { evaluate } from '@ai-ireland/domain';
function setup() {
  const db = mockDeep<D1Database>();
  const statement = mockDeep<D1PreparedStatement>();
  const stateStatement = mockDeep<D1PreparedStatement>();
  let state: { version: number; pending: number } | null = null;
  stateStatement.bind.mockReturnValue(stateStatement);
  stateStatement.first.mockImplementation(() => Promise.resolve(state));
  db.prepare.mockImplementation((query) =>
    query.startsWith('SELECT version, pending') ? stateStatement : statement,
  );
  db.batch.mockImplementation(() => {
    state = { version: 1, pending: 1 };
    return Promise.resolve([]);
  });
  statement.bind.mockReturnValue(statement);
  const store = new D1AssessmentStore(db);
  return { db, statement, store };
}
function row() {
  const record = saved();
  return {
    id,
    created_at: record.createdAt,
    assessment: JSON.stringify(record.assessment),
    result: JSON.stringify(record.result),
  };
}
describe('D1 persistence adapter', () => {
  it('reads, exports and retries historical assessments without changing their rubric', async () => {
    const { statement, store } = setup();
    const input = assessment({ rubricVersion: '2026-10-v1' });
    const record = saved({ assessment: input, result: evaluate(input) });
    const historical = {
      id,
      created_at: record.createdAt,
      assessment: JSON.stringify(input),
      result: JSON.stringify(record.result),
    };
    statement.first.mockResolvedValue(historical);
    statement.all.mockResolvedValue({
      success: true,
      results: [historical],
      meta: mockDeep<D1Meta & Record<string, unknown>>(),
    });
    expect(await store.get('owner', id)).toEqual(record);
    expect(await store.exportPage('owner', 0, '')).toEqual([record]);
    expect(await store.save('owner', id, record)).toEqual(record);
  });
  it('saves idempotently and reads using owner and request key', async () => {
    const { db, statement, store } = setup();
    statement.first.mockResolvedValue(row());
    expect(await store.save('owner', id, saved())).toEqual(saved());
    expect(db.prepare.mock.calls[0]?.[0]).toContain('INSERT OR IGNORE');
    expect(statement.bind).toHaveBeenCalledWith('owner', id);
    expect(db.prepare.mock.calls[1]?.[0]).toContain('owner = ? AND request_key = ?');
  });
  it('rejects reused keys with different content and missing writes', async () => {
    const { statement, store } = setup();
    statement.first.mockResolvedValue(row());
    const changed = saved();
    changed.assessment.confidenceBefore = 3;
    await expect(store.save('owner', id, changed)).rejects.toThrow('conflict');
    statement.first.mockResolvedValue(null);
    await expect(store.save('owner', id, saved())).rejects.toThrow('Save unavailable');
  });
  it('lists summaries without disclosing full answers', async () => {
    const { statement, store } = setup();
    statement.all.mockResolvedValue({
      success: true,
      results: [
        {
          id,
          created_at: saved().createdAt,
          track: 'personal',
          rubric_version: '2026-10-v1',
          stage: 'Building',
        },
      ],
      meta: mockDeep<D1Meta & Record<string, unknown>>(),
    });
    expect(await store.list('owner')).toEqual([
      {
        id,
        createdAt: saved().createdAt,
        track: 'personal',
        rubricVersion: '2026-10-v1',
        stage: 'Building',
      },
    ]);
    expect(statement.bind).toHaveBeenCalledWith('owner', 'owner', 0);
  });
  it('returns records only through an owner-bound query', async () => {
    const { db, statement, store } = setup();
    statement.first.mockResolvedValue(row());
    expect(await store.get('owner', id)).toEqual(saved());
    expect(db.prepare).toHaveBeenCalledWith(expect.stringContaining('owner = ? AND id = ?'));
    expect(statement.bind).toHaveBeenCalledWith('owner', id, 'owner', 0);
    statement.first.mockResolvedValue(null);
    expect(await store.get('other', id)).toBeNull();
  });
  it('deletes records and account data with ownership predicates', async () => {
    const { db, statement, store } = setup();
    await store.delete('owner', id);
    await store.deleteAccount('owner');
    expect(db.prepare).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM assessments WHERE owner = ? AND id = ? AND NOT EXISTS'),
    );
    expect(statement.bind).toHaveBeenCalledWith('owner', id, 'owner', 0);
    expect(db.prepare).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM assessments WHERE owner = ? AND EXISTS'),
    );
    expect(statement.bind).toHaveBeenCalledWith('owner', 'owner', 1);
  });
});
