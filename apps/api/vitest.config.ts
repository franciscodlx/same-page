import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // node:sqlite announces itself as experimental on Node 22 (ADR 0008).
    execArgv: ['--disable-warning=ExperimentalWarning'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/main/**'],
      thresholds: { lines: 90, functions: 90, branches: 80 },
    },
  },
});
