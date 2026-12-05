/**
 * 程式名稱：engine.ts
 * 生成日期：2026-12-05
 * 生成時間：15:48
 * 程式用途：實作 TMT-A/B 泊松採樣、外積方向法防交叉線段幾何守護與同裝置 24h 轉換成本計算
 */

import type { SessionInputProfile, SessionRecord } from '../../core/types';

export type TmtVariant = 'tmt-a' | 'tmt-b';

export const TMT_WIDTH = 900;
export const TMT_HEIGHT = 650;
export const TMT_RADIUS = 24;
export const TMT_MIN_NODE_DIST = 3.2 * TMT_RADIUS; // 76.8px
export const TMT_MIN_SEG_CLEARANCE = 1.3 * TMT_RADIUS; // 31.2px

export interface TmtNode {
  index: number;
  label: string;
  x: number;
  y: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export function getTmtLabels(variant: TmtVariant): string[] {
  if (variant === 'tmt-a') {
    return Array.from({ length: 25 }, (_, i) => String(i + 1));
  }
  const labels: string[] = [];
  for (let i = 1; i <= 12; i++) {
    labels.push(String(i));
    labels.push(String.fromCharCode(64 + i)); // A..L
  }
  labels.push('13');
  return labels;
}

function orientation(a: Point2D, b: Point2D, c: Point2D): number {
  const val = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(val) < 1e-9) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(a: Point2D, b: Point2D, c: Point2D): boolean {
  return (
    b.x <= Math.max(a.x, c.x) + 1e-9 &&
    b.x >= Math.min(a.x, c.x) - 1e-9 &&
    b.y <= Math.max(a.y, c.y) + 1e-9 &&
    b.y >= Math.min(a.y, c.y) - 1e-9
  );
}

export function segmentsIntersect(a: Point2D, b: Point2D, c: Point2D, d: Point2D): boolean {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(a, c, b)) return true;
  if (o2 === 0 && onSegment(a, d, b)) return true;
  if (o3 === 0 && onSegment(c, a, d)) return true;
  if (o4 === 0 && onSegment(c, b, d)) return true;
  return false;
}

export function pointToSegmentDistance(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

export function generateTmtLayout(
  variant: TmtVariant,
  rng: () => number = Math.random,
): TmtNode[] {
  const labels = getTmtLabels(variant);
  const margin = TMT_RADIUS + 20;

  for (let graphTry = 0; graphTry < 20; graphTry++) {
    const nodes: TmtNode[] = [];
    let failed = false;

    for (let k = 0; k < labels.length; k++) {
      let placed: Point2D | null = null;

      for (let attempt = 0; attempt < 500; attempt++) {
        let cand: Point2D;
        if (k > 0 && attempt < 250) {
          const prev = nodes[k - 1]!;
          const dist = TMT_MIN_NODE_DIST * 1.15 + rng() * 180;
          const angle = rng() * Math.PI * 2;
          cand = {
            x: Math.min(TMT_WIDTH - margin, Math.max(margin, prev.x + Math.cos(angle) * dist)),
            y: Math.min(TMT_HEIGHT - margin, Math.max(margin, prev.y + Math.sin(angle) * dist)),
          };
        } else {
          cand = {
            x: margin + rng() * (TMT_WIDTH - 2 * margin),
            y: margin + rng() * (TMT_HEIGHT - 2 * margin),
          };
        }

        // 1. Minimum center-to-center distance >= 3.2r
        let ok = true;
        for (const existing of nodes) {
          if (Math.hypot(cand.x - existing.x, cand.y - existing.y) < TMT_MIN_NODE_DIST) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;

        // 2. New point must keep >= 1.3r clearance from all existing segments
        for (let i = 0; i < nodes.length - 1; i++) {
          if (pointToSegmentDistance(cand, nodes[i]!, nodes[i + 1]!) < TMT_MIN_SEG_CLEARANCE) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;

        // 3. New segment (prev -> cand) must not intersect earlier segments and must keep >= 1.3r clearance from non-endpoint nodes
        if (k >= 1) {
          const prev = nodes[k - 1]!;
          for (let i = 0; i < k - 2; i++) {
            if (segmentsIntersect(prev, cand, nodes[i]!, nodes[i + 1]!)) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;

          for (let m = 0; m < k - 1; m++) {
            if (pointToSegmentDistance(nodes[m]!, prev, cand) < TMT_MIN_SEG_CLEARANCE) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;
        }

        placed = cand;
        break;
      }

      if (!placed) {
        failed = true;
        break;
      }

      nodes.push({
        index: k,
        label: labels[k]!,
        x: placed.x,
        y: placed.y,
      });
    }

    if (!failed && nodes.length === 25) {
      return nodes;
    }
  }

  throw new Error('Failed to generate non-intersecting TMT layout within retry budget');
}

export interface TmtSwitchingCostResult {
  deltaMs: number;
  tmtAMs: number;
  tmtBMs: number;
  inputProfile: SessionInputProfile;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function computeTmtSwitchingCost(
  sessions: readonly SessionRecord[],
): TmtSwitchingCostResult | null {
  const tmtSessions = sessions
    .filter((s) => s.moduleId === 'tmt' && s.inputProfile !== 'mixed')
    .slice()
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));

  const tmtBs = tmtSessions.filter((s) => s.variant === 'tmt-b');
  const tmtAs = tmtSessions.filter((s) => s.variant === 'tmt-a');

  for (const b of tmtBs) {
    const timeB = Date.parse(b.startedAt);
    const matchingA = tmtAs.find(
      (a) =>
        a.inputProfile === b.inputProfile &&
        Math.abs(timeB - Date.parse(a.startedAt)) <= ONE_DAY_MS,
    );
    if (matchingA) {
      return {
        deltaMs: b.primaryMetricValue - matchingA.primaryMetricValue,
        tmtAMs: matchingA.primaryMetricValue,
        tmtBMs: b.primaryMetricValue,
        inputProfile: b.inputProfile,
      };
    }
  }

  return null;
}
