/**
 * 程式名稱：tmt.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:48
 * 程式用途：驗證 TMT-A/B 節點安全間距、嚴格零線段交叉與同裝置 24h 轉換成本計算
 */

import { describe, expect, it } from 'vitest';
import type { SessionRecord } from '../../core/types';
import {
  computeTmtSwitchingCost,
  generateTmtLayout,
  pointToSegmentDistance,
  segmentsIntersect,
  TMT_MIN_NODE_DIST,
  TMT_MIN_SEG_CLEARANCE,
} from './engine';

function makeTmtSession(
  variant: 'tmt-a' | 'tmt-b',
  startedAt: string,
  completionTimeMs: number,
  inputProfile: 'touch' | 'mouse' | 'keyboard',
): SessionRecord {
  return {
    sessionId: `${variant}-${startedAt}-${inputProfile}`,
    moduleId: 'tmt',
    variant,
    startedAt,
    durationMs: completionTimeMs,
    inputProfile,
    viewportWidth: 1440,
    viewportHeight: 900,
    primaryMetricName: 'completionTimeMs',
    primaryMetricValue: completionTimeMs,
    accuracy: 1,
    meanReactionTimeMs: completionTimeMs / 25,
    qualityFlags: { hadFrameDrop: false, hadVisibilityHidden: false, hadAudioFallback: false },
    metadata: { errorCount: 0 },
    trials: [],
  };
}

describe('TMT-A/B Layout & Switching Cost', () => {
  it('generates 25 nodes with >= 3.2r spacing and strictly zero non-adjacent segment intersections', () => {
    for (const variant of ['tmt-a', 'tmt-b'] as const) {
      const nodes = generateTmtLayout(variant);
      expect(nodes).toHaveLength(25);

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(nodes[j]!.x - nodes[i]!.x, nodes[j]!.y - nodes[i]!.y);
          expect(d).toBeGreaterThanOrEqual(TMT_MIN_NODE_DIST - 1e-6);
        }
      }

      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i]!;
        const b = nodes[i + 1]!;
        for (let j = i + 2; j < nodes.length - 1; j++) {
          const c = nodes[j]!;
          const d = nodes[j + 1]!;
          expect(segmentsIntersect(a, b, c, d)).toBe(false);
        }
        for (let m = 0; m < nodes.length; m++) {
          if (m === i || m === i + 1) continue;
          expect(pointToSegmentDistance(nodes[m]!, a, b)).toBeGreaterThanOrEqual(
            TMT_MIN_SEG_CLEARANCE - 1e-6,
          );
        }
      }
    }
  });

  it('computes Delta_T = 24,500ms only for same-device sessions within 24h', () => {
    const tmtA = makeTmtSession('tmt-a', '2026-12-05T08:00:00.000Z', 28000, 'mouse');
    const tmtB = makeTmtSession('tmt-b', '2026-12-05T08:15:00.000Z', 52500, 'mouse');
    const crossDeviceB = makeTmtSession('tmt-b', '2026-12-05T09:00:00.000Z', 60000, 'touch');

    const res = computeTmtSwitchingCost([tmtA, tmtB]);
    expect(res).not.toBeNull();
    expect(res!.deltaMs).toBe(24500);
    expect(res!.inputProfile).toBe('mouse');

    // Cross-device must not pair
    expect(computeTmtSwitchingCost([tmtA, crossDeviceB])).toBeNull();

    // >24h apart must not pair
    const staleB = makeTmtSession('tmt-b', '2026-12-07T08:00:00.000Z', 52500, 'mouse');
    expect(computeTmtSwitchingCost([tmtA, staleB])).toBeNull();
  });
});
