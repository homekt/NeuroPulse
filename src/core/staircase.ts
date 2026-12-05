/**
 * 程式名稱：staircase.ts
 * 生成日期：2026-12-05
 * 生成時間：15:43
 * 程式用途：實作對稱乘除階梯法（Symmetric Staircase）控制器與幾何平均數計算
 */

export interface StaircaseOptions {
  initialValue?: number;
  minValue?: number;
  maxValue?: number;
  stepRatio?: number;
}

function round9(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

export class SymmetricStaircase {
  public readonly minValue: number;
  public readonly maxValue: number;
  public readonly stepRatio: number;
  private currentValue: number;

  constructor(options: StaircaseOptions = {}) {
    this.minValue = options.minValue ?? 60;
    this.maxValue = options.maxValue ?? 600;
    this.stepRatio = options.stepRatio ?? 1.15;
    this.currentValue = options.initialValue ?? 180;
  }

  public getCurrent(): number {
    return this.currentValue;
  }

  public next(isCorrect: boolean): number {
    if (isCorrect) {
      this.currentValue = round9(Math.min(this.maxValue, this.currentValue * this.stepRatio));
    } else {
      this.currentValue = round9(Math.max(this.minValue, this.currentValue / this.stepRatio));
    }
    return this.currentValue;
  }

  public reset(value = 180): void {
    this.currentValue = Math.min(this.maxValue, Math.max(this.minValue, value));
  }
}

export function geometricMean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let logSum = 0;
  for (const v of values) {
    if (v <= 0) {
      throw new Error('geometricMean requires strictly positive numbers');
    }
    logSum += Math.log(v);
  }
  return Math.exp(logSum / values.length);
}
