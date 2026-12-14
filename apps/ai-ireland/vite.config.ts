import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  root: 'apps/ui',
  resolve: {
    alias: {
      '@ai-ireland/contracts': fileURLToPath(
        new URL('./../../packages/ai-ireland-contracts/src/index.ts', import.meta.url),
      ),
    },
  },
  server: { port: 5173, strictPort: true },
});
