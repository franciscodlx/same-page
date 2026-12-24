import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const PORT = 7369;
const MATCH_PORT = 7368;
const synthetic = join(tmpdir(), 'same-page-e2e');
const api = 'pnpm --filter @same-page/api';

/** The real server with the built web app. One coach screen and several phones per test. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  // STL_DATA_DIR is always set here, so a real one in `.env` never reaches the tests.
  webServer: [
    {
      command: `rm -rf "${synthetic}/practice" && pnpm build && ${api} start`,
      url: `http://localhost:${PORT}/healthz`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        PORT: String(PORT),
        LOG_LEVEL: 'warn',
        STL_DATA_DIR: '',
        DB_PATH: `${synthetic}/practice/sessions.sqlite`,
        KEEP_SESSIONS_DAYS: '30',
      },
    },
    {
      // From an invented compressed feed to a room, through the same commands a coach would run.
      command: [
        `rm -rf "${synthetic}/scenes"`,
        `${api} exec tsx test/synthetic/write-dataset.ts "${synthetic}/data"`,
        'pnpm scenes:build --team "Harbor Foxes"',
        `${api} start`,
      ].join(' && '),
      url: `http://localhost:${MATCH_PORT}/healthz`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        PORT: String(MATCH_PORT),
        LOG_LEVEL: 'warn',
        STL_DATA_DIR: `${synthetic}/data`,
        SCENES_DIR: `${synthetic}/scenes`,
        DB_PATH: '',
      },
    },
  ],
});
