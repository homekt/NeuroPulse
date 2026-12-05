/**
 * 程式名稱：View.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:26
 * 程式用途：依 Stitch Focus Arena 設計實作 MOT 多目標追蹤介面，支援隨時暫停凍結球體、放棄與返回主畫面
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FrameClock } from '../../core/clock';
import { classifyPointerEvent, computeInputProfile, InputTracker } from '../../core/input';
import { SessionStateMachine } from '../../core/stateMachine';
import type { InputDevice, SessionPhase, SessionRecord } from '../../core/types';
import { db } from '../../storage/db';
import { ModuleInfoAndHistory } from '../../ui/ModuleInfoAndHistory';
import { OrientationGuard } from '../../ui/OrientationGuard';
import { PauseOverlay } from '../../ui/PauseOverlay';
import { SessionControlBar } from '../../ui/SessionControlBar';
import { SessionSummaryCard } from '../../ui/SessionSummaryCard';
import {
  createMotBalls,
  MOT_BALL_RADIUS,
  MOT_TOTAL_TRIALS,
  MOT_WORLD_H,
  MOT_WORLD_W,
  MotSessionEngine,
  stepMotPhysics,
  type MotBall,
} from './engine';

export interface MotViewProps {
  readonly onPhaseChange: (phase: SessionPhase) => void;
  readonly onSessionSaved?: () => void;
  readonly onReturnHome: () => void;
}

type TrialSubPhase = 'CUE' | 'MOVE' | 'QUERY' | 'FEEDBACK';

function buildGridBackground(): HTMLCanvasElement | OffscreenCanvas {
  const off: HTMLCanvasElement | OffscreenCanvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(MOT_WORLD_W, MOT_WORLD_H)
      : Object.assign(document.createElement('canvas'), {
          width: MOT_WORLD_W,
          height: MOT_WORLD_H,
        });
  const ctx = off.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (ctx) {
    ctx.fillStyle = '#F7F9FC';
    ctx.fillRect(0, 0, MOT_WORLD_W, MOT_WORLD_H);
    ctx.strokeStyle = '#E6E8EB';
    ctx.lineWidth = 1;
    for (let x = 60; x < MOT_WORLD_W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, MOT_WORLD_H);
      ctx.stroke();
    }
    for (let y = 60; y < MOT_WORLD_H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(MOT_WORLD_W, y);
      ctx.stroke();
    }
  }
  return off;
}

export const MotView: React.FC<MotViewProps> = ({
  onPhaseChange,
  onSessionSaved,
  onReturnHome,
}) => {
  const [totalBalls, setTotalBalls] = useState(10);
  const [targetCount, setTargetCount] = useState(4);
  const [phase, setPhase] = useState<SessionPhase>('IDLE');
  const [trialIndex, setTrialIndex] = useState(0);
  const [subPhase, setSubPhase] = useState<TrialSubPhase>('CUE');
  const [currentSpeed, setCurrentSpeed] = useState(180);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [lastFeedback, setLastFeedback] = useState<string>('');
  const [lastSummary, setLastSummary] = useState<SessionRecord | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | OffscreenCanvas | null>(null);
  const ballsRef = useRef<MotBall[]>([]);
  const subPhaseRef = useRef<TrialSubPhase>('CUE');
  const selectedIdsRef = useRef<number[]>([]);
  const queryStartT0Ref = useRef<number>(0);
  const queryDeviceRef = useRef<InputDevice>('mouse');

  const smRef = useRef<SessionStateMachine | null>(null);
  const clockRef = useRef<FrameClock | null>(null);
  const inputRef = useRef<InputTracker | null>(null);
  const engineRef = useRef<MotSessionEngine | null>(null);
  const startedAtRef = useRef<string>('');
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const subStageStartedAtRef = useRef<number>(0);
  const subStageTotalMsRef = useRef<number>(0);
  const subStageRemainingMsRef = useRef<number>(0);

  subPhaseRef.current = subPhase;
  selectedIdsRef.current = selectedIds;

  const clearScheduledWork = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    const sm = new SessionStateMachine();
    const clock = new FrameClock();
    const input = new InputTracker();
    smRef.current = sm;
    clockRef.current = clock;
    inputRef.current = input;
    bgCanvasRef.current = buildGridBackground();

    const unsub = sm.subscribe((p) => {
      setPhase(p);
      onPhaseChange(p);
    });

    return () => {
      unsub();
      clearScheduledWork();
      clock.stopMonitoring();
      sm.dispose();
    };
  }, [clearScheduledWork, onPhaseChange]);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (bgCanvasRef.current) {
      ctx.drawImage(bgCanvasRef.current as CanvasImageSource, 0, 0);
    } else {
      ctx.fillStyle = '#F7F9FC';
      ctx.fillRect(0, 0, MOT_WORLD_W, MOT_WORLD_H);
    }

    const sp = subPhaseRef.current;
    const selectedSet = new Set(selectedIdsRef.current);

    for (const ball of ballsRef.current) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, MOT_BALL_RADIUS, 0, Math.PI * 2);

      if (sp === 'CUE' && ball.isTarget) {
        ctx.fillStyle = '#FDBA74';
      } else if (sp === 'FEEDBACK') {
        if (ball.isTarget && selectedSet.has(ball.id)) {
          ctx.fillStyle = '#43655A';
        } else if (ball.isTarget) {
          ctx.fillStyle = '#FDBA74';
        } else if (selectedSet.has(ball.id)) {
          ctx.fillStyle = '#BA1A1A';
        } else {
          ctx.fillStyle = '#1E3A5F';
        }
      } else if (sp === 'QUERY' && selectedSet.has(ball.id)) {
        ctx.fillStyle = '#6B8E82';
      } else {
        ctx.fillStyle = '#1E3A5F';
      }

      ctx.fill();
      ctx.lineWidth = selectedSet.has(ball.id) ? 4 : 2;
      ctx.strokeStyle = selectedSet.has(ball.id) ? '#022448' : '#FFFFFF';
      ctx.stroke();
    }
  }, []);

  const finalizeSession = useCallback(
    async (nextSpeed: number) => {
      const sm = smRef.current;
      const clock = clockRef.current;
      const engine = engineRef.current;
      if (!sm || !clock || !engine) return;

      clock.stopMonitoring();
      if (clock.hadFrameDrop) sm.markFrameDrop();
      if (clock.hadVisibilityHidden) sm.markVisibilityHidden();

      const durationMs = sm.finish();
      const trials = engine.getTrials();
      const rts = trials
        .map((t) => t.reactionTimeMs)
        .filter((v): v is number => v !== null);
      const record: SessionRecord = {
        sessionId: crypto.randomUUID(),
        moduleId: 'mot',
        variant: `M${totalBalls}_T${targetCount}`,
        startedAt: startedAtRef.current,
        durationMs,
        inputProfile: computeInputProfile(trials),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        primaryMetricName: 'last6GeoMeanSpeedPxPerSec',
        primaryMetricValue: engine.getLast6GeoMeanSpeedPxPerSec(),
        accuracy: engine.getAccuracy(),
        meanReactionTimeMs:
          rts.length > 0 ? rts.reduce((a, b) => a + b, 0) / rts.length : null,
        qualityFlags: sm.getQualityFlags(),
        metadata: {
          totalBalls,
          targetCount,
          finalSpeedPxPerSec: nextSpeed,
        },
        trials,
      };
      await db.sessions.add(record);
      setLastSummary(record);
      setHistoryRefresh((c) => c + 1);
      onSessionSaved?.();
    },
    [onSessionSaved, targetCount, totalBalls],
  );

  const startMovePhase = useCallback(
    (durationMs: number) => {
      setSubPhase('MOVE');
      subPhaseRef.current = 'MOVE';
      let lastTs = performance.now();
      subStageStartedAtRef.current = lastTs;
      subStageTotalMsRef.current = durationMs;

      const animate = (now: number): void => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;
        const dt = (now - lastTs) / 1000;
        lastTs = now;
        stepMotPhysics(ballsRef.current, dt);
        drawScene();

        if (now - subStageStartedAtRef.current < subStageTotalMsRef.current) {
          rafRef.current = requestAnimationFrame(animate);
        } else {
          setSubPhase('QUERY');
          subPhaseRef.current = 'QUERY';
          queryStartT0Ref.current = performance.now();
          drawScene();
        }
      };

      rafRef.current = requestAnimationFrame(animate);
    },
    [drawScene],
  );

  const startCuePhase = useCallback(
    (durationMs: number) => {
      setSubPhase('CUE');
      subPhaseRef.current = 'CUE';
      subStageStartedAtRef.current = performance.now();
      subStageTotalMsRef.current = durationMs;
      drawScene();

      timerRef.current = window.setTimeout(() => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;
        startMovePhase(8000);
      }, durationMs);
    },
    [drawScene, startMovePhase],
  );

  const beginTrial = useCallback(
    (idx: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      const speed = engine.getCurrentSpeed();
      setTrialIndex(idx);
      setCurrentSpeed(speed);
      setSelectedIds([]);
      selectedIdsRef.current = [];
      setLastFeedback('');
      ballsRef.current = createMotBalls(totalBalls, targetCount, speed);
      startCuePhase(2000);
    },
    [startCuePhase, targetCount, totalBalls],
  );

  const startFeedbackPhase = useCallback(
    (durationMs: number, nextSpeed: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      setSubPhase('FEEDBACK');
      subPhaseRef.current = 'FEEDBACK';
      subStageStartedAtRef.current = performance.now();
      subStageTotalMsRef.current = durationMs;
      drawScene();

      const completedCount = engine.getTrials().length;
      timerRef.current = window.setTimeout(() => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;
        if (completedCount >= MOT_TOTAL_TRIALS) {
          void finalizeSession(nextSpeed);
        } else {
          beginTrial(completedCount);
        }
      }, durationMs);
    },
    [beginTrial, drawScene, finalizeSession],
  );

  const handlePauseToggle = useCallback(() => {
    const sm = smRef.current;
    const clock = clockRef.current;
    if (!sm || !clock) return;

    if (sm.getPhase() === 'RUNNING') {
      const elapsed = performance.now() - subStageStartedAtRef.current;
      subStageRemainingMsRef.current = Math.max(100, subStageTotalMsRef.current - elapsed);
      clearScheduledWork();
      clock.stopMonitoring();
      sm.pause();
    } else if (sm.getPhase() === 'PAUSED') {
      clock.startMonitoring();
      sm.resume();
      const sp = subPhaseRef.current;
      if (sp === 'CUE') {
        startCuePhase(subStageRemainingMsRef.current);
      } else if (sp === 'MOVE') {
        startMovePhase(subStageRemainingMsRef.current);
      } else if (sp === 'QUERY') {
        queryStartT0Ref.current = performance.now();
        drawScene();
      } else if (sp === 'FEEDBACK') {
        const nextSpd = engineRef.current?.getCurrentSpeed() ?? 180;
        startFeedbackPhase(subStageRemainingMsRef.current, nextSpd);
      }
    }
  }, [clearScheduledWork, drawScene, startCuePhase, startFeedbackPhase, startMovePhase]);

  const handleAbandon = useCallback(() => {
    clearScheduledWork();
    clockRef.current?.stopMonitoring();
    smRef.current?.reset();
    engineRef.current = null;
    ballsRef.current = [];
    setSelectedIds([]);
    setLastFeedback('');
    setLastSummary(null);
  }, [clearScheduledWork]);

  const handleReturnHomeSafe = useCallback(() => {
    handleAbandon();
    onReturnHome();
  }, [handleAbandon, onReturnHome]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') {
        const cur = smRef.current?.getPhase();
        if (cur === 'RUNNING' || cur === 'PAUSED') {
          e.preventDefault();
          handlePauseToggle();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePauseToggle]);

  const handleStart = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const input = inputRef.current;
    if (!sm || !clock || !input) return;

    clearScheduledWork();
    input.reset();
    input.recordControlInteraction(classifyPointerEvent(e));
    clock.resetQualityFlags();
    engineRef.current = new MotSessionEngine();
    setLastSummary(null);
    startedAtRef.current = new Date().toISOString();

    clock.startMonitoring();
    sm.startRunning();
    beginTrial(0);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (phase !== 'RUNNING' || subPhase !== 'QUERY') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = MOT_WORLD_W / rect.width;
    const scaleY = MOT_WORLD_H / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;

    queryDeviceRef.current = classifyPointerEvent(e);

    for (const ball of ballsRef.current) {
      if (Math.hypot(px - ball.x, py - ball.y) <= MOT_BALL_RADIUS * 1.35) {
        setSelectedIds((prev) => {
          const exists = prev.includes(ball.id);
          const next = exists
            ? prev.filter((id) => id !== ball.id)
            : prev.length < targetCount
              ? [...prev, ball.id]
              : prev;
          selectedIdsRef.current = next;
          drawScene();
          return next;
        });
        break;
      }
    }
  };

  const handleConfirmQuery = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const sm = smRef.current;
    const input = inputRef.current;
    const engine = engineRef.current;
    if (!sm || !input || !engine || subPhase !== 'QUERY') return;
    if (selectedIds.length !== targetCount) return;

    input.recordControlInteraction(classifyPointerEvent(e));
    const device = queryDeviceRef.current;
    const rt = Math.max(0, performance.now() - queryStartT0Ref.current);
    input.captureResponse(device, queryStartT0Ref.current, true);

    const targetIds = ballsRef.current.filter((b) => b.isTarget).map((b) => b.id);
    const { isCorrect, nextSpeed } = engine.recordTrial(
      selectedIds,
      targetIds,
      device,
      rt,
      sm.getDurationMs(),
    );

    setLastFeedback(isCorrect ? '完全命中目標！速度提升' : '部分未命中，速度下調');
    startFeedbackPhase(1500, nextSpeed);
  };

  const subPhaseLabel =
    subPhase === 'CUE'
      ? '記住橙色目標球'
      : subPhase === 'MOVE'
        ? '追蹤移動中...'
        : subPhase === 'QUERY'
          ? `點選 ${selectedIds.length}/${targetCount} 顆目標球`
          : lastFeedback;

  return (
    <section aria-label="多目標追蹤訓練" className="max-w-5xl mx-auto space-y-5">
      <OrientationGuard moduleLabel="多目標追蹤 MOT" />

      <SessionControlBar
        moduleTitle="2. 多目標追蹤（MOT）"
        variantBadge={`${totalBalls} 球 · ${targetCount} 目標`}
        phase={phase}
        onReturnHome={handleReturnHomeSafe}
        onPauseToggle={handlePauseToggle}
        onAbandon={handleAbandon}
        statusItems={[
          { label: '試次', value: `${trialIndex + 1} / ${MOT_TOTAL_TRIALS}`, tone: 'primary' },
          { label: '速率', value: `${currentSpeed.toFixed(1)} px/s`, tone: 'neutral' },
          { label: '階段', value: subPhaseLabel, tone: 'accent' },
        ]}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="總球數"
              value={totalBalls}
              onChange={(e) => setTotalBalls(Number(e.target.value))}
              className="min-h-12 px-3 rounded-xl border border-[#c4c6cf] bg-[#f7f9fc] text-sm font-semibold"
            >
              {[8, 10, 12, 14, 16].map((m) => (
                <option key={m} value={m}>
                  {m} 球
                </option>
              ))}
            </select>
            <select
              aria-label="目標球數"
              value={targetCount}
              onChange={(e) => setTargetCount(Number(e.target.value))}
              className="min-h-12 px-3 rounded-xl border border-[#c4c6cf] bg-[#f7f9fc] text-sm font-semibold"
            >
              {[3, 4, 5, 6].map((t) => (
                <option key={t} value={t}>
                  {t} 顆目標
                </option>
              ))}
            </select>
            <button
              type="button"
              onPointerDown={handleStart}
              className="btn-tactile min-h-12 px-5 rounded-xl bg-brand-primary text-white font-semibold text-sm hover:opacity-95"
            >
              開始訓練
            </button>
          </div>
        }
      />

      <div className="bg-white rounded-2xl border border-[#c4c6cf]/70 p-4 sm:p-6 shadow-studio space-y-4">
        <PauseOverlay
          visible={phase === 'PAUSED'}
          moduleTitle="2. 多目標追蹤（MOT）"
          onResume={handlePauseToggle}
          onAbandon={handleAbandon}
          onReturnHome={handleReturnHomeSafe}
        />

        <div
          className={
            phase === 'PAUSED'
              ? 'hidden'
              : 'w-full overflow-hidden rounded-xl border border-[#c4c6cf]/80 bg-[#f7f9fc]'
          }
        >
          <canvas
            ref={canvasRef}
            width={MOT_WORLD_W}
            height={MOT_WORLD_H}
            onPointerDown={handleCanvasPointerDown}
            className="w-full h-auto block touch-none"
          />
        </div>

        {phase === 'RUNNING' && subPhase === 'QUERY' && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={selectedIds.length !== targetCount}
              onPointerDown={handleConfirmQuery}
              className="btn-tactile min-h-12 px-6 rounded-xl bg-brand-secondary text-white font-semibold text-sm disabled:opacity-40"
            >
              確認選擇（{selectedIds.length}/{targetCount}）
            </button>
          </div>
        )}

        {phase === 'IDLE' && (
          <p className="text-center text-xs text-[#74777f]">
            每回合共 10 試次，追蹤橙色目標球移動 8 秒後指認，系統採對稱階梯法自動調整球速。
          </p>
        )}

        {phase === 'SUMMARY' && lastSummary && (
          <SessionSummaryCard
            qualityFlags={lastSummary.qualityFlags}
            onRestart={handleStart}
            onReturnHome={handleReturnHomeSafe}
            metrics={[
              {
                label: '末六題幾何平均速度',
                value: `${lastSummary.primaryMetricValue.toFixed(2)} px/s`,
                accent: 'primary',
              },
              {
                label: '試次全對率',
                value:
                  lastSummary.accuracy !== null
                    ? `${Math.round(lastSummary.accuracy * 100)}%`
                    : 'N/A',
                accent: 'success',
              },
              {
                label: '輸入歸類',
                value: lastSummary.inputProfile,
              },
              {
                label: '最後階梯速率',
                value: `${Number(lastSummary.metadata.finalSpeedPxPerSec ?? 180).toFixed(1)} px/s`,
              },
            ]}
          />
        )}
      </div>

      <ModuleInfoAndHistory
        moduleId="mot"
        phase={phase}
        refreshTrigger={historyRefresh}
        onHistoryChanged={onSessionSaved}
      />
    </section>
  );
};
