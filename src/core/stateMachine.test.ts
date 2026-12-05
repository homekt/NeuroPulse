/**
 * 程式名稱：stateMachine.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:46
 * 程式用途：驗證 SessionStateMachine 暫停時長排除與 visibilitychange 品質旗標標記
 */

import { describe, expect, it } from 'vitest';
import { SessionStateMachine } from './stateMachine';

describe('SessionStateMachine', () => {
  it('excludes PAUSED and COUNTDOWN duration from durationMs', () => {
    let fakeNow = 1000;
    const sm = new SessionStateMachine({ now: () => fakeNow, visibilityTarget: null });

    sm.startCountdown();
    fakeNow += 3000; // 3s countdown should NOT count

    sm.startRunning();
    fakeNow += 2500; // 2.5s running

    sm.pause();
    fakeNow += 10000; // 10s paused should NOT count

    sm.resume();
    fakeNow += 1500; // 1.5s running

    const total = sm.finish();
    expect(sm.getPhase()).toBe('SUMMARY');
    expect(total).toBe(4000);
    expect(sm.getDurationMs()).toBe(4000);
  });

  it('sets qualityFlags.hadVisibilityHidden when visibilitychange becomes hidden during RUNNING', () => {
    let fakeNow = 0;
    let state: DocumentVisibilityState = 'visible';
    const listeners = new Set<() => void>();

    const mockTarget = {
      get visibilityState() {
        return state;
      },
      addEventListener(_type: 'visibilitychange', listener: () => void) {
        listeners.add(listener);
      },
      removeEventListener(_type: 'visibilitychange', listener: () => void) {
        listeners.delete(listener);
      },
    };

    const sm = new SessionStateMachine({
      now: () => fakeNow,
      visibilityTarget: mockTarget,
    });

    sm.startRunning();
    expect(sm.getQualityFlags().hadVisibilityHidden).toBe(false);

    state = 'hidden';
    for (const fn of listeners) fn();

    expect(sm.getQualityFlags().hadVisibilityHidden).toBe(true);
    sm.dispose();
  });
});
