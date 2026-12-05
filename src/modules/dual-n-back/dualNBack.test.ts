/**
 * 程式名稱：dualNBack.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:56
 * 程式用途：驗證 Dual N-Back N=1..9 雙通道 6/14 匹配分布、部分分計算與手算驗收測試
 */

import { describe, expect, it } from 'vitest';
import {
  evaluateDualNBack,
  generateDualNBackSequence,
  type DualNBackTrialInput,
} from './engine';

describe('Dual N-Back Engine', () => {
  it('maintains exact 6 matches / 14 non-matches per channel across N=1..9', () => {
    for (let n = 1; n <= 9; n++) {
      const seq = generateDualNBackSequence(n);
      expect(seq).toHaveLength(n + 20);

      const warmup = seq.slice(0, n);
      const scored = seq.slice(n);
      expect(warmup.every((s) => !s.isScored)).toBe(true);
      expect(scored.every((s) => s.isScored)).toBe(true);

      let vMatches = 0;
      let aMatches = 0;
      let dualCount = 0;

      for (let t = n; t < seq.length; t++) {
        const curr = seq[t]!;
        const ref = seq[t - n]!;
        expect(curr.position === ref.position).toBe(curr.visualExpected);
        expect(curr.letter === ref.letter).toBe(curr.audioExpected);

        if (curr.visualExpected) vMatches += 1;
        if (curr.audioExpected) aMatches += 1;
        if (curr.visualExpected && curr.audioExpected) dualCount += 1;
      }

      expect(vMatches).toBe(6);
      expect(aMatches).toBe(6);
      expect(dualCount).toBe(2);
    }
  });

  it('gives 0.5 partial credit on dual-match when only one channel is pressed', () => {
    const trials: DualNBackTrialInput[] = [
      {
        trialIndex: 2,
        isScored: true,
        visualExpected: true,
        visualPressed: true, // Hit V
        audioExpected: true,
        audioPressed: false, // Miss A
        inputDevice: 'keyboard',
        reactionTimeMs: 450,
        timestampOffsetMs: 450,
        stimulusLabel: 'pos0_C',
      },
    ];
    const evalRes = evaluateDualNBack(trials, 2);
    expect(evalRes.hitsV).toBe(1);
    expect(evalRes.missesA).toBe(1);
    expect(evalRes.accuracy).toBe(0.5);
  });

  it('matches hand-calc matrix (6V+6A hits + 2 FA => 12/14 = 0.857, upgrades N)', () => {
    const trials: DualNBackTrialInput[] = [];
    for (let i = 0; i < 6; i++) {
      trials.push({
        trialIndex: i,
        isScored: true,
        visualExpected: true,
        visualPressed: true,
        audioExpected: true,
        audioPressed: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 500,
        timestampOffsetMs: (i + 1) * 1000,
        stimulusLabel: 'pos0_C',
      });
    }
    for (let i = 6; i < 8; i++) {
      trials.push({
        trialIndex: i,
        isScored: true,
        visualExpected: false,
        visualPressed: true, // 2 False Alarms V
        audioExpected: false,
        audioPressed: false,
        inputDevice: 'keyboard',
        reactionTimeMs: 500,
        timestampOffsetMs: (i + 1) * 1000,
        stimulusLabel: 'pos1_H',
      });
    }
    const res = evaluateDualNBack(trials, 2);
    expect(res.accuracy).toBeCloseTo(12 / 14, 3);
    expect(res.nextN).toBe(3);
  });
});
