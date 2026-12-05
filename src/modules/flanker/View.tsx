/**
 * 程式名稱：View.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:28
 * 程式用途：依 Stitch Focus Arena 設計實作側翼任務介面，支援隨時暫停、放棄與返回主畫面
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FrameClock } from '../../core/clock';
import { classifyPointerEvent, computeInputProfile, InputTracker } from '../../core/input';
import { SessionStateMachine } from '../../core/stateMachine';
import type { InputDevice, SessionPhase, SessionRecord, TrialRecord } from '../../core/types';
import { db } from '../../storage/db';
import { ModuleInfoAndHistory } from '../../ui/ModuleInfoAndHistory';
import { PauseOverlay } from '../../ui/PauseOverlay';
import { SessionControlBar } from '../../ui/SessionControlBar';
import { SessionSummaryCard } from '../../ui/SessionSummaryCard';
import {
  computeFlankerMetrics,
  FLANKER_FIXATION_MS,
  FLANKER_ITI_MS,
  FLANKER_RESPONSE_WINDOW_MS,
  FLANKER_STIMULUS_MS,
  generateFlankerTrials,
  type FlankerDirection,
  type FlankerStimulus,
} from './engine';

export interface FlankerViewProps {
  readonly onPhaseChange: (phase: SessionPhase) => void;
  readonly onSessionSaved?: () => void;
  readonly onReturnHome: () => void;
}

type StageDisplay = 'IDLE' | 'FIXATION' | 'STIMULUS' | 'BLANK' | 'ITI';

export const FlankerView: React.FC<FlankerViewProps> = ({
  onPhaseChange,
  onSessionSaved,
  onReturnHome,
}) => {
  const [phase, setPhase] = useState<SessionPhase>('IDLE');
  const [stage, setStage] = useState<StageDisplay>('IDLE');
  const [stimuli, setStimuli] = useState<FlankerStimulus[]>([]);
  const [trialIdx, setTrialIdx] = useState(0);
  const [lastSummary, setLastSummary] = useState<SessionRecord | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const smRef = useRef<SessionStateMachine | null>(null);
  const clockRef = useRef<FrameClock | null>(null);
  const inputRef = useRef<InputTracker | null>(null);
  const stimuliRef = useRef<FlankerStimulus[]>([]);
  const trialsRef = useRef<TrialRecord[]>([]);
  const trialIdxRef = useRef(0);
  const t0Ref = useRef<number | null>(null);
  const awaitingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const rafFlashRef = useRef<number | null>(null);
  const startedAtRef = useRef('');

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafFlashRef.current !== null) {
      cancelAnimationFrame(rafFlashRef.current);
      rafFlashRef.current = null;
    }
    awaitingRef.current = false;
  }, []);

  useEffect(() => {
    const sm = new SessionStateMachine();
    const clock = new FrameClock();
    const input = new InputTracker();
    smRef.current = sm;
    clockRef.current = clock;
    inputRef.current = input;

    const unsub = sm.subscribe((p) => {
      setPhase(p);
      onPhaseChange(p);
    });

    return () => {
      unsub();
      clearTimers();
      clock.stopMonitoring();
      sm.dispose();
    };
  }, [clearTimers, onPhaseChange]);

  const finishSession = useCallback(async () => {
    const sm = smRef.current;
    const clock = clockRef.current;
    if (!sm || !clock) return;

    clock.stopMonitoring();
    if (clock.hadFrameDrop) sm.markFrameDrop();
    if (clock.hadVisibilityHidden) sm.markVisibilityHidden();

    const durationMs = sm.finish();
    const trials = trialsRef.current;
    const metrics = computeFlankerMetrics(trials);

    const record: SessionRecord = {
      sessionId: crypto.randomUUID(),
      moduleId: 'flanker',
      variant: 'balanced_60',
      startedAt: startedAtRef.current,
      durationMs,
      inputProfile: computeInputProfile(trials),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      primaryMetricName: 'flankerEffectMs',
      primaryMetricValue: metrics.flankerEffectMs,
      accuracy: metrics.accuracy,
      meanReactionTimeMs: metrics.meanReactionTimeMs,
      qualityFlags: sm.getQualityFlags(),
      metadata: {
        congruentMeanRtMs: metrics.congruentMeanRtMs,
        incongruentMeanRtMs: metrics.incongruentMeanRtMs,
      },
      trials,
    };

    await db.sessions.add(record);
    setStage('IDLE');
    setLastSummary(record);
    setHistoryRefresh((c) => c + 1);
    onSessionSaved?.();
  }, [onSessionSaved]);

  const runTrial = useCallback(
    (idx: number) => {
      const sm = smRef.current;
      const clock = clockRef.current;
      if (!sm || !clock || sm.getPhase() !== 'RUNNING') return;

      if (idx >= stimuliRef.current.length) {
        void finishSession();
        return;
      }

      trialIdxRef.current = idx;
      setTrialIdx(idx);
      setStage('FIXATION');
      awaitingRef.current = false;

      timerRef.current = window.setTimeout(() => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;

        const targetFrames = clock.msToFrames(FLANKER_STIMULUS_MS);
        clock.scheduleFrame((t0) => {
          if (smRef.current?.getPhase() !== 'RUNNING') return;
          t0Ref.current = t0;
          setStage('STIMULUS');
          awaitingRef.current = true;

          let frameCount = 0;
          const countFrames = (): void => {
            if (smRef.current?.getPhase() !== 'RUNNING') return;
            frameCount += 1;
            if (frameCount >= targetFrames) {
              if (awaitingRef.current) {
                setStage('BLANK');
              }
            } else {
              rafFlashRef.current = requestAnimationFrame(countFrames);
            }
          };
          rafFlashRef.current = requestAnimationFrame(countFrames);

          timerRef.current = window.setTimeout(() => {
            if (!awaitingRef.current || smRef.current?.getPhase() !== 'RUNNING') return;
            awaitingRef.current = false;
            const stim = stimuliRef.current[idx]!;
            trialsRef.current.push({
              trialIndex: idx,
              isScored: true,
              condition: stim.condition,
              stimulus: stim.stimulus,
              expectedResponse: stim.expectedDirection,
              actualResponse: null,
              isCorrect: false,
              inputDevice: null,
              reactionTimeMs: null,
              timestampOffsetMs: sm.getDurationMs(),
            });
            setStage('ITI');
            timerRef.current = window.setTimeout(() => runTrial(idx + 1), FLANKER_ITI_MS);
          }, FLANKER_RESPONSE_WINDOW_MS);
        });
      }, FLANKER_FIXATION_MS);
    },
    [finishSession],
  );

  const handlePauseToggle = useCallback(() => {
    const sm = smRef.current;
    const clock = clockRef.current;
    if (!sm || !clock) return;

    if (sm.getPhase() === 'RUNNING') {
      clearTimers();
      clock.stopMonitoring();
      sm.pause();
    } else if (sm.getPhase() === 'PAUSED') {
      clock.startMonitoring();
      sm.resume();
      runTrial(trialIdxRef.current);
    }
  }, [clearTimers, runTrial]);

  const handleAbandon = useCallback(() => {
    clearTimers();
    clockRef.current?.stopMonitoring();
    smRef.current?.reset();
    stimuliRef.current = [];
    trialsRef.current = [];
    setStimuli([]);
    setTrialIdx(0);
    setStage('IDLE');
    setLastSummary(null);
  }, [clearTimers]);

  const handleReturnHomeSafe = useCallback(() => {
    handleAbandon();
    onReturnHome();
  }, [handleAbandon, onReturnHome]);

  const submitDirection = useCallback(
    (dir: FlankerDirection, device: InputDevice) => {
      const sm = smRef.current;
      const input = inputRef.current;
      if (!sm || !input || sm.getPhase() !== 'RUNNING' || !awaitingRef.current) return;

      const capture = input.captureResponse(device, t0Ref.current, true);
      awaitingRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafFlashRef.current !== null) cancelAnimationFrame(rafFlashRef.current);

      const idx = trialIdxRef.current;
      const stim = stimuliRef.current[idx]!;
      trialsRef.current.push({
        trialIndex: idx,
        isScored: true,
        condition: stim.condition,
        stimulus: stim.stimulus,
        expectedResponse: stim.expectedDirection,
        actualResponse: dir,
        isCorrect: dir === stim.expectedDirection,
        inputDevice: device,
        reactionTimeMs: capture.reactionTimeMs,
        timestampOffsetMs: sm.getDurationMs(),
      });

      setStage('ITI');
      timerRef.current = window.setTimeout(() => runTrial(idx + 1), FLANKER_ITI_MS);
    },
    [runTrial],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') {
        const cur = smRef.current?.getPhase();
        if (cur === 'RUNNING' || cur === 'PAUSED') {
          e.preventDefault();
          handlePauseToggle();
          return;
        }
      }
      if (smRef.current?.getPhase() !== 'RUNNING') return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyF') {
        e.preventDefault();
        submitDirection('left', 'keyboard');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyJ') {
        e.preventDefault();
        submitDirection('right', 'keyboard');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePauseToggle, submitDirection]);

  const handleStart = async (e: React.PointerEvent<HTMLButtonElement>): Promise<void> => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const input = inputRef.current;
    if (!sm || !clock || !input) return;

    clearTimers();
    input.reset();
    input.recordControlInteraction(classifyPointerEvent(e));
    clock.resetQualityFlags();
    await clock.calibrate(8);

    const list = generateFlankerTrials();
    stimuliRef.current = list;
    setStimuli(list);
    trialsRef.current = [];
    setLastSummary(null);
    startedAtRef.current = new Date().toISOString();

    clock.startMonitoring();
    sm.startRunning();
    runTrial(0);
  };

  const currentStim = stimuli[trialIdx];

  return (
    <section aria-label="側翼任務訓練" className="max-w-5xl mx-auto space-y-5">
      <SessionControlBar
        moduleTitle="5. 側翼任務（Flanker）"
        variantBadge="左右均衡 60 題"
        phase={phase}
        onReturnHome={handleReturnHomeSafe}
        onPauseToggle={handlePauseToggle}
        onAbandon={handleAbandon}
        statusItems={[
          { label: '進度', value: `${trialIdx + 1} / ${stimuli.length}`, tone: 'primary' },
          { label: '閃現', value: '200ms', tone: 'neutral' },
        ]}
        rightSlot={
          <button
            type="button"
            onPointerDown={(e) => {
              void handleStart(e);
            }}
            className="btn-tactile min-h-12 px-5 rounded-xl bg-brand-primary text-white font-semibold text-sm hover:opacity-95"
          >
            開始測驗（60 題）
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-[#c4c6cf]/70 p-5 sm:p-8 shadow-studio space-y-5">
        <PauseOverlay
          visible={phase === 'PAUSED'}
          moduleTitle="5. 側翼任務（Flanker）"
          onResume={handlePauseToggle}
          onAbandon={handleAbandon}
          onReturnHome={handleReturnHomeSafe}
        />

        {phase !== 'PAUSED' && phase !== 'SUMMARY' && (
          <>
            <div className="h-56 rounded-2xl border border-[#c4c6cf]/60 bg-[#f7f9fc] flex items-center justify-center select-none">
              {phase !== 'RUNNING' && (
                <p className="text-[#43474e] text-sm px-4 text-center">
                  僅依「中央箭頭方向」作答（← / → 鍵、F / J 鍵或下方左右按鈕），刺激閃現 200ms
                </p>
              )}
              {phase === 'RUNNING' && stage === 'FIXATION' && (
                <span className="text-4xl font-bold text-[#74777f]">+</span>
              )}
              {phase === 'RUNNING' && stage === 'STIMULUS' && currentStim && (
                <span className="text-5xl sm:text-6xl font-mono font-black tracking-widest text-brand-primary">
                  {currentStim.stimulus}
                </span>
              )}
              {phase === 'RUNNING' && (stage === 'BLANK' || stage === 'ITI') && (
                <span className="text-sm text-[#74777f]">請作答...</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                disabled={phase !== 'RUNNING'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  submitDirection('left', classifyPointerEvent(e));
                }}
                className="btn-tactile min-h-16 rounded-xl bg-[#f2f4f7] hover:bg-[#e6e8eb] border border-[#c4c6cf] font-bold text-xl text-brand-primary disabled:opacity-40"
              >
                ← 向左 (← / F)
              </button>
              <button
                type="button"
                disabled={phase !== 'RUNNING'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  submitDirection('right', classifyPointerEvent(e));
                }}
                className="btn-tactile min-h-16 rounded-xl bg-[#f2f4f7] hover:bg-[#e6e8eb] border border-[#c4c6cf] font-bold text-xl text-brand-primary disabled:opacity-40"
              >
                向右 → (→ / J)
              </button>
            </div>
          </>
        )}

        {phase === 'SUMMARY' && lastSummary && (
          <SessionSummaryCard
            qualityFlags={lastSummary.qualityFlags}
            onRestart={(e) => {
              void handleStart(e);
            }}
            onReturnHome={handleReturnHomeSafe}
            metrics={[
              {
                label: '側翼干擾效應',
                value: Number.isNaN(lastSummary.primaryMetricValue)
                  ? '有效試次不足'
                  : `${lastSummary.primaryMetricValue >= 0 ? '+' : ''}${lastSummary.primaryMetricValue.toFixed(1)} ms`,
                accent: 'primary',
              },
              {
                label: '正確率',
                value:
                  lastSummary.accuracy !== null
                    ? `${Math.round(lastSummary.accuracy * 100)}%`
                    : 'N/A',
                accent: 'success',
              },
              {
                label: '有效平均反應時',
                value:
                  lastSummary.meanReactionTimeMs !== null
                    ? `${Math.round(lastSummary.meanReactionTimeMs)} ms`
                    : '有效試次不足',
              },
              {
                label: '輸入歸類',
                value: lastSummary.inputProfile,
              },
            ]}
          />
        )}
      </div>

      <ModuleInfoAndHistory
        moduleId="flanker"
        phase={phase}
        refreshTrigger={historyRefresh}
        onHistoryChanged={onSessionSaved}
      />
    </section>
  );
};
