import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '~': path.resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    include: ['**/*.spec.ts', '**/*.spec.tsx'],
    environment: 'happy-dom',
    setupFiles: ['./vitest.setup.ts'],
  },
});
