import type { D1Database } from '@cloudflare/workers-types';
import {
  savedSchema,
  summarySchema,
  preferencesSchema,
  DEFAULT_PREFERENCES,
} from '@ai-ireland/contracts';
import type {
  AssessmentSummary,
  SavedAssessment,
  PreferencePatch,
  Preferences,
} from '@ai-ireland/contracts';
import { AccessError } from '@ai-ireland/application';
import type { AccountState, AssessmentStore, DeletionJob } from '@ai-ireland/application';

export class D1AssessmentStore implements AssessmentStore {
  constructor(private readonly db: D1Database) {}
  async preferences(owner: string, version = 0): Promise<Preferences> {
    const row = await this.db
      .prepare(
        'SELECT preferred_track, include_confidence FROM account_preferences WHERE owner = ? AND NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1))',
      )
      .bind(owner, owner, version)
      .first<{ preferred_track: string; include_confidence: number }>();
    const state = await this.state(owner);
    if (state.pending || state.version !== version) throw new AccessError('unauthorized');
    return row
      ? preferencesSchema.parse({
          preferredTrack: row.preferred_track,
          includeConfidence: row.include_confidence === 1,
        })
      : { ...DEFAULT_PREFERENCES };
  }
  async updatePreferences(
    owner: string,
    patch: PreferencePatch,
    version = 0,
  ): Promise<Preferences> {
    await this.db
      .prepare(
        `INSERT INTO account_preferences (owner, preferred_track, include_confidence)
      SELECT ?, COALESCE(?, 'ask'), COALESCE(?, 1) WHERE NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1))
      ON CONFLICT(owner) DO UPDATE SET preferred_track = COALESCE(?, account_preferences.preferred_track), include_confidence = COALESCE(?, account_preferences.include_confidence)`,
      )
      .bind(
        owner,
        patch.preferredTrack ?? null,
        patch.includeConfidence === undefined ? null : Number(patch.includeConfidence),
        owner,
        version,
        patch.preferredTrack ?? null,
        patch.includeConfidence === undefined ? null : Number(patch.includeConfidence),
      )
      .run();
    return await this.preferences(owner, version);
  }
  async save(
    owner: string,
    key: string,
    record: SavedAssessment,
    version = 0,
  ): Promise<SavedAssessment> {
    const payload = JSON.stringify(record.assessment);
    await this.db
      .prepare(
        'INSERT OR IGNORE INTO assessments (owner, request_key, id, created_at, assessment, result) SELECT ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1))',
      )
      .bind(
        owner,
        key,
        record.id,
        record.createdAt,
        payload,
        JSON.stringify(record.result),
        owner,
        version,
      )
      .run();
    const row = await this.db
      .prepare(
        'SELECT id, created_at, assessment, result FROM assessments WHERE owner = ? AND request_key = ?',
      )
      .bind(owner, key)
      .first<{ id: string; created_at: string; assessment: string; result: string }>();
    const state = await this.state(owner);
    if (state.pending || state.version !== version) throw new AccessError('unauthorized');
    if (!row) throw new Error('Save unavailable');
    const saved = savedSchema.parse({
      id: row.id,
      createdAt: row.created_at,
      assessment: parseJson(row.assessment),
      result: parseJson(row.result),
    });
    if (JSON.stringify(saved.assessment) !== payload) throw new AccessError('conflict');
    return saved;
  }
  async exportPage(owner: string, version: number, afterId: string): Promise<SavedAssessment[]> {
    const rows = await this.db
      .prepare(
        'SELECT id, created_at, assessment, result FROM assessments WHERE owner = ? AND id > ? AND NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1)) ORDER BY id LIMIT 100',
      )
      .bind(owner, afterId, owner, version)
      .all<{ id: string; created_at: string; assessment: string; result: string }>();
    return rows.results.map((row) =>
      savedSchema.parse({
        id: row.id,
        createdAt: row.created_at,
        assessment: parseJson(row.assessment),
        result: parseJson(row.result),
      }),
    );
  }
  async list(owner: string, version = 0): Promise<AssessmentSummary[]> {
    const rows = await this.db
      .prepare(
        "SELECT id, created_at, json_extract(assessment, '$.track') AS track, json_extract(assessment, '$.rubricVersion') AS rubric_version, json_extract(result, '$.stage') AS stage FROM assessments WHERE owner = ? AND NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1)) ORDER BY created_at DESC LIMIT 100",
      )
      .bind(owner, owner, version)
      .all<{
        id: string;
        created_at: string;
        track: string;
        rubric_version: string;
        stage: string | null;
      }>();
    return rows.results.map((row) =>
      summarySchema.parse({
        id: row.id,
        createdAt: row.created_at,
        track: row.track,
        stage: row.stage,
        rubricVersion: row.rubric_version,
      }),
    );
  }
  async get(owner: string, id: string, version = 0): Promise<SavedAssessment | null> {
    const row = await this.db
      .prepare(
        'SELECT id, created_at, assessment, result FROM assessments WHERE owner = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1))',
      )
      .bind(owner, id, owner, version)
      .first<{ id: string; created_at: string; assessment: string; result: string }>();
    if (!row) return null;
    return savedSchema.parse({
      id: row.id,
      createdAt: row.created_at,
      assessment: parseJson(row.assessment),
      result: parseJson(row.result),
    });
  }
  async delete(owner: string, id: string, version = 0): Promise<void> {
    await this.db
      .prepare(
        'DELETE FROM assessments WHERE owner = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND (version != ? OR pending = 1))',
      )
      .bind(owner, id, owner, version)
      .run();
  }
  async state(owner: string): Promise<AccountState> {
    const row = await this.db
      .prepare('SELECT version, pending FROM account_state WHERE owner = ?')
      .bind(owner)
      .first<{ version: number; pending: number }>();
    return row
      ? { version: row.version, pending: row.pending === 1 }
      : { version: 0, pending: false };
  }
  async pendingDeletions(afterOwner = ''): Promise<DeletionJob[]> {
    const rows = await this.db
      .prepare(
        'SELECT owner, version, delete_identity FROM account_state WHERE pending = 1 AND owner > ? ORDER BY owner LIMIT 100',
      )
      .bind(afterOwner)
      .all<{ owner: string; version: number; delete_identity: number }>();
    return rows.results.map((row) => ({
      owner: row.owner,
      version: row.version,
      identity: row.delete_identity === 1,
    }));
  }
  async completeDeletion(job: DeletionJob): Promise<void> {
    await this.db
      .prepare(
        'UPDATE account_state SET pending = 0 WHERE owner = ? AND version = ? AND pending = 1',
      )
      .bind(job.owner, job.version)
      .run();
  }
  async deleteAccount(owner: string, version = 0): Promise<DeletionJob> {
    await this.db.batch([
      this.db
        .prepare(
          'INSERT INTO account_state (owner, version, pending, delete_identity) VALUES (?, ?, 1, 1) ON CONFLICT(owner) DO UPDATE SET version = excluded.version, pending = 1, delete_identity = 1 WHERE account_state.version = ? AND account_state.pending = 0',
        )
        .bind(owner, version + 1, version),
      this.db
        .prepare(
          'DELETE FROM assessments WHERE owner = ? AND EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND version = ? AND pending = 1)',
        )
        .bind(owner, owner, version + 1),
      this.db
        .prepare(
          'DELETE FROM account_preferences WHERE owner = ? AND EXISTS (SELECT 1 FROM account_state WHERE owner = ? AND version = ? AND pending = 1)',
        )
        .bind(owner, owner, version + 1),
    ]);
    const state = await this.state(owner);
    if (state.version !== version + 1 || !state.pending) throw new AccessError('unauthorized');
    return { owner, version: state.version, identity: true };
  }
}

function parseJson(text: string): unknown {
  return JSON.parse(text);
}
