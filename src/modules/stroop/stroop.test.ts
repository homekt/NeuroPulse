/**
 * 程式名稱：stroop.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:52
 * 程式用途：驗證史楚普 48 題配比、RT<150ms 過濾與手算干擾效應驗收測試
 */

import { describe, expect, it } from 'vitest';
import type { TrialRecord } from '../../core/types';
import { computeStroopMetrics, generateStroopTrials } from './engine';

describe('Stroop Test Engine', () => {
  it('generates exactly 48 trials with 16 congruent, 24 incongruent, and 8 neutral', () => {
    const trials = generateStroopTrials();
    expect(trials).toHaveLength(48);

    const cong = trials.filter((t) => t.condition === 'congruent');
    const incong = trials.filter((t) => t.condition === 'incongruent');
    const neut = trials.filter((t) => t.condition === 'neutral');

    expect(cong).toHaveLength(16);
    expect(incong).toHaveLength(24);
    expect(neut).toHaveLength(8);
    for (const n of neut) {
      expect(n.wordText).toBe('XXXX');
    }
  });

  it('filters RT < 150ms and timeouts, and computes hand-calculated +125.0ms Stroop effect', () => {
    const trials: TrialRecord[] = [
      // Congruent valid mean = (500 + 540) / 2 = 520
      {
        trialIndex: 0,
        isScored: true,
        condition: 'congruent',
        stimulus: '紅:red',
        expectedResponse: 'red',
        actualResponse: 'red',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 500,
        timestampOffsetMs: 500,
      },
      {
        trialIndex: 1,
        isScored: true,
        condition: 'congruent',
        stimulus: '藍:blue',
        expectedResponse: 'blue',
        actualResponse: 'blue',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 540,
        timestampOffsetMs: 1200,
      },
      // Incongruent: 90ms must be excluded, remaining (630 + 660) / 2 = 645
      {
        trialIndex: 2,
        isScored: true,
        condition: 'incongruent',
        stimulus: '綠:red',
        expectedResponse: 'red',
        actualResponse: 'red',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 90,
        timestampOffsetMs: 1400,
      },
      {
        trialIndex: 3,
        isScored: true,
        condition: 'incongruent',
        stimulus: '黃:blue',
        expectedResponse: 'blue',
        actualResponse: 'blue',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 630,
        timestampOffsetMs: 2200,
      },
      {
        trialIndex: 4,
        isScored: true,
        condition: 'incongruent',
        stimulus: '紅:green',
        expectedResponse: 'green',
        actualResponse: 'green',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 660,
        timestampOffsetMs: 3000,
      },
      // Timeout trial
      {
        trialIndex: 5,
        isScored: true,
        condition: 'incongruent',
        stimulus: '藍:yellow',
        expectedResponse: 'yellow',
        actualResponse: null,
        isCorrect: false,
        inputDevice: null,
        reactionTimeMs: null,
        timestampOffsetMs: 5500,
      },
    ];

    const metrics = computeStroopMetrics(trials);
    expect(metrics.congruentMeanRtMs).toBe(520);
    expect(metrics.incongruentMeanRtMs).toBe(645);
    expect(metrics.stroopEffectMs).toBe(125);
  });

  it('returns NaN stroopEffectMs when valid trials are missing for a condition', () => {
    const metrics = computeStroopMetrics([
      {
        trialIndex: 0,
        isScored: true,
        condition: 'congruent',
        stimulus: '紅:red',
        expectedResponse: 'red',
        actualResponse: 'red',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 400,
        timestampOffsetMs: 400,
      },
    ]);
    expect(Number.isNaN(metrics.stroopEffectMs)).toBe(true);
  });
});
