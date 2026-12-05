/**
 * 程式名稱：mot.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:48
 * 程式用途：驗證 MOT 1000 幀彈性碰撞無穿模、對稱階梯精確回原速與末六題幾何平均計算
 */

import { describe, expect, it } from 'vitest';
import {
  createMotBalls,
  MOT_BALL_RADIUS,
  MOT_WORLD_H,
  MOT_WORLD_W,
  MotSessionEngine,
  stepMotPhysics,
} from './engine';

describe('MOT Physics & Symmetric Staircase', () => {
  it('simulates 1,000 frames without wall escape or ball overlap', () => {
    let seed = 12345;
    const rng = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const balls = createMotBalls(10, 4, 300, rng);
    // Deterministic distinct headings
    balls.forEach((b, idx) => {
      const angle = (idx * 2 * Math.PI) / balls.length;
      b.vx = Math.cos(angle) * 300;
      b.vy = Math.sin(angle) * 300;
    });

    for (let frame = 0; frame < 1000; frame++) {
      stepMotPhysics(balls, 1 / 60);
      for (const b of balls) {
        expect(b.x).toBeGreaterThanOrEqual(MOT_BALL_RADIUS - 1e-6);
        expect(b.x).toBeLessThanOrEqual(MOT_WORLD_W - MOT_BALL_RADIUS + 1e-6);
        expect(b.y).toBeGreaterThanOrEqual(MOT_BALL_RADIUS - 1e-6);
        expect(b.y).toBeLessThanOrEqual(MOT_WORLD_H - MOT_BALL_RADIUS + 1e-6);
      }
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const dist = Math.hypot(balls[j]!.x - balls[i]!.x, balls[j]!.y - balls[i]!.y);
          expect(dist).toBeGreaterThanOrEqual(MOT_BALL_RADIUS * 2 - 1e-4);
        }
      }
    }
  });

  it('returns to exact initial speed after one correct and one wrong, and matches hand-calc matrix', () => {
    const engine = new MotSessionEngine();
    expect(engine.getCurrentSpeed()).toBe(180);

    const t1 = engine.recordTrial([0, 1, 2, 3], [0, 1, 2, 3], 'mouse', 1200, 11200);
    expect(t1.isCorrect).toBe(true);
    expect(t1.nextSpeed).toBe(207);

    const t2 = engine.recordTrial([0, 1, 2, 4], [0, 1, 2, 3], 'mouse', 1300, 22500);
    expect(t2.isCorrect).toBe(false);
    expect(t2.nextSpeed).toBe(180);

    // Trials 3..4
    engine.recordTrial([0, 1, 2, 3], [0, 1, 2, 3], 'mouse', 1000, 30000);
    engine.recordTrial([0, 1, 2, 3], [0, 1, 2, 3], 'mouse', 1000, 40000);

    // Trials 5..10 at speed 200 -> last6GeoMeanSpeedPxPerSec === 200.00
    for (let i = 5; i <= 10; i++) {
      engine.recordTrial([0, 1, 2, 3], [0, 1, 2, 3], 'mouse', 1000, i * 10000, 200);
    }

    expect(engine.getLast6GeoMeanSpeedPxPerSec()).toBe(200);
  });
});
