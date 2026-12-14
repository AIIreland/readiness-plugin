import type { D1Database } from '@cloudflare/workers-types';
import { createHash } from 'node:crypto';
import { guestKeySchema, savedSchema } from '@ai-ireland/contracts';
import type { SavedAssessment } from '@ai-ireland/contracts';
import { AccessError } from '@ai-ireland/application';
import type { GuestStore } from '@ai-ireland/application';
function owner(key: string): string {
  return createHash('sha256').update(guestKeySchema.parse(key)).digest('hex');
}
function record(payload: string): SavedAssessment {
  const value: unknown = JSON.parse(payload);
  return savedSchema.parse(value);
}
export class D1GuestStore implements GuestStore {
  constructor(private readonly db: D1Database) {}
  async save(key: string, requestKey: string, value: SavedAssessment): Promise<SavedAssessment> {
    const hash = owner(key);
    await this.db.batch([
      this.db
        .prepare('INSERT OR IGNORE INTO guest_sessions (key_hash, deleted) VALUES (?, 0)')
        .bind(hash),
      this.db
        .prepare(
          'INSERT OR IGNORE INTO guest_assessments (key_hash, request_key, payload) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM guest_sessions WHERE key_hash = ? AND deleted = 0) AND NOT EXISTS (SELECT 1 FROM guest_transfers WHERE key_hash = ? AND request_key = ?)',
        )
        .bind(hash, requestKey, JSON.stringify(value), hash, hash, requestKey),
    ]);
    const row = await this.db
      .prepare(
        'SELECT payload FROM guest_assessments WHERE key_hash = ? AND request_key = ? AND EXISTS (SELECT 1 FROM guest_sessions WHERE key_hash = ? AND deleted = 0)',
      )
      .bind(hash, requestKey, hash)
      .first<{ payload: string }>();
    if (!row) throw new AccessError('unauthorized');
    const saved = record(row.payload);
    if (JSON.stringify(saved.assessment) !== JSON.stringify(value.assessment))
      throw new AccessError('conflict');
    return saved;
  }
  async read(key: string): Promise<SavedAssessment[]> {
    const hash = owner(key);
    const rows = await this.db
      .prepare(
        'SELECT payload FROM guest_assessments WHERE key_hash = ? AND EXISTS (SELECT 1 FROM guest_sessions WHERE key_hash = ? AND deleted = 0) ORDER BY request_key',
      )
      .bind(hash, hash)
      .all<{ payload: string }>();
    return rows.results.map((row) => record(row.payload));
  }
  async delete(key: string): Promise<void> {
    const hash = owner(key);
    await this.db.batch([
      this.db
        .prepare(
          'INSERT INTO guest_sessions (key_hash, deleted) VALUES (?, 1) ON CONFLICT(key_hash) DO UPDATE SET deleted = 1',
        )
        .bind(hash),
      this.db.prepare('DELETE FROM guest_assessments WHERE key_hash = ?').bind(hash),
      this.db.prepare('DELETE FROM guest_transfers WHERE key_hash = ?').bind(hash),
    ]);
  }
  async remove(key: string, requestKey: string): Promise<void> {
    const hash = owner(key);
    await this.db.batch([
      this.db
        .prepare('INSERT OR IGNORE INTO guest_transfers (key_hash, request_key) VALUES (?, ?)')
        .bind(hash, requestKey),
      this.db
        .prepare('DELETE FROM guest_assessments WHERE key_hash = ? AND request_key = ?')
        .bind(hash, requestKey),
    ]);
  }
}
