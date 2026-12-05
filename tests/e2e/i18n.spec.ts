/**
 * 程式名稱：i18n.spec.ts
 * 生成日期：2026-12-05
 * 生成時間：21:55
 * 程式用途：驗證繁中／英語／日語切換、持久化、Stroop 詞彙、RSVP 日語題庫及行動視口零水平溢出
 */

import { expect, test } from '@playwright/test';

test.describe('Multilingual Support (zh-TW / en / ja)', () => {
  test('switches between zh-TW, en, and ja, persists after reload, and checks mobile overflow', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/');

    // 1. Default zh-TW
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
    await expect(page.getByRole('heading', { name: '個人認知儀表板' })).toBeVisible();

    // 2. Switch to English
    await page.getByTestId('lang-en').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Personal Cognitive Dashboard' })).toBeVisible();

    await page.getByTestId('nav-stroop').click();
    await expect(page.getByRole('heading', { name: '4. Stroop Test' })).toBeVisible();
    await expect(page.getByTestId('module-guide-card')).toContainText(
      'Scientific Principle & Training Guide',
    );
    await page.getByTestId('btn-auto-demo').click();
    await expect(page.getByTestId('auto-demo-banner')).toBeVisible();
    await expect(page.getByTestId('auto-demo-caption')).toContainText(/Rule:|Trial \d|Word reads/);
    await expect(page.getByRole('button', { name: /RED \(R \/ 1\)/ })).toBeVisible();
    await page.getByTestId('btn-demo-stop').click();

    // Check English mobile 390x844 zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const enMobileOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(enMobileOverflow).toBe(false);

    // Restore desktop viewport
    await page.setViewportSize({ width: 1280, height: 800 });

    // 3. Switch to Japanese
    await page.getByTestId('lang-ja').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('heading', { name: /ストループ検査/ })).toBeVisible();
    await expect(page.getByTestId('module-guide-card')).toContainText(
      '認知科学的原理とトレーニング方法',
    );

    await page.getByTestId('btn-auto-demo').click();
    await expect(page.getByTestId('auto-demo-caption')).toContainText(/ルール：|第 \d+ 問|文字は/);
    await expect(page.getByRole('button', { name: /赤 \(R \/ 1\)/ })).toBeVisible();
    await page.getByTestId('btn-demo-stop').click();

    // Check Japanese RSVP built-in passages
    await page.getByTestId('nav-rsvp').click();
    await expect(page.getByLabel('内蔵文章を選択')).toContainText('注意力とワーキングメモリの日常訓練');

    // Check Japanese mobile 390x844 zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const jaMobileOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(jaMobileOverflow).toBe(false);

    // 4. Reload and verify persistence of Japanese locale
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('heading', { name: 'パーソナル認知ダッシュボード' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
