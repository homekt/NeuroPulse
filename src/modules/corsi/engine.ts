/**
 * 程式名稱：engine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:56
 * 程式用途：實作科西積木（標準化九點非對稱座標、雙試次晉級與 2-Strike 終止規則）引擎
 */

import type { InputDevice, TrialRecord } from '../../core/types';

export type CorsiDirection = 'forward' | 'backward';

export const CORSI_BLOCK_SIDE_RATIO = 0.12;
export const CORSI_BASE_COORDS: readonly [number, number][] = [
  [0.18, 0.22],
  [0.52, 0.16],
  [0.84, 0.25],
  [0.28, 0.48],
  [0.64, 0.45],
  [0.15, 0.76],
  [0.46, 0.72],
  [0.78, 0.68],
  [0.55, 0.88],
];

export interface CorsiBlockCoord {
  id: number;
  cx: number;
  cy: number;
}

export function transformCorsiBoard(
  rotationDeg: 0 | 90 | 180 | 270,
  flipX: boolean,
): CorsiBlockCoord[] {
  return CORSI_BASE_COORDS.map(([bx, by], id) => {
    let x = flipX ? 1 - bx : bx;
    let y = by;
    const dx = x - 0.5;
    const dy = y - 0.5;

    if (rotationDeg === 90) {
      x = 0.5 - dy;
      y = 0.5 + dx;
    } else if (rotationDeg === 180) {
      x = 0.5 - dx;
      y = 0.5 - dy;
    } else if (rotationDeg === 270) {
      x = 0.5 + dy;
      y = 0.5 - dx;
    }

    return { id, cx: x, cy: y };
  });
}

export function generateCorsiSequence(
  length: number,
  rng: () => number = Math.random,
): number[] {
  const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const seq: number[] = [];
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(rng() * pool.length);
    seq.push(pool[idx]!);
    pool.splice(idx, 1);
  }
  return seq;
}

export class CorsiSessionEngine {
  public readonly direction: CorsiDirection;
  private currentLength = 3;
  private trialInLength: 1 | 2 = 1;
  private trial1Passed = false;
  private corsiSpan = 0;
  private totalCorrectTrials = 0;
  private terminated = false;
  private trials: TrialRecord[] = [];

  constructor(direction: CorsiDirection = 'forward') {
    this.direction = direction;
  }

  public getCurrentLength(): number {
    return this.currentLength;
  }

  public getTrialInLength(): 1 | 2 {
    return this.trialInLength;
  }

  public isTerminated(): boolean {
    return this.terminated;
  }

  public getCorsiSpan(): number {
    return this.corsiSpan;
  }

  public getTotalScore(): number {
    return this.corsiSpan * this.totalCorrectTrials;
  }

  public getTrials(): TrialRecord[] {
    return this.trials;
  }

  public submitTrial(
    presentedSequence: readonly number[],
    userResponse: readonly number[],
    inputDevice: InputDevice,
    reactionTimeMs: number,
    timestampOffsetMs: number,
  ): { isCorrect: boolean; terminated: boolean; nextLength: number; nextTrial: 1 | 2 } {
    if (this.terminated) {
      throw new Error('Corsi session already terminated');
    }

    const expected =
      this.direction === 'forward'
        ? [...presentedSequence]
        : [...presentedSequence].reverse();

    const isCorrect =
      expected.length === userResponse.length &&
      expected.every((v, i) => v === userResponse[i]);

    if (isCorrect) {
      this.totalCorrectTrials += 1;
      this.corsiSpan = Math.max(this.corsiSpan, this.currentLength);
    }

    this.trials.push({
      trialIndex: this.trials.length,
      isScored: true,
      condition: `${this.direction}_L${this.currentLength}_T${this.trialInLength}`,
      stimulus: presentedSequence.join('-'),
      expectedResponse: expected.join('-'),
      actualResponse: userResponse.join('-'),
      isCorrect,
      inputDevice,
      reactionTimeMs,
      timestampOffsetMs,
    });

    if (this.trialInLength === 1) {
      this.trial1Passed = isCorrect;
      this.trialInLength = 2;
      return {
        isCorrect,
        terminated: false,
        nextLength: this.currentLength,
        nextTrial: 2,
      };
    }

    // Trial 2 completed
    if (this.trial1Passed || isCorrect) {
      if (this.currentLength >= 9) {
        this.terminated = true;
      } else {
        this.currentLength += 1;
        this.trialInLength = 1;
        this.trial1Passed = false;
      }
    } else {
      // 2-Strike immediate termination
      this.terminated = true;
    }

    return {
      isCorrect,
      terminated: this.terminated,
      nextLength: this.currentLength,
      nextTrial: this.trialInLength,
    };
  }
}
