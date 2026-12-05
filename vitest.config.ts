/**
 * 程式名稱：vitest.config.ts
 * 生成日期：2026-12-05
 * 生成時間：15:42
 * 程式用途：設定 Vitest 單元與整合測試執行環境
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
