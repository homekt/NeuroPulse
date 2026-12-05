/**
 * 程式名稱：SessionControlBar.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:20
 * 程式用途：提供全九大模組統一之專注訓練頂部控制列（返回主畫面、暫停/繼續與隨時放棄測驗）
 */

import React from 'react';
import type { SessionPhase } from '../core/types';
import { useI18n } from '../i18n/context';

export interface StatusMetricItem {
  label: string;
  value: string;
  tone?: 'primary' | 'neutral' | 'danger' | 'accent';
}

export interface SessionControlBarProps {
  readonly moduleTitle: string;
  readonly variantBadge?: string;
  readonly phase: SessionPhase;
  readonly statusItems?: readonly StatusMetricItem[];
  readonly onReturnHome: () => void;
  readonly onPauseToggle?: () => void;
  readonly onAbandon?: () => void;
  readonly canPause?: boolean;
  readonly rightSlot?: React.ReactNode;
  readonly onStartDemo?: () => void;
  readonly isDemo?: boolean;
  readonly onStopDemo?: () => void;
}

export const SessionControlBar: React.FC<SessionControlBarProps> = ({
  moduleTitle,
  variantBadge,
  phase,
  statusItems = [],
  onReturnHome,
  onPauseToggle,
  onAbandon,
  canPause = true,
  rightSlot,
  onStartDemo,
  isDemo = false,
  onStopDemo,
}) => {
  const { t } = useI18n();
  const isActiveSession = phase === 'RUNNING' || phase === 'PAUSED' || phase === 'COUNTDOWN';

  return (
    <header className="w-full bg-white border border-[#c4c6cf]/70 rounded-2xl shadow-studio px-3 sm:px-5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Return Home + Module Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="btn-return-home"
            onClick={onReturnHome}
            className="btn-tactile min-h-12 px-3.5 rounded-xl inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#43474e] hover:bg-[#f2f4f7] hover:text-[#191c1e] shrink-0"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="w-4 h-4 shrink-0"
            >
              <path
                d="M12.5 15L7.5 10L12.5 5"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{t.common.returnHome}</span>
          </button>

          <div className="h-5 w-px bg-[#c4c6cf]/70 hidden sm:block shrink-0" />

          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-brand-primary truncate">
              {moduleTitle}
            </h1>
            {variantBadge && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#f2f4f7] border border-[#c4c6cf]/60 text-xs font-medium text-[#43474e] shrink-0">
                {variantBadge}
              </span>
            )}
          </div>
        </div>

        {/* Center: Live Tabular Status Readouts */}
        {isActiveSession && statusItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 px-3 py-1.5 rounded-xl bg-[#f7f9fc] border border-[#c4c6cf]/50">
            {statusItems.map((item) => {
              const valueClass =
                item.tone === 'danger'
                  ? 'text-[#ba1a1a]'
                  : item.tone === 'accent'
                    ? 'text-[#43655a]'
                    : item.tone === 'primary'
                      ? 'text-brand-primary'
                      : 'text-[#191c1e]';
              return (
                <div key={item.label} className="flex items-center gap-1.5 text-xs sm:text-sm">
                  <span className="text-[#74777f] font-medium">{item.label}</span>
                  <span className={`font-bold tabular-nums ${valueClass}`}>{item.value}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Right: Idle Controls OR Demo Controls OR Active Pause + Abandon */}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {!isActiveSession && isDemo && (
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#c5ebdd]/80 text-[#002019] text-xs font-bold">
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#43655a] demo-pulse-dot" />
                {t.common.demoHeaderBadge}
              </span>
              {onStopDemo && (
                <button
                  type="button"
                  data-testid="btn-stop-demo-bar"
                  onClick={onStopDemo}
                  className="btn-tactile min-h-12 px-4 rounded-xl bg-white hover:bg-[#f2f4f7] border border-[#c4c6cf] text-[#191c1e] text-xs sm:text-sm font-semibold"
                >
                  {t.common.stopDemo}
                </button>
              )}
            </>
          )}

          {!isActiveSession && !isDemo && (
            <>
              {onStartDemo && (
                <button
                  type="button"
                  data-testid="btn-auto-demo"
                  onClick={onStartDemo}
                  className="btn-tactile min-h-12 px-3.5 rounded-xl bg-[#eef7f4] hover:bg-[#c5ebdd]/80 border border-[#43655a]/45 text-[#002019] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 shrink-0">
                    <path d="M6.5 4.5L15.5 10L6.5 15.5V4.5Z" />
                  </svg>
                  <span>{t.common.autoDemo}</span>
                </button>
              )}
              {rightSlot}
            </>
          )}

          {isActiveSession && (
            <>
              {canPause && onPauseToggle && (
                <button
                  type="button"
                  data-testid="btn-pause-toggle"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onPauseToggle();
                  }}
                  className="btn-tactile min-h-12 px-4 rounded-xl bg-[#eceef1] hover:bg-[#e0e3e6] border border-[#c4c6cf]/80 text-[#191c1e] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                    {phase === 'PAUSED' ? (
                      <path d="M6.5 4.5L15.5 10L6.5 15.5V4.5Z" />
                    ) : (
                      <path d="M6 4.5H8.5V15.5H6V4.5ZM11.5 4.5H14V15.5H11.5V4.5Z" />
                    )}
                  </svg>
                  <span>{phase === 'PAUSED' ? t.common.resume : t.common.pause}</span>
                </button>
              )}

              {onAbandon && (
                <button
                  type="button"
                  data-testid="btn-abandon-session"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onAbandon();
                  }}
                  className="btn-tactile min-h-12 px-4 rounded-xl bg-white hover:bg-[#ffdad6]/50 border border-[#ba1a1a]/35 text-[#ba1a1a] text-xs sm:text-sm font-semibold"
                >
                  {t.common.abandon}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
};
