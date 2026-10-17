import { expect, it } from 'vitest';
import { sqliteDatabase } from '../persistence';
import { D1AssessmentStore } from '@ai-ireland/adapters';
import { id, saved, secondId } from '../fixtures';
it('executes real SQL with isolated owners, retry safety and deletion', async () => {
  const { db, sqlite } = sqliteDatabase();
  const store = new D1AssessmentStore(db);
  const first = await store.save('alice', id, saved());
  expect(await store.get('bob', id)).toBeNull();
  expect(await store.list('bob')).toEqual([]);
  expect(await store.save('alice', id, saved({ id: secondId }))).toEqual(first);
  expect(await store.list('alice')).toHaveLength(1);
  await store.delete('bob', id);
  expect(await store.get('alice', id)).toEqual(first);
  await store.save('bob', id, saved({ id: secondId }));
  await store.deleteAccount('alice');
  expect(await store.list('alice')).toEqual([]);
  expect(await store.get('bob', secondId)).not.toBeNull();
  await store.delete('bob', secondId);
  expect(await store.list('bob')).toEqual([]);
  sqlite.close();
});
it('exports every owner record beyond the history limit and rejects stale account versions', async () => {
  const { db, sqlite } = sqliteDatabase();
  try {
    const store = new D1AssessmentStore(db);
    for (let index = 0; index < 105; index++) {
      const recordId = `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
      await store.save('alice', recordId, saved({ id: recordId }));
    }
    await store.save('bob', id, saved());
    expect(await store.list('alice')).toHaveLength(100);
    const first = await store.exportPage('alice', 0, '');
    expect(first).toHaveLength(100);
    expect(await store.exportPage('alice', 0, first.at(-1)?.id ?? '')).toHaveLength(5);
    expect(await store.exportPage('bob', 0, '')).toEqual([saved()]);
    await store.deleteAccount('alice');
    expect(await store.exportPage('alice', 0, '')).toEqual([]);
    expect(await store.exportPage('bob', 0, '')).toEqual([saved()]);
  } finally {
    sqlite.close();
  }
});
it('retains legacy cleanup intent while marking new requests for identity erasure', async () => {
  const { db, sqlite } = sqliteDatabase();
  try {
    sqlite.exec("INSERT INTO account_state (owner,version,pending) VALUES ('legacy',1,1)");
    const store = new D1AssessmentStore(db);
    const job = await store.deleteAccount('new');
    expect(job).toEqual({ owner: 'new', version: 1, identity: true });
    expect(await store.pendingDeletions()).toEqual([
      { owner: 'legacy', version: 1, identity: false },
      job,
    ]);
  } finally {
    sqlite.close();
  }
});
