/**
 * 程式名稱：flanker.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:52
 * 程式用途：驗證側翼任務 6 種條件均衡、手算驗收測試與從產題到寫入/讀取 IndexedDB 的完整整合鏈路
 */

import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { FrameClock } from '../../core/clock';
import { computeInputProfile, InputTracker } from '../../core/input';
import { SessionStateMachine } from '../../core/stateMachine';
import type { SessionRecord, TrialRecord } from '../../core/types';
import { createDatabase } from '../../storage/db';
import { computeFlankerMetrics, FLANKER_STIMULUS_MS, generateFlankerTrials } from './engine';

describe('Eriksen Flanker Task Engine & Integration', () => {
  it('generates exactly 60 balanced trials (10 per 6 conditions, 30 left / 30 right)', () => {
    const stims = generateFlankerTrials();
    expect(stims).toHaveLength(60);

    const counts = new Map<string, number>();
    let left = 0;
    let right = 0;
    for (const s of stims) {
      counts.set(s.stimulus, (counts.get(s.stimulus) ?? 0) + 1);
      if (s.expectedDirection === 'left') left += 1;
      else right += 1;
    }

    expect(left).toBe(30);
    expect(right).toBe(30);
    for (const sym of ['>>>>>', '<<<<<', '<<><<', '>><>>', '-->--', '--<--']) {
      expect(counts.get(sym)).toBe(10);
    }
  });

  it('passes hand-calculated Case A (always right -> 30/60) and Case B (510 - 430 = +80.0ms)', () => {
    const stims = generateFlankerTrials();
    const caseATrials: TrialRecord[] = stims.map((s, idx) => ({
      trialIndex: idx,
      isScored: true,
      condition: s.condition,
      stimulus: s.stimulus,
      expectedResponse: s.expectedDirection,
      actualResponse: 'right',
      isCorrect: s.expectedDirection === 'right',
      inputDevice: 'keyboard',
      reactionTimeMs: 400,
      timestampOffsetMs: (idx + 1) * 1000,
    }));
    expect(computeFlankerMetrics(caseATrials).accuracy).toBe(0.5);

    const caseBTrials: TrialRecord[] = [
      {
        trialIndex: 0,
        isScored: true,
        condition: 'congruent',
        stimulus: '>>>>>',
        expectedResponse: 'right',
        actualResponse: 'right',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 430,
        timestampOffsetMs: 430,
      },
      {
        trialIndex: 1,
        isScored: true,
        condition: 'incongruent',
        stimulus: '<<><<',
        expectedResponse: 'right',
        actualResponse: 'right',
        isCorrect: true,
        inputDevice: 'keyboard',
        reactionTimeMs: 510,
        timestampOffsetMs: 1400,
      },
    ];
    expect(computeFlankerMetrics(caseBTrials).flankerEffectMs).toBe(80);
  });

  it('executes full end-to-end integration from trial generation through IndexedDB persistence', async () => {
    const testDb = createDatabase(`flanker-e2e-${Math.random().toString(36).slice(2)}`);
    await testDb.open();

    let fakeNow = 0;
    const clock = new FrameClock({
      now: () => fakeNow,
      raf: (cb) => {
        fakeNow += 16.67;
        cb(fakeNow);
        return 1;
      },
      caf: () => undefined,
      visibilityTarget: null,
    });
    expect(clock.msToFrames(FLANKER_STIMULUS_MS)).toBe(12);

    const sm = new SessionStateMachine({ now: () => fakeNow, visibilityTarget: null });
    const input = new InputTracker(() => fakeNow);
    input.recordControlInteraction('mouse'); // UI Start button ignored

    const stimuli = generateFlankerTrials(() => 0.42);
    const trials: TrialRecord[] = [];
    sm.startRunning();

    for (let i = 0; i < stimuli.length; i++) {
      const stim = stimuli[i]!;
      let t0 = 0;
      clock.scheduleFrame((frameT0) => {
        t0 = frameT0;
      });
      const rt = stim.condition === 'incongruent' ? 500 : stim.condition === 'congruent' ? 420 : 450;
      fakeNow += rt;
      const cap = input.captureResponse('keyboard', t0, true);
      trials.push({
        trialIndex: i,
        isScored: true,
        condition: stim.condition,
        stimulus: stim.stimulus,
        expectedResponse: stim.expectedDirection,
        actualResponse: stim.expectedDirection,
        isCorrect: true,
        inputDevice: cap.device,
        reactionTimeMs: cap.reactionTimeMs,
        timestampOffsetMs: sm.getDurationMs(),
      });
    }

    const durationMs = sm.finish();
    const metrics = computeFlankerMetrics(trials);
    const sessionId = crypto.randomUUID();
    const record: SessionRecord = {
      sessionId,
      moduleId: 'flanker',
      variant: 'balanced_60',
      startedAt: '2026-12-05T08:30:00.000Z',
      durationMs,
      inputProfile: computeInputProfile(trials),
      viewportWidth: 1440,
      viewportHeight: 900,
      primaryMetricName: 'flankerEffectMs',
      primaryMetricValue: metrics.flankerEffectMs,
      accuracy: metrics.accuracy,
      meanReactionTimeMs: metrics.meanReactionTimeMs,
      qualityFlags: sm.getQualityFlags(),
      metadata: {},
      trials,
    };

    await testDb.sessions.add(record);
    const stored = await testDb.sessions.where('sessionId').equals(sessionId).first();

    expect(stored).toBeDefined();
    expect(stored!.trials).toHaveLength(60);
    expect(stored!.inputProfile).toBe('keyboard');
    expect(stored!.primaryMetricValue).toBeCloseTo(80, 5);
    expect(stored!.accuracy).toBe(1);
    sm.dispose();
  });
});
