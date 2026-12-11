import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.js',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4174', browserName: 'chromium', channel: 'chromium' },
  webServer: {
    command: 'bun scripts/serve.mjs',
    url: 'http://127.0.0.1:4174',
    env: { PORT: '4174' },
    reuseExistingServer: false
  }
});
