/**
 * 程式名稱：engine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:56
 * 程式用途：實作 Dual N-Back（雙通道 6/14 精準匹配分布、部分給分公式與動態升降 N）引擎
 */

import { LETTER_SET, type LetterStimulus } from '../../core/audio';
import type { InputDevice, TrialRecord } from '../../core/types';
import { shuffleArray } from '../schulte/engine';

export const DNB_POSITIONS = [0, 1, 2, 3, 5, 6, 7, 8] as const; // 3x3 grid excluding center (4)
export const DNB_SCORED_COUNT = 20;

export type DualNBackMatchType = 'visual-only' | 'audio-only' | 'dual' | 'none';

export interface DualNBackStimulus {
  trialIndex: number;
  isScored: boolean;
  position: number;
  letter: LetterStimulus;
  visualExpected: boolean;
  audioExpected: boolean;
  matchType: DualNBackMatchType;
}

export interface DualNBackTrialInput {
  trialIndex: number;
  isScored: boolean;
  visualExpected: boolean;
  visualPressed: boolean;
  audioExpected: boolean;
  audioPressed: boolean;
  inputDevice: InputDevice | null;
  reactionTimeMs: number | null;
  timestampOffsetMs: number;
  stimulusLabel: string;
}

export function generateDualNBackSequence(
  n: number,
  rng: () => number = Math.random,
): DualNBackStimulus[] {
  if (n < 1 || n > 9) {
    throw new Error(`N must be between 1 and 9, got ${n}`);
  }

  const sequence: DualNBackStimulus[] = [];

  // N warmup trials (isScored: false)
  for (let i = 0; i < n; i++) {
    const pos = DNB_POSITIONS[Math.floor(rng() * DNB_POSITIONS.length)]!;
    const letter = LETTER_SET[Math.floor(rng() * LETTER_SET.length)]!;
    sequence.push({
      trialIndex: i,
      isScored: false,
      position: pos,
      letter,
      visualExpected: false,
      audioExpected: false,
      matchType: 'none',
    });
  }

  // Exact 20 scored trials quota: 4 visual-only, 4 audio-only, 2 dual, 10 none
  const matchTypes: DualNBackMatchType[] = [
    ...Array<DualNBackMatchType>(4).fill('visual-only'),
    ...Array<DualNBackMatchType>(4).fill('audio-only'),
    ...Array<DualNBackMatchType>(2).fill('dual'),
    ...Array<DualNBackMatchType>(10).fill('none'),
  ];
  const shuffledTypes = shuffleArray(matchTypes, rng);

  for (let j = 0; j < DNB_SCORED_COUNT; j++) {
    const t = n + j;
    const prev = sequence[t - n]!;
    const mType = shuffledTypes[j]!;
    const visualExpected = mType === 'visual-only' || mType === 'dual';
    const audioExpected = mType === 'audio-only' || mType === 'dual';

    let position: number;
    if (visualExpected) {
      position = prev.position;
    } else {
      const otherPositions = DNB_POSITIONS.filter((p) => p !== prev.position);
      position = otherPositions[Math.floor(rng() * otherPositions.length)]!;
    }

    let letter: LetterStimulus;
    if (audioExpected) {
      letter = prev.letter;
    } else {
      const otherLetters = LETTER_SET.filter((l) => l !== prev.letter);
      letter = otherLetters[Math.floor(rng() * otherLetters.length)]!;
    }

    sequence.push({
      trialIndex: t,
      isScored: true,
      position,
      letter,
      visualExpected,
      audioExpected,
      matchType: mType,
    });
  }

  return sequence;
}

export interface DualNBackEvaluation {
  hitsV: number;
  missesV: number;
  falseAlarmsV: number;
  hitsA: number;
  missesA: number;
  falseAlarmsA: number;
  visualScore: number;
  audioScore: number;
  accuracy: number;
  nextN: number;
}

export function evaluateDualNBack(
  trials: readonly DualNBackTrialInput[],
  currentN: number,
): DualNBackEvaluation {
  let hitsV = 0;
  let missesV = 0;
  let falseAlarmsV = 0;
  let hitsA = 0;
  let missesA = 0;
  let falseAlarmsA = 0;

  for (const t of trials) {
    if (!t.isScored) continue;

    if (t.visualExpected && t.visualPressed) hitsV += 1;
    else if (t.visualExpected && !t.visualPressed) missesV += 1;
    else if (!t.visualExpected && t.visualPressed) falseAlarmsV += 1;

    if (t.audioExpected && t.audioPressed) hitsA += 1;
    else if (t.audioExpected && !t.audioPressed) missesA += 1;
    else if (!t.audioExpected && t.audioPressed) falseAlarmsA += 1;
  }

  const denomV = hitsV + missesV + falseAlarmsV;
  const denomA = hitsA + missesA + falseAlarmsA;
  const visualScore = denomV === 0 ? 1 : hitsV / denomV;
  const audioScore = denomA === 0 ? 1 : hitsA / denomA;
  const totalDenom = denomV + denomA;
  const accuracy = totalDenom === 0 ? 1 : (hitsV + hitsA) / totalDenom;

  let nextN = currentN;
  if (accuracy >= 0.8) {
    nextN = Math.min(9, currentN + 1);
  } else if (accuracy < 0.5 && currentN > 1) {
    nextN = currentN - 1;
  }

  return {
    hitsV,
    missesV,
    falseAlarmsV,
    hitsA,
    missesA,
    falseAlarmsA,
    visualScore,
    audioScore,
    accuracy,
    nextN,
  };
}

export function toDualNBackTrialRecords(
  inputs: readonly DualNBackTrialInput[],
): TrialRecord[] {
  return inputs.map((t) => ({
    trialIndex: t.trialIndex,
    isScored: t.isScored,
    condition: `V:${t.visualExpected ? 1 : 0}_A:${t.audioExpected ? 1 : 0}`,
    stimulus: t.stimulusLabel,
    expectedResponse: `V:${t.visualExpected ? 1 : 0},A:${t.audioExpected ? 1 : 0}`,
    actualResponse: `V:${t.visualPressed ? 1 : 0},A:${t.audioPressed ? 1 : 0}`,
    isCorrect: t.visualExpected === t.visualPressed && t.audioExpected === t.audioPressed,
    inputDevice: t.inputDevice,
    reactionTimeMs: t.reactionTimeMs,
    timestampOffsetMs: t.timestampOffsetMs,
  }));
}
