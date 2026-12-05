/**
 * 程式名稱：audio.ts
 * 生成日期：2026-12-05
 * 生成時間：15:43
 * 程式用途：實作 Web Audio API 預載管線、iOS Safari 同步解鎖與音訊中斷降級偵測
 */

export const LETTER_SET = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] as const;
export type LetterStimulus = (typeof LETTER_SET)[number];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loadingPromise: Promise<void> | null = null;
  private activePlayback = false;
  public hadAudioFallback = false;

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') {
      this.hadAudioFallback = true;
      return null;
    }
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      this.hadAudioFallback = true;
      return null;
    }
    try {
      this.ctx = new AudioCtx();
      this.ctx.onstatechange = () => {
        if (!this.ctx) return;
        const state = this.ctx.state as string;
        if (state === 'interrupted' || (this.activePlayback && state === 'suspended')) {
          this.hadAudioFallback = true;
        }
      };
      return this.ctx;
    } catch {
      this.hadAudioFallback = true;
      return null;
    }
  }

  /**
   * 須於使用者點擊「開始訓練」的 onPointerDown 事件中同步呼叫，以解鎖 iOS Safari AudioContext。
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          this.hadAudioFallback = true;
        });
      }
      const silentBuffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const source = ctx.createBufferSource();
      source.buffer = silentBuffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      this.hadAudioFallback = true;
    }
  }

  public async preloadLetters(baseUrl = '/audio/letters'): Promise<void> {
    if (this.buffers.size === LETTER_SET.length) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      const ctx = this.ensureContext();
      if (!ctx) return;

      await Promise.all(
        LETTER_SET.map(async (letter) => {
          if (this.buffers.has(letter)) return;
          try {
            const resp = await fetch(`${baseUrl}/${letter}.wav`);
            if (!resp.ok) {
              this.hadAudioFallback = true;
              return;
            }
            const arrayBuf = await resp.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrayBuf);
            this.buffers.set(letter, decoded);
          } catch {
            this.hadAudioFallback = true;
          }
        }),
      );
    })();

    try {
      await this.loadingPromise;
    } finally {
      this.loadingPromise = null;
    }
  }

  public playLetter(letter: string): boolean {
    const ctx = this.ctx;
    const buffer = this.buffers.get(letter);
    if (!ctx || !buffer) {
      this.hadAudioFallback = true;
      return false;
    }
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          this.hadAudioFallback = true;
        });
      }
      this.activePlayback = true;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => {
        this.activePlayback = false;
      };
      source.start(0);
      return true;
    } catch {
      this.activePlayback = false;
      this.hadAudioFallback = true;
      return false;
    }
  }

  public resetFallbackFlag(): void {
    this.hadAudioFallback = false;
  }

  public isReady(): boolean {
    return this.buffers.size === LETTER_SET.length;
  }
}
