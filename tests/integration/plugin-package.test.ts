import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
      const contents = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' });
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
});
