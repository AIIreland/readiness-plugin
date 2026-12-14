import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const tokens = await readFile(
  fileURLToPath(import.meta.resolve('@kimba-ai/design-tokens/tokens.css')),
  'utf8',
);
const controls = (await readFile(new URL('styles.css', root), 'utf8')).replace(
  /^@import[^;]+;\s*/u,
  '',
);
const styles = `${tokens}\n${controls}`;
if (/<\/style/iu.test(styles)) throw new Error('Styles must not contain an HTML closing tag');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(
  new URL('dist/server-styles.js', root),
  `export const kimbaStyles = ${JSON.stringify(styles)};\n`,
);
await writeFile(
  new URL('dist/server-styles.d.ts', root),
  'export declare const kimbaStyles: string;\n',
);
