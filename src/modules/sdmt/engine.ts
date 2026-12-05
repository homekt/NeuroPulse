/**
 * 程式名稱：engine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:52
 * 程式用途：實作符號數字模態測驗（SDMT）12 組 SVG 幾何符號庫、9 對 1 動態雙射與 90 秒計分引擎
 */

import type { TrialRecord } from '../../core/types';
import { shuffleArray } from '../schulte/engine';

export const SDMT_DURATION_MS = 90_000;
export const SDMT_PRACTICE_COUNT = 6;

export type SdmtSymbolId =
  | 'circle'
  | 'triangle'
  | 'square'
  | 'diamond'
  | 'cross'
  | 'star'
  | 'hexagon'
  | 'ring'
  | 'chevron'
  | 'hourglass'
  | 'crescent'
  | 'trapezoid';

export interface SdmtSymbolSpec {
  id: SdmtSymbolId;
  label: string;
}

export const SDMT_SYMBOLS: readonly SdmtSymbolSpec[] = [
  { id: 'circle', label: '實心圓' },
  { id: 'triangle', label: '三角形' },
  { id: 'square', label: '正方形' },
  { id: 'diamond', label: '菱形' },
  { id: 'cross', label: '十字' },
  { id: 'star', label: '星形' },
  { id: 'hexagon', label: '六邊形' },
  { id: 'ring', label: '雙環' },
  { id: 'chevron', label: '折線角' },
  { id: 'hourglass', label: '沙漏' },
  { id: 'crescent', label: '半月' },
  { id: 'trapezoid', label: '梯形' },
];

export interface SdmtKeyPair {
  symbolId: SdmtSymbolId;
  digit: number;
}

export function generateSdmtKey(rng: () => number = Math.random): SdmtKeyPair[] {
  const chosenSymbols = shuffleArray(SDMT_SYMBOLS, rng).slice(0, 9);
  const digits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
  return chosenSymbols.map((sym, i) => ({
    symbolId: sym.id,
    digit: digits[i]!,
  }));
}

export function pickNextSymbol(
  keyPairs: readonly SdmtKeyPair[],
  prevSymbolId: SdmtSymbolId | null,
  rng: () => number = Math.random,
): SdmtKeyPair {
  const pool =
    prevSymbolId && keyPairs.length > 1
      ? keyPairs.filter((p) => p.symbolId !== prevSymbolId)
      : keyPairs;
  const idx = Math.floor(rng() * pool.length);
  return pool[idx]!;
}

export interface SdmtMetrics {
  correctCount: number;
  errorCount: number;
  totalAttempted: number;
  accuracy: number;
  meanReactionTimeMs: number | null;
}

export function computeSdmtMetrics(trials: readonly TrialRecord[]): SdmtMetrics {
  const scored = trials.filter((t) => t.isScored);
  const correctCount = scored.filter((t) => t.isCorrect).length;
  const errorCount = scored.length - correctCount;
  const totalAttempted = scored.length;
  const accuracy = totalAttempted > 0 ? correctCount / totalAttempted : 0;

  const rts = scored
    .map((t) => t.reactionTimeMs)
    .filter((v): v is number => v !== null);
  const meanReactionTimeMs =
    rts.length > 0 ? rts.reduce((a, b) => a + b, 0) / rts.length : null;

  return {
    correctCount,
    errorCount,
    totalAttempted,
    accuracy,
    meanReactionTimeMs,
  };
}
