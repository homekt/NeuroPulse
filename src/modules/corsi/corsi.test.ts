/**
 * 程式名稱：corsi.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:56
 * 程式用途：驗證科西積木 L=3 答對仍執行第二試次、2-Strike 立即終止與手算 Span=4/Score=12 驗收測試
 */

import { describe, expect, it } from 'vitest';
import { CorsiSessionEngine, transformCorsiBoard } from './engine';

describe('Corsi Block Tapping Engine', () => {
  it('runs Trial 2 even when Trial 1 succeeds, and terminates immediately on 2-Strike', () => {
    const engine = new CorsiSessionEngine('forward');
    expect(engine.getCurrentLength()).toBe(3);

    // L=3 Trial 1: Pass -> must still stay at L=3 for Trial 2
    const r1 = engine.submitTrial([0, 1, 2], [0, 1, 2], 'touch', 1500, 1500);
    expect(r1.isCorrect).toBe(true);
    expect(r1.terminated).toBe(false);
    expect(r1.nextLength).toBe(3);
    expect(r1.nextTrial).toBe(2);

    // L=3 Trial 2: Fail -> advances to L=4
    const r2 = engine.submitTrial([3, 4, 5], [3, 4, 6], 'touch', 1700, 3200);
    expect(r2.isCorrect).toBe(false);
    expect(r2.terminated).toBe(false);
    expect(r2.nextLength).toBe(4);
    expect(r2.nextTrial).toBe(1);

    // L=4 Trial 1: Pass, Trial 2: Pass -> advances to L=5
    const r3 = engine.submitTrial([0, 2, 4, 6], [0, 2, 4, 6], 'touch', 1800, 5000);
    expect(r3.nextLength).toBe(4);
    expect(r3.nextTrial).toBe(2);

    const r4 = engine.submitTrial([1, 3, 5, 7], [1, 3, 5, 7], 'touch', 1900, 6900);
    expect(r4.nextLength).toBe(5);
    expect(r4.nextTrial).toBe(1);

    // L=5 Trial 1: Fail, Trial 2: Fail -> immediate termination
    const r5 = engine.submitTrial([0, 1, 2, 3, 4], [0, 1, 2, 3, 5], 'touch', 2000, 8900);
    expect(r5.terminated).toBe(false);

    const r6 = engine.submitTrial([4, 5, 6, 7, 8], [4, 5, 6, 7, 0], 'touch', 2000, 10900);
    expect(r6.terminated).toBe(true);
    expect(engine.getCorsiSpan()).toBe(4);
    expect(engine.getTotalScore()).toBe(12); // 4 * 3 correct trials
  });

  it('records corsiSpan = 0 when L=3 fails both trials and transforms 9 blocks cleanly', () => {
    const board = transformCorsiBoard(90, true);
    expect(board).toHaveLength(9);

    const engine = new CorsiSessionEngine('backward');
    engine.submitTrial([0, 1, 2], [0, 1, 2], 'mouse', 1000, 1000); // wrong because backward expects 2-1-0
    const res = engine.submitTrial([3, 4, 5], [3, 4, 5], 'mouse', 1000, 2000);
    expect(res.terminated).toBe(true);
    expect(engine.getCorsiSpan()).toBe(0);
  });
});
