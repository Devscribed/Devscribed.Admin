import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against their own API and web server on dedicated ports,
 * backed by the separate `devscribed_admin_test` database created by
 * docker/postgres/init. That keeps a test run from touching development data.
 */
const API_PORT = 4001;
const WEB_PORT = 3001;
const API_URL = `http://localhost:${API_PORT}/api`;
const WEB_URL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: './src',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'line' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm nx run api:serve',
      cwd: '../..',
      url: `${API_URL}/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        API_PORT: String(API_PORT),
        DATABASE_NAME: 'devscribed_admin_test',
      },
    },
    {
      command: `pnpm nx run web:dev --port=${WEB_PORT}`,
      cwd: '../..',
      url: `${WEB_URL}/members`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        NEXT_PUBLIC_API_BASE_URL: API_URL,
      },
    },
  ],
});

export { API_URL, WEB_URL };
