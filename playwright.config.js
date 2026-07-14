import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: false,
  reporter: 'line',
  webServer: {
    command: 'PORT=4173 LOLA_ENV=preview LOLA_MODEL_PROVIDER=stub LOLA_SESSION_SECRET=test-session-secret-at-least-32-characters LOLA_PREVIEW_AUDIT_TOKEN=test-audit-token LOLA_HANDOFF_ADAPTER=sandbox LOLA_ALLOW_REAL_PII=false npm start',
    port: 4173,
    reuseExistingServer: false,
    timeout: 30_000,
  },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
