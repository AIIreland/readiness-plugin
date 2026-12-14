import { z } from 'zod';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import type { D1Database, D1PreparedStatement, D1Meta } from '@cloudflare/workers-types';
import { D1GuestStore } from '@ai-ireland/adapters';
import { GuestAssessments } from '@ai-ireland/application';
import { id, secondId, saved, assessment } from '../fixtures';
const key = 'a'.repeat(64);
function setup() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync('migrations/0005_guest_assessments.sql', 'utf8'));
  sql.exec(readFileSync('migrations/0006_guest_transfers.sql', 'utf8'));
  const db = mockDeep<D1Database>();
  db.prepare.mockImplementation((query) => {
    const stmt = mockDeep<D1PreparedStatement>();
    let args: (string | number | null)[] = [];
    stmt.bind.mockImplementation((...values: unknown[]) => {
      args = z.array(z.union([z.string(), z.number(), z.null()])).parse(values);
      return stmt;
    });
    stmt.run.mockImplementation(() => {
      sql.prepare(query).run(...args);
      return Promise.resolve({
        success: true,
        results: [],
        meta: mockDeep<D1Meta & Record<string, unknown>>(),
      });
    });
    stmt.first.mockImplementation(() => Promise.resolve(sql.prepare(query).get(...args) ?? null));
    stmt.all.mockImplementation(() =>
      Promise.resolve({
        success: true,
        results: sql.prepare(query).all(...args),
        meta: mockDeep<D1Meta & Record<string, unknown>>(),
      }),
    );
    return stmt;
  });
  db.batch.mockImplementation(async (statements) => {
    sql.exec('BEGIN');
    try {
      const results = await Promise.all(statements.map((s) => s.run()));
      sql.exec('COMMIT');
      return results;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  });
  const store = new D1GuestStore(db);
  const guests = new GuestAssessments({
    store,
    id: () => id,
    now: () => new Date(saved().createdAt),
  });
  return { sql, store, guests };
}
describe('guest persistence with real SQL', () => {
  it('saves authoritative results idempotently without storing the secret and isolates owners', async () => {
    const { sql, guests } = setup();
    const input = { assessment: assessment(), idempotencyKey: id, consent: true as const };
    expect(await guests.save(key, input)).toEqual(saved());
    expect(await guests.save(key, input)).toEqual(saved());
    expect(await guests.read(key)).toEqual([saved()]);
    expect(await guests.read('b'.repeat(64))).toEqual([]);
    expect(JSON.stringify(sql.prepare('SELECT * FROM guest_sessions').all())).not.toContain(key);
    await expect(
      guests.save(key, { ...input, assessment: assessment({ confidenceBefore: 1 }) }),
    ).rejects.toThrow('conflict');
    await expect(guests.save('bad', input)).rejects.toThrow();
    sql.close();
  });
  it('retains records until deletion, tombstones the key and blocks delayed resurrection', async () => {
    const { guests, sql } = setup();
    await guests.save(key, { assessment: assessment(), idempotencyKey: id, consent: true });
    await guests.save(key, { assessment: assessment(), idempotencyKey: secondId, consent: true });
    await guests.remove(key, id);
    expect(await guests.read(key)).toHaveLength(1);
    await guests.delete(key);
    expect(await guests.read(key)).toEqual([]);
    await expect(
      guests.save(key, { assessment: assessment(), idempotencyKey: id, consent: true }),
    ).rejects.toThrow('unauthorized');
    await guests.delete('c'.repeat(64));
    await expect(
      guests.save('c'.repeat(64), { assessment: assessment(), idempotencyKey: id, consent: true }),
    ).rejects.toThrow('unauthorized');
    sql.close();
  });
});

it('prevents delayed guest saves from recreating an assessment already linked to an account', async () => {
  const { guests, sql } = setup();
  const input = { assessment: assessment(), idempotencyKey: id, consent: true as const };
  await guests.save(key, input);
  await guests.remove(key, id);
  await expect(guests.save(key, input)).rejects.toThrow('unauthorized');
  expect(await guests.read(key)).toEqual([]);
  await guests.remove(key, secondId);
  await expect(guests.save(key, { ...input, idempotencyKey: secondId })).rejects.toThrow(
    'unauthorized',
  );
  await guests.remove(key, secondId);
  expect(await guests.save('b'.repeat(64), input)).toEqual(saved());
  await guests.delete(key);
  expect(await guests.read('b'.repeat(64))).toEqual([saved()]);
  sql.close();
});
