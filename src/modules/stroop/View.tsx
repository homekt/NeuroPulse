/**
 * 程式名稱：View.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:28
 * 程式用途：依 Stitch Focus Arena 設計實作史楚普測驗介面，支援隨時暫停、放棄與返回主畫面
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
  computeStroopMetrics,
  generateStroopTrials,
  STROOP_COLOR_META,
  STROOP_RESPONSE_WINDOW_MS,
  type StroopColor,
  type StroopStimulus,
} from './engine';

export interface StroopViewProps {
  readonly onPhaseChange: (phase: SessionPhase) => void;
  readonly onSessionSaved?: () => void;
  readonly onReturnHome: () => void;
}

const INK_TEXT_CLASS: Record<StroopColor, string> = {
  red: 'text-red-600',
  green: 'text-green-600',
  blue: 'text-blue-600',
  yellow: 'text-amber-500',
};

const KEY_TO_COLOR: Record<string, StroopColor> = {
  KeyR: 'red',
  Digit1: 'red',
  KeyG: 'green',
  Digit2: 'green',
  KeyB: 'blue',
  Digit3: 'blue',
  KeyY: 'yellow',
  Digit4: 'yellow',
};

export const StroopView: React.FC<StroopViewProps> = ({
  onPhaseChange,
  onSessionSaved,
  onReturnHome,
}) => {
  const [phase, setPhase] = useState<SessionPhase>('IDLE');
  const [stimuli, setStimuli] = useState<StroopStimulus[]>([]);
  const [trialIdx, setTrialIdx] = useState(0);
  const [showFixation, setShowFixation] = useState(true);
  const [lastSummary, setLastSummary] = useState<SessionRecord | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const smRef = useRef<SessionStateMachine | null>(null);
  const clockRef = useRef<FrameClock | null>(null);
  const inputRef = useRef<InputTracker | null>(null);
  const trialsRef = useRef<TrialRecord[]>([]);
  const stimuliRef = useRef<StroopStimulus[]>([]);
  const trialIdxRef = useRef(0);
  const t0Ref = useRef<number | null>(null);
  const awaitingResponseRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);
  const startedAtRef = useRef('');

  const clearTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    awaitingResponseRef.current = false;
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
    const metrics = computeStroopMetrics(trials);

    const record: SessionRecord = {
      sessionId: crypto.randomUUID(),
      moduleId: 'stroop',
      variant: 'standard_48',
      startedAt: startedAtRef.current,
      durationMs,
      inputProfile: computeInputProfile(trials),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      primaryMetricName: 'stroopEffectMs',
      primaryMetricValue: metrics.stroopEffectMs,
      accuracy: metrics.accuracy,
      meanReactionTimeMs: metrics.meanReactionTimeMs,
      qualityFlags: sm.getQualityFlags(),
      metadata: {
        congruentMeanRtMs: metrics.congruentMeanRtMs,
        incongruentMeanRtMs: metrics.incongruentMeanRtMs,
        validCongruentCount: metrics.validCongruentCount,
        validIncongruentCount: metrics.validIncongruentCount,
      },
      trials,
    };

    await db.sessions.add(record);
    setLastSummary(record);
    setHistoryRefresh((c) => c + 1);
    onSessionSaved?.();
  }, [onSessionSaved]);

  const presentNextTrial = useCallback(
    (idx: number) => {
      const clock = clockRef.current;
      const sm = smRef.current;
      if (!clock || !sm || sm.getPhase() !== 'RUNNING') return;

      if (idx >= stimuliRef.current.length) {
        void finishSession();
        return;
      }

      trialIdxRef.current = idx;
      setTrialIdx(idx);
      setShowFixation(true);
      awaitingResponseRef.current = false;

      timeoutRef.current = window.setTimeout(() => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;
        clock.scheduleFrame((t0) => {
          if (smRef.current?.getPhase() !== 'RUNNING') return;
          t0Ref.current = t0;
          setShowFixation(false);
          awaitingResponseRef.current = true;

          timeoutRef.current = window.setTimeout(() => {
            if (!awaitingResponseRef.current || smRef.current?.getPhase() !== 'RUNNING') return;
            awaitingResponseRef.current = false;
            const stim = stimuliRef.current[idx]!;
            trialsRef.current.push({
              trialIndex: idx,
              isScored: true,
              condition: stim.condition,
              stimulus: `${stim.wordText}:${stim.inkColor}`,
              expectedResponse: stim.inkColor,
              actualResponse: null,
              isCorrect: false,
              inputDevice: null,
              reactionTimeMs: null,
              timestampOffsetMs: sm.getDurationMs(),
            });
            presentNextTrial(idx + 1);
          }, STROOP_RESPONSE_WINDOW_MS);
        });
      }, 450);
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
      presentNextTrial(trialIdxRef.current);
    }
  }, [clearTimers, presentNextTrial]);

  const handleAbandon = useCallback(() => {
    clearTimers();
    clockRef.current?.stopMonitoring();
    smRef.current?.reset();
    stimuliRef.current = [];
    trialsRef.current = [];
    setStimuli([]);
    setTrialIdx(0);
    setShowFixation(true);
    setLastSummary(null);
  }, [clearTimers]);

  const handleReturnHomeSafe = useCallback(() => {
    handleAbandon();
    onReturnHome();
  }, [handleAbandon, onReturnHome]);

  const submitAnswer = useCallback(
    (color: StroopColor, device: InputDevice) => {
      const sm = smRef.current;
      const input = inputRef.current;
      if (!sm || !input || sm.getPhase() !== 'RUNNING' || !awaitingResponseRef.current) {
        return;
      }

      const capture = input.captureResponse(device, t0Ref.current, true);
      awaitingResponseRef.current = false;
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);

      const idx = trialIdxRef.current;
      const stim = stimuliRef.current[idx]!;
      trialsRef.current.push({
        trialIndex: idx,
        isScored: true,
        condition: stim.condition,
        stimulus: `${stim.wordText}:${stim.inkColor}`,
        expectedResponse: stim.inkColor,
        actualResponse: color,
        isCorrect: color === stim.inkColor,
        inputDevice: device,
        reactionTimeMs: capture.reactionTimeMs,
        timestampOffsetMs: sm.getDurationMs(),
      });

      presentNextTrial(idx + 1);
    },
    [presentNextTrial],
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
      const color = KEY_TO_COLOR[e.code];
      if (color) {
        e.preventDefault();
        submitAnswer(color, 'keyboard');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePauseToggle, submitAnswer]);

  const handleStart = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const input = inputRef.current;
    if (!sm || !clock || !input) return;

    clearTimers();
    input.reset();
    input.recordControlInteraction(classifyPointerEvent(e));
    clock.resetQualityFlags();

    const list = generateStroopTrials();
    stimuliRef.current = list;
    setStimuli(list);
    trialsRef.current = [];
    setLastSummary(null);
    startedAtRef.current = new Date().toISOString();

    clock.startMonitoring();
    sm.startRunning();
    presentNextTrial(0);
  };

  const currentStim = stimuli[trialIdx];

  return (
    <section aria-label="史楚普測驗" className="max-w-5xl mx-auto space-y-5">
      <SessionControlBar
        moduleTitle="4. 史楚普測驗（Stroop）"
        variantBadge="標準 48 題"
        phase={phase}
        onReturnHome={handleReturnHomeSafe}
        onPauseToggle={handlePauseToggle}
        onAbandon={handleAbandon}
        statusItems={[
          { label: '進度', value: `${trialIdx + 1} / ${stimuli.length}`, tone: 'primary' },
          { label: '反應窗', value: '2.5s', tone: 'neutral' },
        ]}
        rightSlot={
          <button
            type="button"
            onPointerDown={handleStart}
            className="btn-tactile min-h-12 px-5 rounded-xl bg-brand-primary text-white font-semibold text-sm hover:opacity-95"
          >
            開始測驗（48 題）
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-[#c4c6cf]/70 p-5 sm:p-8 shadow-studio space-y-5">
        <PauseOverlay
          visible={phase === 'PAUSED'}
          moduleTitle="4. 史楚普測驗（Stroop）"
          onResume={handlePauseToggle}
          onAbandon={handleAbandon}
          onReturnHome={handleReturnHomeSafe}
        />

        {phase !== 'PAUSED' && phase !== 'SUMMARY' && (
          <>
            <div className="h-56 rounded-2xl border border-[#c4c6cf]/60 bg-[#f7f9fc] flex items-center justify-center select-none">
              {phase !== 'RUNNING' && (
                <p className="text-[#43474e] text-sm px-4 text-center">
                  忽略文字語義，依「字體墨水顏色」作答（鍵盤 R/G/B/Y 或 1~4，或下方四色按鈕）
                </p>
              )}
              {phase === 'RUNNING' && showFixation && (
                <span className="text-4xl font-bold text-[#74777f]">+</span>
              )}
              {phase === 'RUNNING' && !showFixation && currentStim && (
                <span
                  className={`text-5xl sm:text-6xl font-black tracking-wider ${INK_TEXT_CLASS[currentStim.inkColor]}`}
                >
                  {currentStim.wordText}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(['red', 'green', 'blue', 'yellow'] as const).map((color) => {
                const meta = STROOP_COLOR_META[color];
                return (
                  <button
                    key={color}
                    type="button"
                    disabled={phase !== 'RUNNING'}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      submitAnswer(color, classifyPointerEvent(e));
                    }}
                    className={`btn-tactile min-h-14 rounded-xl font-bold text-base shadow-xs disabled:opacity-40 ${meta.bgClass}`}
                  >
                    {meta.label} ({meta.keyHint})
                  </button>
                );
              })}
            </div>
          </>
        )}

        {phase === 'SUMMARY' && lastSummary && (
          <SessionSummaryCard
            qualityFlags={lastSummary.qualityFlags}
            onRestart={handleStart}
            onReturnHome={handleReturnHomeSafe}
            metrics={[
              {
                label: '干擾效應 Stroop Effect',
                value: Number.isNaN(lastSummary.primaryMetricValue)
                  ? '有效試次不足'
                  : `${lastSummary.primaryMetricValue >= 0 ? '+' : ''}${lastSummary.primaryMetricValue.toFixed(1)} ms`,
                accent: 'primary',
              },
              {
                label: '整體正確率',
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
        moduleId="stroop"
        phase={phase}
        refreshTrigger={historyRefresh}
        onHistoryChanged={onSessionSaved}
      />
    </section>
  );
};
