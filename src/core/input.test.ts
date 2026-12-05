/**
 * 程式名稱：input.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:46
 * 程式用途：驗證輸入歸類排除控制按鈕且能正確區分純鍵盤與混合輸入裝置
 */

import { describe, expect, it } from 'vitest';
import { classifyPointerEvent, computeInputProfile, InputTracker } from './input';

describe('Input profiling & attribution', () => {
  it('ignores start/pause UI control clicks and classifies pure keyboard scored trials as keyboard', () => {
    const tracker = new InputTracker(() => 500);

    // User clicks Start with mouse, then pauses with touch -> must NOT affect inputProfile
    tracker.recordControlInteraction('mouse');
    tracker.recordControlInteraction('touch');

    // Warmup trial with mouse -> isScored = false, must NOT affect inputProfile
    tracker.captureResponse('mouse', 100, false);

    // Scored trials all with keyboard
    tracker.captureResponse('keyboard', 100, true);
    tracker.captureResponse('keyboard', 200, true);

    expect(tracker.getProfile()).toBe('keyboard');
  });

  it('classifies session as mixed when user switches from keyboard to mouse mid-session', () => {
    const tracker = new InputTracker(() => 500);
    tracker.captureResponse('keyboard', 100, true);
    tracker.captureResponse('mouse', 200, true);

    expect(tracker.getProfile()).toBe('mixed');
  });

  it('computes inputProfile from TrialRecord list and classifies pointer types accurately', () => {
    expect(classifyPointerEvent({ pointerType: 'touch' })).toBe('touch');
    expect(classifyPointerEvent({ pointerType: 'mouse' })).toBe('mouse');
    expect(classifyPointerEvent({ pointerType: 'pen' })).toBe('mouse');

    expect(
      computeInputProfile([
        { isScored: false, inputDevice: 'mouse' },
        { isScored: true, inputDevice: 'touch' },
        { isScored: true, inputDevice: 'touch' },
        { isScored: true, inputDevice: null },
      ]),
    ).toBe('touch');

    expect(
      computeInputProfile([
        { isScored: true, inputDevice: 'keyboard' },
        { isScored: true, inputDevice: 'touch' },
      ]),
    ).toBe('mixed');
  });
});
