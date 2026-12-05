/**
 * 程式名稱：PauseOverlay.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:20
 * 程式用途：提供測驗暫停期間遮罩（隱藏刺激畫面防作弊）與繼續、放棄、返回主畫面操作
 */

import React from 'react';
import { useI18n } from '../i18n/context';

export interface PauseOverlayProps {
  readonly visible: boolean;
  readonly moduleTitle: string;
  readonly onResume: () => void;
  readonly onAbandon: () => void;
  readonly onReturnHome: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  visible,
  moduleTitle,
  onResume,
  onAbandon,
  onReturnHome,
}) => {
  const { t } = useI18n();
  if (!visible) return null;

  return (
    <div
      data-testid="pause-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-dialog-title"
      className="rounded-2xl bg-[#f2f4f7]/95 backdrop-blur-sm border border-[#c4c6cf] p-6 sm:p-10 flex items-center justify-center min-h-72"
    >
      <div className="w-full max-w-sm bg-white rounded-2xl border border-[#c4c6cf]/80 shadow-studio-lg p-6 text-center space-y-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#eceef1] text-xs font-semibold text-[#43474e]">
            {moduleTitle}
          </span>
          <h2 id="pause-dialog-title" className="text-xl font-bold text-brand-primary">
            {t.pause.title}
          </h2>
          <p className="text-xs sm:text-sm text-[#43474e]">
            {t.pause.description}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            data-testid="btn-resume-overlay"
            onPointerDown={(e) => {
              e.preventDefault();
              onResume();
            }}
            className="btn-tactile w-full min-h-12 px-5 rounded-xl bg-brand-primary text-white text-sm font-semibold hover:opacity-95"
          >
            {t.pause.resume}
          </button>

          <button
            type="button"
            data-testid="btn-abandon-overlay"
            onPointerDown={(e) => {
              e.preventDefault();
              onAbandon();
            }}
            className="btn-tactile w-full min-h-12 px-5 rounded-xl bg-white hover:bg-[#ffdad6]/50 border border-[#ba1a1a]/35 text-[#ba1a1a] text-sm font-semibold"
          >
            {t.pause.abandon}
          </button>

          <button
            type="button"
            data-testid="btn-home-overlay"
            onClick={onReturnHome}
            className="btn-tactile w-full min-h-12 px-5 rounded-xl bg-[#f2f4f7] hover:bg-[#e6e8eb] text-[#43474e] text-sm font-semibold"
          >
            {t.pause.returnHome}
          </button>
        </div>
      </div>
    </div>
  );
};
