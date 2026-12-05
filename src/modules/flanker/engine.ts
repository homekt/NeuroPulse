/**
 * 程式名稱：engine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:52
 * 程式用途：實作側翼任務（六種左右均衡 60 題、幀鎖定 200ms 閃現與 flankerEffectMs 計算）引擎
 */

import type { TrialRecord } from '../../core/types';
import { shuffleArray } from '../schulte/engine';

export type FlankerDirection = 'left' | 'right';
export type FlankerCondition = 'congruent' | 'incongruent' | 'neutral';

export const FLANKER_FIXATION_MS = 500;
export const FLANKER_STIMULUS_MS = 200;
export const FLANKER_BLANK_MS = 1300;
export const FLANKER_RESPONSE_WINDOW_MS = FLANKER_STIMULUS_MS + FLANKER_BLANK_MS; // 1500ms
export const FLANKER_ITI_MS = 400;
export const FLANKER_MIN_VALID_RT_MS = 150;

export interface FlankerStimulus {
  stimulus: '>>>>>' | '<<<<<' | '<<><<' | '>><>>' | '-->--' | '--<--';
  condition: FlankerCondition;
  expectedDirection: FlankerDirection;
}

const FLANKER_SPECS: readonly FlankerStimulus[] = [
  { stimulus: '>>>>>', condition: 'congruent', expectedDirection: 'right' },
  { stimulus: '<<<<<', condition: 'congruent', expectedDirection: 'left' },
  { stimulus: '<<><<', condition: 'incongruent', expectedDirection: 'right' },
  { stimulus: '>><>>', condition: 'incongruent', expectedDirection: 'left' },
  { stimulus: '-->--', condition: 'neutral', expectedDirection: 'right' },
  { stimulus: '--<--', condition: 'neutral', expectedDirection: 'left' },
];

export function generateFlankerTrials(rng: () => number = Math.random): FlankerStimulus[] {
  const list: FlankerStimulus[] = [];
  for (const spec of FLANKER_SPECS) {
    for (let i = 0; i < 10; i++) {
      list.push({ ...spec });
    }
  }
  return shuffleArray(list, rng);
}

export interface FlankerMetrics {
  flankerEffectMs: number;
  congruentMeanRtMs: number | null;
  incongruentMeanRtMs: number | null;
  accuracy: number;
  meanReactionTimeMs: number | null;
}

export function computeFlankerMetrics(trials: readonly TrialRecord[]): FlankerMetrics {
  const scored = trials.filter((t) => t.isScored);
  const correctCount = scored.filter((t) => t.isCorrect).length;
  const accuracy = scored.length > 0 ? correctCount / scored.length : 0;

  const valid = scored.filter(
    (t) =>
      t.isCorrect &&
      t.reactionTimeMs !== null &&
      t.reactionTimeMs >= FLANKER_MIN_VALID_RT_MS,
  );

  const congRts = valid
    .filter((t) => t.condition === 'congruent')
    .map((t) => t.reactionTimeMs as number);
  const incongRts = valid
    .filter((t) => t.condition === 'incongruent')
    .map((t) => t.reactionTimeMs as number);

  const congMean =
    congRts.length > 0 ? congRts.reduce((a, b) => a + b, 0) / congRts.length : null;
  const incongMean =
    incongRts.length > 0 ? incongRts.reduce((a, b) => a + b, 0) / incongRts.length : null;

  const flankerEffectMs =
    congMean !== null && incongMean !== null ? incongMean - congMean : Number.NaN;

  const allRts = valid.map((t) => t.reactionTimeMs as number);
  const meanReactionTimeMs =
    allRts.length > 0 ? allRts.reduce((a, b) => a + b, 0) / allRts.length : null;

  return {
    flankerEffectMs,
    congruentMeanRtMs: congMean,
    incongruentMeanRtMs: incongMean,
    accuracy,
    meanReactionTimeMs,
  };
}
