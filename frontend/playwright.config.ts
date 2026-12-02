import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:3001',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Dev server dedicated to the E2E tests (own port), with the code instrumented for the coverage
  webServer: {
    command: 'npm run dev -- --port 3001 --strictPort',
    url: 'http://localhost:3001',
    env: { VITE_COVERAGE: 'true' },
  },
});
