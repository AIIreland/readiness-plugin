import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export async function readMarketingArtwork() {
  return Promise.all(
    ['workshop', 'mark-speaking', 'podcast-drones', 'podcast-intercom'].map(async (name) => {
      const bytes = await readFile(`apps/worker/assets/${name}.webp`);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
      return { name, bytes, path: `/photos/${name}-${hash}.webp` };
    }),
  );
}
