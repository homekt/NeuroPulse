/**
 * 程式名稱：stateMachine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:43
 * 程式用途：管理認知測驗生命週期狀態機、有效訓練時間累計（排除暫停）與品質旗標偵測
 */

import type { QualityFlags, SessionPhase } from './types';

export interface StateMachineEnv {
  now?: () => number;
  visibilityTarget?: {
    readonly visibilityState: DocumentVisibilityState;
    addEventListener(type: 'visibilitychange', listener: () => void): void;
    removeEventListener(type: 'visibilitychange', listener: () => void): void;
  } | null;
}

export class SessionStateMachine {
  private readonly nowFn: () => number;
  private readonly visibilityTarget: StateMachineEnv['visibilityTarget'];
  private phase: SessionPhase = 'IDLE';
  private activeSegmentStartMs: number | null = null;
  private accumulatedRunningMs = 0;
  private qualityFlags: QualityFlags = {
    hadFrameDrop: false,
    hadVisibilityHidden: false,
    hadAudioFallback: false,
  };
  private listeners = new Set<(phase: SessionPhase) => void>();

  private readonly handleVisibilityChange = (): void => {
    if (this.phase === 'RUNNING' && this.visibilityTarget?.visibilityState === 'hidden') {
      this.qualityFlags.hadVisibilityHidden = true;
    }
  };

  constructor(env: StateMachineEnv = {}) {
    this.nowFn = env.now ?? (() => performance.now());
    this.visibilityTarget =
      env.visibilityTarget !== undefined
        ? env.visibilityTarget
        : typeof document !== 'undefined'
          ? document
          : null;
  }

  public getPhase(): SessionPhase {
    return this.phase;
  }

  public getDurationMs(): number {
    if (this.phase === 'RUNNING' && this.activeSegmentStartMs !== null) {
      return Math.max(0, this.accumulatedRunningMs + (this.nowFn() - this.activeSegmentStartMs));
    }
    return Math.max(0, this.accumulatedRunningMs);
  }

  public getQualityFlags(): QualityFlags {
    return { ...this.qualityFlags };
  }

  public markFrameDrop(): void {
    this.qualityFlags.hadFrameDrop = true;
  }

  public markVisibilityHidden(): void {
    this.qualityFlags.hadVisibilityHidden = true;
  }

  public markAudioFallback(): void {
    this.qualityFlags.hadAudioFallback = true;
  }

  public subscribe(listener: (phase: SessionPhase) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.phase);
    }
  }

  private attachVisibility(): void {
    if (!this.visibilityTarget) return;
    if (this.visibilityTarget.visibilityState === 'hidden') {
      this.qualityFlags.hadVisibilityHidden = true;
    }
    this.visibilityTarget.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private detachVisibility(): void {
    this.visibilityTarget?.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  public startCountdown(): void {
    if (this.phase !== 'IDLE' && this.phase !== 'SUMMARY') {
      throw new Error(`Invalid transition to COUNTDOWN from ${this.phase}`);
    }
    this.accumulatedRunningMs = 0;
    this.activeSegmentStartMs = null;
    this.qualityFlags = {
      hadFrameDrop: false,
      hadVisibilityHidden: false,
      hadAudioFallback: false,
    };
    this.phase = 'COUNTDOWN';
    this.emit();
  }

  public startRunning(): void {
    if (this.phase === 'IDLE' || this.phase === 'SUMMARY') {
      this.accumulatedRunningMs = 0;
      this.qualityFlags = {
        hadFrameDrop: false,
        hadVisibilityHidden: false,
        hadAudioFallback: false,
      };
    } else if (this.phase !== 'COUNTDOWN') {
      throw new Error(`Invalid transition to RUNNING from ${this.phase}`);
    }
    this.phase = 'RUNNING';
    this.activeSegmentStartMs = this.nowFn();
    this.attachVisibility();
    this.emit();
  }

  public pause(): void {
    if (this.phase !== 'RUNNING') {
      throw new Error(`Invalid transition to PAUSED from ${this.phase}`);
    }
    if (this.activeSegmentStartMs !== null) {
      this.accumulatedRunningMs += Math.max(0, this.nowFn() - this.activeSegmentStartMs);
      this.activeSegmentStartMs = null;
    }
    this.detachVisibility();
    this.phase = 'PAUSED';
    this.emit();
  }

  public resume(): void {
    if (this.phase !== 'PAUSED') {
      throw new Error(`Invalid transition to RUNNING from ${this.phase}`);
    }
    this.phase = 'RUNNING';
    this.activeSegmentStartMs = this.nowFn();
    this.attachVisibility();
    this.emit();
  }

  public finish(): number {
    if (this.phase !== 'RUNNING' && this.phase !== 'PAUSED') {
      throw new Error(`Invalid transition to SUMMARY from ${this.phase}`);
    }
    if (this.phase === 'RUNNING' && this.activeSegmentStartMs !== null) {
      this.accumulatedRunningMs += Math.max(0, this.nowFn() - this.activeSegmentStartMs);
      this.activeSegmentStartMs = null;
    }
    this.detachVisibility();
    this.phase = 'SUMMARY';
    this.emit();
    return this.accumulatedRunningMs;
  }

  public reset(): void {
    this.detachVisibility();
    this.phase = 'IDLE';
    this.activeSegmentStartMs = null;
    this.accumulatedRunningMs = 0;
    this.qualityFlags = {
      hadFrameDrop: false,
      hadVisibilityHidden: false,
      hadAudioFallback: false,
    };
    this.emit();
  }

  public dispose(): void {
    this.detachVisibility();
    this.listeners.clear();
  }
}
