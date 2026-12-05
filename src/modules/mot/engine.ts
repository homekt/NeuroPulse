/**
 * 程式名稱：engine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:48
 * 程式用途：實作多目標追蹤（MOT）彈性碰撞物理引擎、對稱乘除階梯法與末六題幾何平均計算
 */

import { geometricMean, SymmetricStaircase } from '../../core/staircase';
import type { InputDevice, TrialRecord } from '../../core/types';

export const MOT_WORLD_W = 1200;
export const MOT_WORLD_H = 750;
export const MOT_BALL_RADIUS = 28;
export const MOT_INITIAL_SPEED = 180;
export const MOT_MIN_SPEED = 60;
export const MOT_MAX_SPEED = 600;
export const MOT_STEP_RATIO = 1.15;
export const MOT_TOTAL_TRIALS = 10;

export interface MotBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isTarget: boolean;
}

export function createMotBalls(
  totalBalls: number,
  targetCount: number,
  speedPxPerSec: number,
  rng: () => number = Math.random,
): MotBall[] {
  const balls: MotBall[] = [];
  const margin = MOT_BALL_RADIUS + 12;

  for (let i = 0; i < totalBalls; i++) {
    let x = margin + rng() * (MOT_WORLD_W - 2 * margin);
    let y = margin + rng() * (MOT_WORLD_H - 2 * margin);

    for (let attempt = 0; attempt < 200; attempt++) {
      const candX = margin + rng() * (MOT_WORLD_W - 2 * margin);
      const candY = margin + rng() * (MOT_WORLD_H - 2 * margin);
      let clear = true;
      for (const b of balls) {
        if (Math.hypot(candX - b.x, candY - b.y) < MOT_BALL_RADIUS * 2.4) {
          clear = false;
          break;
        }
      }
      if (clear) {
        x = candX;
        y = candY;
        break;
      }
      if (attempt === 199) {
        // Deterministic non-overlapping grid fallback
        const cols = Math.floor((MOT_WORLD_W - 2 * margin) / (MOT_BALL_RADIUS * 2.5));
        const col = i % Math.max(1, cols);
        const row = Math.floor(i / Math.max(1, cols));
        x = margin + col * MOT_BALL_RADIUS * 2.5;
        y = margin + row * MOT_BALL_RADIUS * 2.5;
      }
    }

    const angle = rng() * Math.PI * 2;
    balls.push({
      id: i,
      x,
      y,
      vx: Math.cos(angle) * speedPxPerSec,
      vy: Math.sin(angle) * speedPxPerSec,
      isTarget: i < targetCount,
    });
  }

  return balls;
}

export function stepMotPhysics(
  balls: MotBall[],
  rawDt: number,
  worldW = MOT_WORLD_W,
  worldH = MOT_WORLD_H,
  radius = MOT_BALL_RADIUS,
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  for (const b of balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x < radius) {
      b.x = radius;
      b.vx = Math.abs(b.vx);
    } else if (b.x > worldW - radius) {
      b.x = worldW - radius;
      b.vx = -Math.abs(b.vx);
    }

    if (b.y < radius) {
      b.y = radius;
      b.vy = Math.abs(b.vy);
    } else if (b.y > worldH - radius) {
      b.y = worldH - radius;
      b.vy = -Math.abs(b.vy);
    }
  }

  const minDist = radius * 2;
  for (let pass = 0; pass < 8; pass++) {
    let hadOverlap = false;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]!;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]!;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);

        if (dist < minDist) {
          hadOverlap = true;
          if (dist < 1e-6) {
            dx = 1;
            dy = 0;
            dist = 1;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          if (pass === 0) {
            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const dvDotN = dvx * nx + dvy * ny;
            if (dvDotN < 0) {
              a.vx += dvDotN * nx;
              a.vy += dvDotN * ny;
              b.vx -= dvDotN * nx;
              b.vy -= dvDotN * ny;
            }
          }
        }
      }
    }

    for (const b of balls) {
      if (b.x < radius) b.x = radius;
      if (b.x > worldW - radius) b.x = worldW - radius;
      if (b.y < radius) b.y = radius;
      if (b.y > worldH - radius) b.y = worldH - radius;
    }

    if (!hadOverlap) break;
  }
}

export class MotSessionEngine {
  private readonly staircase: SymmetricStaircase;
  private trialSpeeds: number[] = [];
  private trials: TrialRecord[] = [];

  constructor() {
    this.staircase = new SymmetricStaircase({
      initialValue: MOT_INITIAL_SPEED,
      minValue: MOT_MIN_SPEED,
      maxValue: MOT_MAX_SPEED,
      stepRatio: MOT_STEP_RATIO,
    });
  }

  public getCurrentSpeed(): number {
    return this.staircase.getCurrent();
  }

  public getTrialSpeeds(): number[] {
    return [...this.trialSpeeds];
  }

  public getTrials(): TrialRecord[] {
    return this.trials;
  }

  public recordTrial(
    selectedIds: readonly number[],
    targetIds: readonly number[],
    inputDevice: InputDevice,
    reactionTimeMs: number,
    timestampOffsetMs: number,
    overrideSpeed?: number,
  ): { isCorrect: boolean; trialSpeed: number; nextSpeed: number } {
    const trialSpeed = overrideSpeed ?? this.staircase.getCurrent();
    this.trialSpeeds.push(trialSpeed);

    const targetSet = new Set(targetIds);
    const selectedSet = new Set(selectedIds);
    const isCorrect =
      targetSet.size === selectedSet.size &&
      [...targetSet].every((id) => selectedSet.has(id));

    this.trials.push({
      trialIndex: this.trials.length,
      isScored: true,
      condition: `speed_${Math.round(trialSpeed)}`,
      stimulus: [...targetSet].sort((a, b) => a - b).join(','),
      expectedResponse: [...targetSet].sort((a, b) => a - b).join(','),
      actualResponse: [...selectedSet].sort((a, b) => a - b).join(','),
      isCorrect,
      inputDevice,
      reactionTimeMs,
      timestampOffsetMs,
    });

    const nextSpeed = this.staircase.next(isCorrect);
    return { isCorrect, trialSpeed, nextSpeed };
  }

  public getLast6GeoMeanSpeedPxPerSec(): number {
    const slice = this.trialSpeeds.slice(-6);
    if (slice.length === 0) return 0;
    return Math.round(geometricMean(slice) * 100) / 100;
  }

  public getAccuracy(): number {
    if (this.trials.length === 0) return 0;
    const correct = this.trials.filter((t) => t.isCorrect).length;
    return correct / this.trials.length;
  }
}
