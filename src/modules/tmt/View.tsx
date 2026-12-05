/**
 * 程式名稱：View.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:26
 * 程式用途：依 Stitch Focus Arena 設計實作 TMT-A/B 連線測驗介面，支援隨時暫停、放棄與返回主畫面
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
  generateTmtLayout,
  TMT_HEIGHT,
  TMT_RADIUS,
  TMT_WIDTH,
  type TmtNode,
  type TmtVariant,
} from './engine';

export interface TmtViewProps {
  readonly onPhaseChange: (phase: SessionPhase) => void;
  readonly onSessionSaved?: () => void;
  readonly onReturnHome: () => void;
}

export const TmtView: React.FC<TmtViewProps> = ({
  onPhaseChange,
  onSessionSaved,
  onReturnHome,
}) => {
  const [variant, setVariant] = useState<TmtVariant>('tmt-a');
  const [phase, setPhase] = useState<SessionPhase>('IDLE');
  const [nodes, setNodes] = useState<TmtNode[]>(() => generateTmtLayout('tmt-a'));
  const [nextIndex, setNextIndex] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [lastSummary, setLastSummary] = useState<SessionRecord | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const smRef = useRef<SessionStateMachine | null>(null);
  const clockRef = useRef<FrameClock | null>(null);
  const inputRef = useRef<InputTracker | null>(null);
  const trialsRef = useRef<TrialRecord[]>([]);
  const lastNodeTimeRef = useRef<number>(0);
  const startedAtRef = useRef<string>('');
  const isDraggingRef = useRef(false);
  const startRafRef = useRef<number | null>(null);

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
      if (startRafRef.current !== null) clock.cancelFrame(startRafRef.current);
      clock.stopMonitoring();
      sm.dispose();
    };
  }, [onPhaseChange]);

  useEffect(() => {
    if (phase !== 'RUNNING') return;
    const id = window.setInterval(() => {
      if (smRef.current) setElapsedMs(smRef.current.getDurationMs());
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  const handlePauseToggle = useCallback(() => {
    const sm = smRef.current;
    const clock = clockRef.current;
    if (!sm || !clock) return;
    isDraggingRef.current = false;

    if (sm.getPhase() === 'RUNNING') {
      clock.stopMonitoring();
      sm.pause();
      setElapsedMs(sm.getDurationMs());
    } else if (sm.getPhase() === 'PAUSED') {
      clock.startMonitoring();
      sm.resume();
    }
  }, []);

  const handleAbandon = useCallback(() => {
    const sm = smRef.current;
    const clock = clockRef.current;
    isDraggingRef.current = false;
    if (startRafRef.current !== null && clock) {
      clock.cancelFrame(startRafRef.current);
      startRafRef.current = null;
    }
    clock?.stopMonitoring();
    sm?.reset();
    trialsRef.current = [];
    setNextIndex(0);
    setErrorCount(0);
    setElapsedMs(0);
    setLastSummary(null);
  }, []);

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

  const startSession = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const input = inputRef.current;
    if (!sm || !clock || !input) return;

    if (startRafRef.current !== null) {
      clock.cancelFrame(startRafRef.current);
      startRafRef.current = null;
    }

    input.reset();
    input.recordControlInteraction(classifyPointerEvent(e));
    clock.resetQualityFlags();

    const layout = generateTmtLayout(variant);
    setNodes(layout);
    setNextIndex(0);
    setErrorCount(0);
    setElapsedMs(0);
    setLastSummary(null);
    trialsRef.current = [];
    lastNodeTimeRef.current = 0;
    startedAtRef.current = new Date().toISOString();

    clock.startMonitoring();
    startRafRef.current = clock.scheduleFrame(() => {
      startRafRef.current = null;
      sm.startRunning();
    });
  };

  const handleNodeInteract = async (node: TmtNode, device: InputDevice): Promise<void> => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const input = inputRef.current;
    if (!sm || !clock || !input || sm.getPhase() !== 'RUNNING') return;
    if (node.index < nextIndex) return;

    if (node.index !== nextIndex) {
      setErrorCount((c) => c + 1);
      setWrongIdx(node.index);
      window.setTimeout(() => setWrongIdx(null), 220);
      return;
    }

    const nowOffset = sm.getDurationMs();
    const rt = Math.max(0, nowOffset - lastNodeTimeRef.current);
    lastNodeTimeRef.current = nowOffset;

    input.captureResponse(device, null, true);
    trialsRef.current.push({
      trialIndex: node.index,
      isScored: true,
      condition: variant,
      stimulus: node.label,
      expectedResponse: node.label,
      actualResponse: node.label,
      isCorrect: true,
      inputDevice: device,
      reactionTimeMs: rt,
      timestampOffsetMs: nowOffset,
    });

    const upcoming = nextIndex + 1;
    setNextIndex(upcoming);

    if (upcoming >= nodes.length) {
      isDraggingRef.current = false;
      clock.stopMonitoring();
      if (clock.hadFrameDrop) sm.markFrameDrop();
      if (clock.hadVisibilityHidden) sm.markVisibilityHidden();

      const durationMs = sm.finish();
      const trials = trialsRef.current;
      const rts = trials
        .map((t) => t.reactionTimeMs)
        .filter((v): v is number => v !== null);
      const totalAttempts = nodes.length + errorCount;

      const record: SessionRecord = {
        sessionId: crypto.randomUUID(),
        moduleId: 'tmt',
        variant,
        startedAt: startedAtRef.current,
        durationMs,
        inputProfile: computeInputProfile(trials),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        primaryMetricName: 'completionTimeMs',
        primaryMetricValue: durationMs,
        accuracy: totalAttempts > 0 ? nodes.length / totalAttempts : 1,
        meanReactionTimeMs:
          rts.length > 0 ? rts.reduce((a, b) => a + b, 0) / rts.length : null,
        qualityFlags: sm.getQualityFlags(),
        metadata: {
          errorCount,
        },
        trials,
      };
      await db.sessions.add(record);
      setElapsedMs(durationMs);
      setLastSummary(record);
      setHistoryRefresh((c) => c + 1);
      onSessionSaved?.();
    }
  };

  return (
    <section aria-label="連線測驗訓練" className="max-w-5xl mx-auto space-y-5">
      <SessionControlBar
        moduleTitle="3. 連線測驗（TMT-A / B）"
        variantBadge={variant.toUpperCase()}
        phase={phase}
        onReturnHome={handleReturnHomeSafe}
        onPauseToggle={handlePauseToggle}
        onAbandon={handleAbandon}
        statusItems={[
          { label: '下一個', value: nodes[nextIndex]?.label ?? '完成', tone: 'primary' },
          { label: '進度', value: `${nextIndex} / ${nodes.length}`, tone: 'neutral' },
          { label: '用時', value: `${(elapsedMs / 1000).toFixed(1)}s`, tone: 'neutral' },
          { label: '誤觸', value: String(errorCount), tone: errorCount > 0 ? 'danger' : 'neutral' },
        ]}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="連線測驗變體"
              value={variant}
              onChange={(e) => {
                const next = e.target.value as TmtVariant;
                setVariant(next);
                setNodes(generateTmtLayout(next));
              }}
              className="min-h-12 px-3 rounded-xl border border-[#c4c6cf] bg-[#f7f9fc] text-sm font-semibold"
            >
              <option value="tmt-a">TMT-A (1..25)</option>
              <option value="tmt-b">TMT-B (1-A..12-L-13)</option>
            </select>
            <button
              type="button"
              onPointerDown={startSession}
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
          moduleTitle="3. 連線測驗（TMT-A / B）"
          onResume={handlePauseToggle}
          onAbandon={handleAbandon}
          onReturnHome={handleReturnHomeSafe}
        />

        {(phase === 'IDLE' || phase === 'RUNNING') && (
          <div className="space-y-3">
            <div className="border border-[#c4c6cf]/70 rounded-xl overflow-hidden bg-[#f7f9fc] select-none">
              <svg
                viewBox={`0 0 ${TMT_WIDTH} ${TMT_HEIGHT}`}
                className="w-full h-auto block touch-none"
                onPointerUp={() => {
                  isDraggingRef.current = false;
                }}
              >
                {nodes.slice(0, Math.max(0, nextIndex - 1)).map((node, i) => {
                  const nextNode = nodes[i + 1]!;
                  return (
                    <line
                      key={`line-${node.index}`}
                      x1={node.x}
                      y1={node.y}
                      x2={nextNode.x}
                      y2={nextNode.y}
                      stroke="#43655A"
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                  );
                })}

                {nodes.map((node) => {
                  const isCompleted = phase === 'RUNNING' && node.index < nextIndex;
                  const isWrong = wrongIdx === node.index;
                  return (
                    <g
                      key={node.index}
                      className={phase === 'RUNNING' ? 'cursor-pointer' : 'cursor-default'}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        isDraggingRef.current = true;
                        void handleNodeInteract(node, classifyPointerEvent(e));
                      }}
                      onPointerEnter={(e) => {
                        if (isDraggingRef.current) {
                          void handleNodeInteract(node, classifyPointerEvent(e));
                        }
                      }}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={TMT_RADIUS}
                        fill={
                          isWrong
                            ? '#BA1A1A'
                            : isCompleted
                              ? '#43655A'
                              : node.index === 0
                                ? '#FDBA74'
                                : '#FFFFFF'
                        }
                        stroke="#022448"
                        strokeWidth={2.5}
                      />
                      <text
                        x={node.x}
                        y={node.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={16}
                        fontWeight={700}
                        fill={isWrong || isCompleted ? '#FFFFFF' : '#191C1E'}
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-center text-xs text-[#74777f]">
              {variant === 'tmt-a'
                ? '依序點擊或劃線連接 1 → 2 → ... → 25 · 嚴格零交叉節點佈局'
                : '交替連接數字與字母：1 → A → 2 → B → ... → 12 → L → 13'}
            </p>
          </div>
        )}

        {phase === 'SUMMARY' && lastSummary && (
          <SessionSummaryCard
            qualityFlags={lastSummary.qualityFlags}
            onRestart={startSession}
            onReturnHome={handleReturnHomeSafe}
            metrics={[
              {
                label: `完成時間 (${lastSummary.variant})`,
                value: `${Math.round(lastSummary.primaryMetricValue)} ms`,
                accent: 'primary',
              },
              {
                label: '誤觸次數',
                value: `${String(lastSummary.metadata.errorCount ?? 0)} 次`,
                accent: Number(lastSummary.metadata.errorCount ?? 0) > 0 ? 'danger' : 'success',
              },
              {
                label: '輸入歸類',
                value: lastSummary.inputProfile,
              },
              {
                label: '平均單節點間隔',
                value:
                  lastSummary.meanReactionTimeMs !== null
                    ? `${Math.round(lastSummary.meanReactionTimeMs)} ms`
                    : 'N/A',
              },
            ]}
          />
        )}
      </div>

      <ModuleInfoAndHistory
        moduleId="tmt"
        phase={phase}
        refreshTrigger={historyRefresh}
        onHistoryChanged={onSessionSaved}
      />
    </section>
  );
};
