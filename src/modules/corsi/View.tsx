/**
 * 程式名稱：View.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:31
 * 程式用途：依 Stitch Focus Arena 設計實作科西積木點擊測驗介面，支援隨時暫停、放棄與返回主畫面
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FrameClock } from '../../core/clock';
import { classifyPointerEvent, computeInputProfile, InputTracker } from '../../core/input';
import { SessionStateMachine } from '../../core/stateMachine';
import type { InputDevice, SessionPhase, SessionRecord } from '../../core/types';
import { db } from '../../storage/db';
import { ModuleInfoAndHistory } from '../../ui/ModuleInfoAndHistory';
import { PauseOverlay } from '../../ui/PauseOverlay';
import { SessionControlBar } from '../../ui/SessionControlBar';
import { SessionSummaryCard } from '../../ui/SessionSummaryCard';
import {
  CORSI_BLOCK_SIDE_RATIO,
  CorsiSessionEngine,
  generateCorsiSequence,
  transformCorsiBoard,
  type CorsiBlockCoord,
  type CorsiDirection,
} from './engine';

export interface CorsiViewProps {
  readonly onPhaseChange: (phase: SessionPhase) => void;
  readonly onSessionSaved?: () => void;
  readonly onReturnHome: () => void;
}

const BOARD_SIZE = 500;

export const CorsiView: React.FC<CorsiViewProps> = ({
  onPhaseChange,
  onSessionSaved,
  onReturnHome,
}) => {
  const [direction, setDirection] = useState<CorsiDirection>('forward');
  const [phase, setPhase] = useState<SessionPhase>('IDLE');
  const [blocks, setBlocks] = useState<CorsiBlockCoord[]>(() => transformCorsiBoard(0, false));
  const [litBlockId, setLitBlockId] = useState<number | null>(null);
  const [subStage, setSubStage] = useState<'SHOWING' | 'INPUT' | 'FEEDBACK'>('SHOWING');
  const [currentLength, setCurrentLength] = useState(3);
  const [trialInLength, setTrialInLength] = useState<1 | 2>(1);
  const [userTaps, setUserTaps] = useState<number[]>([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [lastSummary, setLastSummary] = useState<SessionRecord | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const smRef = useRef<SessionStateMachine | null>(null);
  const clockRef = useRef<FrameClock | null>(null);
  const inputRef = useRef<InputTracker | null>(null);
  const engineRef = useRef<CorsiSessionEngine | null>(null);
  const seqRef = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const t0Ref = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef('');
  const subStageRef = useRef(subStage);
  subStageRef.current = subStage;

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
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

  const animateExistingSequence = useCallback((seq: number[]) => {
    tapsRef.current = [];
    setUserTaps([]);
    setSubStage('SHOWING');
    setFeedbackText('');

    let step = 0;
    const showNext = (): void => {
      if (smRef.current?.getPhase() !== 'RUNNING') return;
      if (step >= seq.length) {
        setLitBlockId(null);
        setSubStage('INPUT');
        t0Ref.current = performance.now();
        return;
      }
      setLitBlockId(seq[step]!);
      timerRef.current = window.setTimeout(() => {
        setLitBlockId(null);
        step += 1;
        timerRef.current = window.setTimeout(showNext, 250);
      }, 650);
    };

    timerRef.current = window.setTimeout(showNext, 400);
  }, []);

  const playSequence = useCallback(
    (length: number, trialNum: 1 | 2) => {
      const seq = generateCorsiSequence(length);
      seqRef.current = seq;
      setCurrentLength(length);
      setTrialInLength(trialNum);
      animateExistingSequence(seq);
    },
    [animateExistingSequence],
  );

  const handlePauseToggle = useCallback(() => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const eng = engineRef.current;
    if (!sm || !clock) return;

    if (sm.getPhase() === 'RUNNING') {
      clearTimers();
      setLitBlockId(null);
      clock.stopMonitoring();
      sm.pause();
    } else if (sm.getPhase() === 'PAUSED') {
      clock.startMonitoring();
      sm.resume();
      if (subStageRef.current === 'SHOWING') {
        animateExistingSequence(seqRef.current);
      } else if (subStageRef.current === 'FEEDBACK' && eng) {
        if (eng.isTerminated()) {
          playSequence(eng.getCurrentLength(), eng.getTrialInLength());
        } else {
          playSequence(eng.getCurrentLength(), eng.getTrialInLength());
        }
      } else {
        t0Ref.current = performance.now();
      }
    }
  }, [animateExistingSequence, clearTimers, playSequence]);

  const handleAbandon = useCallback(() => {
    clearTimers();
    setLitBlockId(null);
    clockRef.current?.stopMonitoring();
    smRef.current?.reset();
    engineRef.current = null;
    seqRef.current = [];
    tapsRef.current = [];
    setUserTaps([]);
    setFeedbackText('');
    setLastSummary(null);
  }, [clearTimers]);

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

    clearTimers();
    input.reset();
    input.recordControlInteraction(classifyPointerEvent(e));
    clock.resetQualityFlags();

    const rotations: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
    const rot = rotations[Math.floor(Math.random() * rotations.length)]!;
    const flip = Math.random() < 0.5;
    setBlocks(transformCorsiBoard(rot, flip));

    const eng = new CorsiSessionEngine(direction);
    engineRef.current = eng;
    setLastSummary(null);
    startedAtRef.current = new Date().toISOString();

    clock.startMonitoring();
    sm.startRunning();
    playSequence(3, 1);
  };

  const handleBlockTap = async (blockId: number, device: InputDevice): Promise<void> => {
    const sm = smRef.current;
    const clock = clockRef.current;
    const input = inputRef.current;
    const eng = engineRef.current;
    if (!sm || !clock || !input || !eng || sm.getPhase() !== 'RUNNING' || subStage !== 'INPUT') {
      return;
    }

    if (tapsRef.current.includes(blockId)) return;
    const nextTaps = [...tapsRef.current, blockId];
    tapsRef.current = nextTaps;
    setUserTaps(nextTaps);

    if (nextTaps.length < seqRef.current.length) return;

    const cap = input.captureResponse(device, t0Ref.current, true);
    const res = eng.submitTrial(
      seqRef.current,
      nextTaps,
      device,
      cap.reactionTimeMs ?? 0,
      sm.getDurationMs(),
    );

    setSubStage('FEEDBACK');
    setFeedbackText(res.isCorrect ? '序列正確！' : '序列不符');

    if (res.terminated) {
      timerRef.current = window.setTimeout(async () => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;
        clock.stopMonitoring();
        if (clock.hadFrameDrop) sm.markFrameDrop();
        if (clock.hadVisibilityHidden) sm.markVisibilityHidden();

        const durationMs = sm.finish();
        const trials = eng.getTrials();
        const correctCount = trials.filter((t) => t.isCorrect).length;
        const rts = trials
          .map((t) => t.reactionTimeMs)
          .filter((v): v is number => v !== null);

        const record: SessionRecord = {
          sessionId: crypto.randomUUID(),
          moduleId: 'corsi',
          variant: direction,
          startedAt: startedAtRef.current,
          durationMs,
          inputProfile: computeInputProfile(trials),
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          primaryMetricName: 'corsiSpan',
          primaryMetricValue: eng.getCorsiSpan(),
          accuracy: trials.length > 0 ? correctCount / trials.length : 0,
          meanReactionTimeMs:
            rts.length > 0 ? rts.reduce((a, b) => a + b, 0) / rts.length : null,
          qualityFlags: sm.getQualityFlags(),
          metadata: {
            totalScore: eng.getTotalScore(),
            direction,
          },
          trials,
        };
        await db.sessions.add(record);
        setLastSummary(record);
        setHistoryRefresh((c) => c + 1);
        onSessionSaved?.();
      }, 900);
    } else {
      timerRef.current = window.setTimeout(() => {
        if (smRef.current?.getPhase() !== 'RUNNING') return;
        playSequence(res.nextLength, res.nextTrial);
      }, 900);
    }
  };

  const sidePx = BOARD_SIZE * CORSI_BLOCK_SIDE_RATIO;
  const stageText =
    subStage === 'SHOWING'
      ? '觀察亮燈順序...'
      : subStage === 'INPUT'
        ? `點擊 (${userTaps.length}/${currentLength})`
        : feedbackText;

  return (
    <section aria-label="科西積木點擊測驗" className="max-w-5xl mx-auto space-y-5">
      <SessionControlBar
        moduleTitle="8. 科西積木（Corsi Block）"
        variantBadge={direction === 'forward' ? '順向記憶' : '逆向記憶'}
        phase={phase}
        onReturnHome={handleReturnHomeSafe}
        onPauseToggle={handlePauseToggle}
        onAbandon={handleAbandon}
        statusItems={[
          { label: '長度', value: `L=${currentLength} (${trialInLength}/2)`, tone: 'primary' },
          { label: '狀態', value: stageText, tone: 'accent' },
        ]}
        rightSlot={
          <div className="flex items-center gap-2">
            <select
              aria-label="科西方向"
              value={direction}
              onChange={(e) => setDirection(e.target.value as CorsiDirection)}
              className="min-h-12 px-3 rounded-xl border border-[#c4c6cf] bg-[#f7f9fc] text-sm font-semibold"
            >
              <option value="forward">順向 (Forward)</option>
              <option value="backward">逆向 (Backward)</option>
            </select>
            <button
              type="button"
              onPointerDown={handleStart}
              className="btn-tactile min-h-12 px-5 rounded-xl bg-brand-primary text-white font-semibold text-sm hover:opacity-95"
            >
              開始測驗
            </button>
          </div>
        }
      />

      <div className="bg-white rounded-2xl border border-[#c4c6cf]/70 p-5 sm:p-8 shadow-studio space-y-4">
        <PauseOverlay
          visible={phase === 'PAUSED'}
          moduleTitle="8. 科西積木（Corsi Block）"
          onResume={handlePauseToggle}
          onAbandon={handleAbandon}
          onReturnHome={handleReturnHomeSafe}
        />

        {phase !== 'PAUSED' && phase !== 'SUMMARY' && (
          <div className="space-y-3">
            <div className="max-w-md mx-auto border border-[#c4c6cf]/70 rounded-2xl bg-[#f7f9fc] overflow-hidden select-none">
              <svg viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`} className="w-full h-auto block touch-none">
                {blocks.map((b) => {
                  const isLit = litBlockId === b.id;
                  const tapOrder = userTaps.indexOf(b.id);
                  const isTapped = tapOrder !== -1;
                  const x = b.cx * BOARD_SIZE - sidePx / 2;
                  const y = b.cy * BOARD_SIZE - sidePx / 2;

                  return (
                    <g
                      key={b.id}
                      className={subStage === 'INPUT' && phase === 'RUNNING' ? 'cursor-pointer' : 'cursor-default'}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        void handleBlockTap(b.id, classifyPointerEvent(e));
                      }}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={sidePx}
                        height={sidePx}
                        rx={8}
                        fill={isLit ? '#FDBA74' : isTapped ? '#43655A' : '#022448'}
                        stroke="#191C1E"
                        strokeWidth={2}
                      />
                      {isTapped && (
                        <text
                          x={b.cx * BOARD_SIZE}
                          y={b.cy * BOARD_SIZE}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={18}
                          fontWeight={700}
                          fill="#FFFFFF"
                        >
                          {tapOrder + 1}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-center text-xs text-[#74777f]">
              記憶亮燈方塊順序並{direction === 'forward' ? '依序（順向）' : '倒序（逆向）'}點擊；每長度 2 試次，連錯 2 次終止。
            </p>
          </div>
        )}

        {phase === 'SUMMARY' && lastSummary && (
          <SessionSummaryCard
            qualityFlags={lastSummary.qualityFlags}
            onRestart={handleStart}
            onReturnHome={handleReturnHomeSafe}
            metrics={[
              {
                label: '最大記憶廣度 Corsi Span',
                value: `${lastSummary.primaryMetricValue} 塊`,
                accent: 'primary',
              },
              {
                label: '總分 (Span × 總對數)',
                value: String(lastSummary.metadata.totalScore ?? 0),
                accent: 'success',
              },
              {
                label: '試次正確率',
                value:
                  lastSummary.accuracy !== null
                    ? `${Math.round(lastSummary.accuracy * 100)}%`
                    : 'N/A',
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
        moduleId="corsi"
        phase={phase}
        refreshTrigger={historyRefresh}
        onHistoryChanged={onSessionSaved}
      />
    </section>
  );
};
