/**
 * 程式名稱：input.ts
 * 生成日期：2026-12-05
 * 生成時間：15:43
 * 程式用途：提供 PointerDown 與 KeyboardEvent.code 之零延遲統一抽象層與試次級輸入裝置歸類
 */

import type { InputDevice, SessionInputProfile, TrialRecord } from './types';

export function classifyPointerEvent(e: { pointerType?: string }): InputDevice {
  return e.pointerType === 'touch' ? 'touch' : 'mouse';
}

export function computeInputProfile(
  trials: readonly Pick<TrialRecord, 'isScored' | 'inputDevice'>[],
): SessionInputProfile {
  const devices = new Set<InputDevice>();
  for (const trial of trials) {
    if (trial.isScored && trial.inputDevice !== null) {
      devices.add(trial.inputDevice);
    }
  }

  if (devices.size === 1) {
    const only = devices.values().next().value;
    if (only !== undefined) {
      return only;
    }
  }

  return 'mixed';
}

export interface ScoredResponseCapture {
  t1: number;
  device: InputDevice;
  reactionTimeMs: number | null;
}

export class InputTracker {
  private readonly nowFn: () => number;
  private scoredDevices: InputDevice[] = [];

  constructor(nowFn: () => number = () => performance.now()) {
    this.nowFn = nowFn;
  }

  /**
   * 排除 UI 控制按鈕（「開始訓練」、「暫停」、「確認」等）的觸發裝置，不納入作答基準線歸類。
   */
  public recordControlInteraction(_device: InputDevice): void {
    // Intentionally a no-op so UI control clicks never pollute scored trial input profiling.
  }

  /**
   * 於輸入事件第一行擷取 t1，並依 isScored 決定是否納入裝置歸類。
   */
  public captureResponse(
    device: InputDevice,
    t0: number | null,
    isScored: boolean,
  ): ScoredResponseCapture {
    const t1 = this.nowFn();
    if (isScored) {
      this.scoredDevices.push(device);
    }
    return {
      t1,
      device,
      reactionTimeMs: t0 !== null ? Math.max(0, t1 - t0) : null,
    };
  }

  public getProfile(): SessionInputProfile {
    if (this.scoredDevices.length === 0) {
      return 'mixed';
    }
    const first = this.scoredDevices[0];
    for (const d of this.scoredDevices) {
      if (d !== first) {
        return 'mixed';
      }
    }
    return first ?? 'mixed';
  }

  public reset(): void {
    this.scoredDevices = [];
  }
}
