import { defineConfig, devices } from '@playwright/test';

/** PW_CHANNEL=chrome usa o Chrome instalado na máquina em vez do Chromium do Playwright. */
function canal(): { channel?: string } {
  const channel = process.env['PW_CHANNEL'];
  return channel ? { channel } : {};
}

/** E2E (docs/front/02-convencoes.md §8). Telas do aluno sempre também no celular. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'off',
  },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'], ...canal() } },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, ...canal() },
    },
  ],
  webServer: {
    command: 'npm run start:demo',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
