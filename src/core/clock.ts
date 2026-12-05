/**
 * 程式名稱：clock.ts
 * 生成日期：2026-12-05
 * 生成時間：15:43
 * 程式用途：提供 rAF 幀鎖定排程器、更新率校準、掉幀偵測與分頁隱藏品質旗標監控
 */

export interface ClockEnvironment {
  now?: () => number;
  raf?: (cb: FrameRequestCallback) => number;
  caf?: (id: number) => void;
  visibilityTarget?: {
    readonly visibilityState: DocumentVisibilityState;
    addEventListener(type: 'visibilitychange', listener: () => void): void;
    removeEventListener(type: 'visibilitychange', listener: () => void): void;
  } | null;
}

export class FrameClock {
  private readonly nowFn: () => number;
  private readonly rafFn: (cb: FrameRequestCallback) => number;
  private readonly cafFn: (id: number) => void;
  private readonly visibilityTarget: ClockEnvironment['visibilityTarget'];

  private frameDurationMs = 1000 / 60;
  private monitoring = false;
  private monitorRafId: number | null = null;
  private lastMonitorTimestamp: number | null = null;

  public hadFrameDrop = false;
  public hadVisibilityHidden = false;

  private readonly onVisibilityChange = (): void => {
    if (this.monitoring && this.visibilityTarget?.visibilityState === 'hidden') {
      this.hadVisibilityHidden = true;
    }
  };

  constructor(env: ClockEnvironment = {}) {
    this.nowFn = env.now ?? (() => performance.now());
    this.rafFn = env.raf ?? ((cb) => requestAnimationFrame(cb));
    this.cafFn = env.caf ?? ((id) => cancelAnimationFrame(id));
    this.visibilityTarget =
      env.visibilityTarget !== undefined
        ? env.visibilityTarget
        : typeof document !== 'undefined'
          ? document
          : null;
  }

  public now(): number {
    return this.nowFn();
  }

  public getFrameDurationMs(): number {
    return this.frameDurationMs;
  }

  public setFrameDurationMs(ms: number): void {
    if (Number.isFinite(ms) && ms > 0) {
      this.frameDurationMs = ms;
    }
  }

  public msToFrames(ms: number): number {
    return Math.max(1, Math.round(ms / this.frameDurationMs));
  }

  public async calibrate(sampleFrames = 15): Promise<number> {
    const deltas: number[] = [];
    let prev: number | null = null;

    await new Promise<void>((resolve) => {
      let count = 0;
      const step = (): void => {
        const ts = this.nowFn();
        if (prev !== null) {
          const dt = ts - prev;
          if (dt > 2 && dt < 100) {
            deltas.push(dt);
          }
        }
        prev = ts;
        count += 1;
        if (count > sampleFrames) {
          resolve();
        } else {
          this.rafFn(step);
        }
      };
      this.rafFn(step);
    });

    if (deltas.length > 0) {
      deltas.sort((a, b) => a - b);
      const mid = Math.floor(deltas.length / 2);
      const median = deltas[mid];
      if (median !== undefined && median > 2 && median < 100) {
        this.frameDurationMs = median;
      }
    }
    return this.frameDurationMs;
  }

  public scheduleFrame(renderFn: (t0: number) => void): number {
    return this.rafFn(() => {
      const t0 = this.nowFn();
      if (this.monitoring && this.lastMonitorTimestamp !== null) {
        const delta = t0 - this.lastMonitorTimestamp;
        if (delta > 2.5 * this.frameDurationMs) {
          this.hadFrameDrop = true;
        }
      }
      if (this.monitoring) {
        this.lastMonitorTimestamp = t0;
      }
      renderFn(t0);
    });
  }

  public cancelFrame(id: number): void {
    this.cafFn(id);
  }

  public resetQualityFlags(): void {
    this.hadFrameDrop = false;
    this.hadVisibilityHidden = false;
  }

  public startMonitoring(): void {
    if (this.monitoring) return;
    this.monitoring = true;
    this.lastMonitorTimestamp = null;

    if (this.visibilityTarget) {
      if (this.visibilityTarget.visibilityState === 'hidden') {
        this.hadVisibilityHidden = true;
      }
      this.visibilityTarget.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    const tick = (): void => {
      if (!this.monitoring) return;
      const ts = this.nowFn();
      if (this.lastMonitorTimestamp !== null) {
        const delta = ts - this.lastMonitorTimestamp;
        if (delta > 2.5 * this.frameDurationMs) {
          this.hadFrameDrop = true;
        }
      }
      this.lastMonitorTimestamp = ts;
      this.monitorRafId = this.rafFn(tick);
    };
    this.monitorRafId = this.rafFn(tick);
  }

  public stopMonitoring(): void {
    if (!this.monitoring) return;
    this.monitoring = false;
    if (this.monitorRafId !== null) {
      this.cafFn(this.monitorRafId);
      this.monitorRafId = null;
    }
    this.lastMonitorTimestamp = null;
    this.visibilityTarget?.removeEventListener('visibilitychange', this.onVisibilityChange);
  }
}
