import { defineConfig } from '@playwright/test';

// La prova de punta a punta es fa contra producció (APP_URL), no contra un servidor local.
export default defineConfig({
  testDir: './e2e',
  timeout: 8 * 60_000,
  expect: { timeout: 30_000 },
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.APP_URL ?? 'https://estudi.186.240.145.118.sslip.io',
    locale: 'ca-ES',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    acceptDownloads: true,
  },
});
