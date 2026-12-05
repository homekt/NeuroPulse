/**
 * 程式名稱：playwright.config.ts
 * 生成日期：2026-12-05
 * 生成時間：16:00
 * 程式用途：設定 Playwright 無頭 Chromium 離線冷重啟與 RWD 視口 E2E 測試組態
 */

import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 120_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:4173',
    headless: true,
    serviceWorkers: 'allow',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
