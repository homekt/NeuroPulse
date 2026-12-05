/**
 * 程式名稱：sdmt.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:52
 * 程式用途：驗證 SDMT 符號與數字 1..9 嚴格雙射、練習題排除及手算 55/58 驗收測試
 */

import { describe, expect, it } from 'vitest';
import type { TrialRecord } from '../../core/types';
import { computeSdmtMetrics, generateSdmtKey } from './engine';

describe('SDMT Engine', () => {
  it('creates a strict 1-to-1 bijection between 9 distinct symbols and digits 1..9', () => {
    const key = generateSdmtKey();
    expect(key).toHaveLength(9);

    const uniqueSymbols = new Set(key.map((k) => k.symbolId));
    const uniqueDigits = new Set(key.map((k) => k.digit));
    expect(uniqueSymbols.size).toBe(9);
    expect(uniqueDigits.size).toBe(9);
    expect([...uniqueDigits].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('excludes practice trials and matches hand-calculated 55/58 = 0.948', () => {
    const trials: TrialRecord[] = [];
    // 6 practice trials (isScored: false)
    for (let i = 0; i < 6; i++) {
      trials.push({
        trialIndex: i,
        isScored: false,
        condition: 'practice',
        stimulus: 'circle',
        expectedResponse: '1',
        actualResponse: '2',
        isCorrect: false,
        inputDevice: 'keyboard',
        reactionTimeMs: 500,
        timestampOffsetMs: i * 500,
      });
    }
    // 55 correct + 3 wrong scored trials
    for (let i = 0; i < 58; i++) {
      const ok = i < 55;
      trials.push({
        trialIndex: 6 + i,
        isScored: true,
        condition: 'timed_90s',
        stimulus: 'star',
        expectedResponse: '3',
        actualResponse: ok ? '3' : '4',
        isCorrect: ok,
        inputDevice: 'keyboard',
        reactionTimeMs: 1200,
        timestampOffsetMs: i * 1200,
      });
    }

    const metrics = computeSdmtMetrics(trials);
    expect(metrics.correctCount).toBe(55);
    expect(metrics.errorCount).toBe(3);
    expect(metrics.accuracy).toBeCloseTo(55 / 58, 3);
  });
});
