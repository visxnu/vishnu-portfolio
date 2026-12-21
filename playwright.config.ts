import { defineConfig, devices } from '@playwright/test';

// Uses an installed Chrome when CHROME_PATH is set (as in CI images that ship Chrome).
const executablePath = process.env.CHROME_PATH || undefined;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4322',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // A dummy form key so the real submit path is exercised; tests intercept the request.
    command: 'PUBLIC_WEB3FORMS_KEY=test-key GITHUB_FIXTURE=tests/fixtures/github.json npx astro build && npx astro preview --port 4322 --ignore-lock',
    url: 'http://localhost:4322',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
