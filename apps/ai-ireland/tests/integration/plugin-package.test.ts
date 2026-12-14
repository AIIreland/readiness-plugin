import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

describe('portable plugin onboarding package', () => {
  it('preserves the setup skill path in the ZIP and excludes stale archive entries', () => {
    const folder = mkdtempSync(join(tmpdir(), 'ai-ireland-package-'));
    try {
      for (const path of ['plugin', 'package.json', 'README.md'])
        cpSync(path, join(folder, path), { recursive: true });
      const script = resolve('scripts/package-plugin.mjs');
      const archive = join(folder, 'dist/ai-ireland-plugin.zip');
      const packagePlugin = () =>
        execFileSync(
          process.execPath,
          [
            script,
            '--origin',
            'https://ai-ireland-staging.stevenkearney.workers.dev',
            '--publisher',
            'Package test fixture',
            '--email',
            'fixture@example.test',
          ],
          { cwd: folder, stdio: 'pipe' },
        );
      packagePlugin();
      const manifest: unknown = JSON.parse(
        readFileSync(join(folder, 'dist/plugin/plugin.json'), 'utf8'),
      );
      expect(
        z
          .object({
            extensions: z.object({
              'com.openai': z.object({ onboardingSkill: z.literal('./skills/setup/SKILL.md') }),
            }),
          })
          .safeParse(manifest).success,
      ).toBe(true);
      const listing = z
        .object({
          extensions: z.object({
            'com.openai': z.object({
              interface: z.object({
                shortDescription: z.string().max(30),
                longDescription: z.string(),
                supportURL: z.url(),
                logo: z.string(),
                composerIcon: z.string(),
              }),
              review: z.object({
                test_cases: z.object({
                  positive: z.array(z.object({ expected_behavior: z.string() })).length(5),
                  negative: z.array(z.object({ expected_behavior: z.string() })).length(3),
                }),
                commerce: z.literal(false),
              }),
              publication: z.object({ release_notes: z.string() }),
            }),
          }),
        })
        .parse(manifest).extensions['com.openai'];
      expect(listing.interface.supportURL).toBe(
        'https://ai-ireland-staging.stevenkearney.workers.dev/support',
      );
      expect(listing.interface.longDescription).toContain('save automatically');
      expect(listing.interface.longDescription).toContain('private recovery key');
      expect(listing.interface.logo).toBe('./assets/icon.svg');
      expect(listing.interface.composerIcon).toBe('./assets/icon.svg');
      expect(listing.review.test_cases.negative[2]?.expected_behavior).toContain(
        'typed word delete',
      );
      expect(listing.publication.release_notes).not.toContain('approved');
      const icon = readFileSync(join(folder, 'dist/plugin/assets/icon.svg'), 'utf8');
      expect(icon).toContain('viewBox="0 0 512 512"');
      expect(icon).toContain('data:image/png;base64,');
      const contents = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' });
      expect(contents).toContain('assets/icon.svg');
      expect(contents).toContain('skills/setup/SKILL.md');
      expect(contents).toContain('skills/personalize/SKILL.md');
      expect(contents).not.toContain('ui.generated');
      expect(
        execFileSync('unzip', ['-p', archive, 'skills/setup/SKILL.md'], { encoding: 'utf8' }),
      ).toBe(readFileSync('plugin/skills/setup/SKILL.md', 'utf8'));
      // Rebuilding must remove obsolete paths from an existing archive.
      execFileSync('zip', [archive, 'README.md'], { cwd: folder, stdio: 'pipe' });
      packagePlugin();
      expect(execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' })).not.toContain(
        'README.md',
      );
      expect(() =>
        execFileSync(process.execPath, [script], { cwd: folder, stdio: 'pipe' }),
      ).toThrow();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('builds an explicitly labelled draft without inventing a publisher or walkthrough', () => {
    const folder = mkdtempSync(join(tmpdir(), 'ai-ireland-package-draft-'));
    try {
      for (const path of ['plugin', 'package.json'])
        cpSync(path, join(folder, path), { recursive: true });
      execFileSync(
        process.execPath,
        [
          resolve('scripts/package-plugin.mjs'),
          '--origin',
          'https://aiireland.khimba.ai',
          '--draft',
        ],
        { cwd: folder, stdio: 'pipe' },
      );
      const report = z
        .object({
          draft: z.literal(true),
          missingInputs: z.array(z.string()),
          submitted: z.literal(false),
          published: z.literal(false),
        })
        .parse(JSON.parse(readFileSync(join(folder, 'dist/submission-readiness.json'), 'utf8')));
      expect(report.missingInputs).toContain('confirmed publisher identity');
      expect(report.missingInputs).toContain('monitored support/privacy email');
      const archive = join(folder, 'dist/ai-ireland-plugin-draft.zip');
      const text = execFileSync('unzip', ['-p', archive, 'plugin.json'], { encoding: 'utf8' });
      expect(text).toContain('Publisher confirmation required');
      expect(text).not.toContain('demo_recording_url');
      const mcp = z
        .object({
          mcpServers: z.object({
            'ai-ireland': z.object({
              url: z.literal('https://aiireland.khimba.ai/mcp'),
              extensions: z.object({
                'com.openai': z.object({
                  auth: z.object({
                    type: z.literal('mixed'),
                    client: z.strictObject({ mode: z.literal('dcr') }),
                    registrationUrl: z.literal('https://aiireland.khimba.ai/oauth/register'),
                  }),
                }),
              }),
            }),
          }),
        })
        .parse(
          JSON.parse(execFileSync('unzip', ['-p', archive, 'mcp.json'], { encoding: 'utf8' })),
        );
      expect(mcp.mcpServers['ai-ireland'].extensions['com.openai'].auth.type).toBe('mixed');
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
  it('rejects embedded URL credentials and invalid submission metadata', () => {
    const folder = mkdtempSync(join(tmpdir(), 'ai-ireland-package-invalid-'));
    try {
      for (const path of ['plugin', 'package.json'])
        cpSync(path, join(folder, path), { recursive: true });
      const script = resolve('scripts/package-plugin.mjs');
      const run = (origin: string) =>
        execFileSync(process.execPath, [script, '--origin', origin, '--draft'], {
          cwd: folder,
          stdio: 'pipe',
        });
      for (const origin of [
        'http://localhost:8787',
        'https://name:password@ai.example.org',
        'https://ai.example.org/path',
        'https://ai.example.org/#fragment',
      ])
        expect(() => run(origin)).toThrow();
      const source = z
        .record(z.string(), z.unknown())
        .parse(JSON.parse(readFileSync(join(folder, 'plugin/submission.json'), 'utf8')));
      writeFileSync(
        join(folder, 'plugin/submission.json'),
        JSON.stringify({
          ...source,
          shortDescription: 'This subtitle is longer than thirty characters',
        }),
      );
      expect(() => run('https://ai.example.org')).toThrow();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
