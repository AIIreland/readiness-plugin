import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import type {
  D1Database,
  D1Meta,
  D1PreparedStatement,
  KVNamespace,
} from '@cloudflare/workers-types';
import { mockDeep } from 'vitest-mock-extended';
import { z } from 'zod';

export function sqliteDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  for (const migration of [
    '0001_assessments.sql',
    '0002_account_lifecycle.sql',
    '0003_account_preferences.sql',
    '0004_identity_cleanup.sql',
  ])
    sqlite.exec(readFileSync(`migrations/${migration}`, 'utf8'));
  const db = mockDeep<D1Database>();
  db.prepare.mockImplementation((query) => {
    const sql = sqlite.prepare(query);
    const statement = mockDeep<D1PreparedStatement>();
    let bindings: (string | number | bigint | null)[] = [];
    statement.bind.mockImplementation((...values) => {
      bindings = values.map((value) =>
        z.union([z.string(), z.number(), z.bigint(), z.null()]).parse(value),
      );
      return statement;
    });
    statement.run.mockImplementation(() => {
      sql.run(...bindings);
      return Promise.resolve({
        success: true,
        results: [],
        meta: mockDeep<D1Meta & Record<string, unknown>>(),
      });
    });
    statement.first.mockImplementation(() => Promise.resolve(sql.get(...bindings) ?? null));
    statement.all.mockImplementation(() =>
      Promise.resolve({
        success: true,
        results: sql.all(...bindings),
        meta: mockDeep<D1Meta & Record<string, unknown>>(),
      }),
    );
    return statement;
  });
  db.batch.mockImplementation(async (statements) => {
    sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  });
  return { db, sqlite };
}
export function memoryKV() {
  const kv = mockDeep<KVNamespace>();
  const entries = new Map<string, string>();
  let failPrefix: string | RegExp | null = null;
  Object.defineProperty(kv, 'get', {
    value: (key: string, options?: { type?: string }) => {
      const value = entries.get(key) ?? null;
      const parsed: unknown = value && options?.type === 'json' ? JSON.parse(value) : value;
      return Promise.resolve(parsed);
    },
  });
  kv.put.mockImplementation((key, value) => {
    entries.set(key, z.string().parse(value));
    return Promise.resolve();
  });
  kv.delete.mockImplementation((key) => {
    entries.delete(key);
    return Promise.resolve();
  });
  kv.list.mockImplementation((options) => {
    if (
      failPrefix &&
      (typeof failPrefix === 'string'
        ? options?.prefix === failPrefix
        : failPrefix.test(options?.prefix ?? ''))
    )
      return Promise.reject(new Error('Simulated KV outage'));
    return Promise.resolve({
      keys: [...entries.keys()]
        .filter((key) => key.startsWith(options?.prefix ?? ''))
        .sort()
        .map((name) => ({ name })),
      list_complete: true,
      cacheStatus: null,
    });
  });
  return {
    kv,
    entries,
    failListing: (prefix: string | RegExp | null) => {
      failPrefix = prefix;
    },
  };
}
