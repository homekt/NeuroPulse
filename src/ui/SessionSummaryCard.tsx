/**
 * 程式名稱：SessionSummaryCard.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:20
 * 程式用途：提供統一的測驗結算卡片、環境品質異常提醒與再練一次／返回主畫面按鈕
 */

import React from 'react';
import type { QualityFlags } from '../core/types';

export interface SummaryMetricTile {
  label: string;
  value: string;
  accent?: 'primary' | 'success' | 'danger' | 'neutral';
}

export interface SessionSummaryCardProps {
  readonly testId?: string;
  readonly title?: string;
  readonly metrics: readonly SummaryMetricTile[];
  readonly qualityFlags: QualityFlags;
  readonly onRestart: (e: React.PointerEvent<HTMLButtonElement>) => void;
  readonly onReturnHome: () => void;
}

export const SessionSummaryCard: React.FC<SessionSummaryCardProps> = ({
  testId,
  title = '本輪訓練結算',
  metrics,
  qualityFlags,
  onRestart,
  onReturnHome,
}) => {
  const hasAnyWarning =
    qualityFlags.hadFrameDrop ||
    qualityFlags.hadVisibilityHidden ||
    qualityFlags.hadAudioFallback;

  return (
    <div
      data-testid={testId}
      className="rounded-2xl bg-[#f7f9fc] border border-[#c4c6cf]/70 p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold text-brand-primary">{title}</h2>
          <span
            data-testid="session-saved-badge"
            className="px-2.5 py-1 rounded-full bg-[#c5ebdd] text-[#002019] text-xs font-semibold"
          >
            ✓ 成績已自動儲存至本機紀錄
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {!hasAnyWarning ? (
            <span className="px-2.5 py-1 rounded-full bg-[#c5ebdd] text-[#002019] text-xs font-semibold">
              有效基準（無異常標記）
            </span>
          ) : (
            <>
              {qualityFlags.hadFrameDrop && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                  偵測掉幀
                </span>
              )}
              {qualityFlags.hadVisibilityHidden && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                  曾切出視窗
                </span>
              )}
              {qualityFlags.hadAudioFallback && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                  音訊降級
                </span>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {metrics.map((m) => {
          const valColor =
            m.accent === 'primary'
              ? 'text-brand-primary'
              : m.accent === 'success'
                ? 'text-[#43655a]'
                : m.accent === 'danger'
                  ? 'text-[#ba1a1a]'
                  : 'text-[#191c1e]';
          return (
            <div
              key={m.label}
              className="bg-white p-3.5 rounded-xl border border-[#c4c6cf]/60 shadow-xs"
            >
              <div className="text-xs font-medium text-[#74777f]">{m.label}</div>
              <div className={`text-lg font-bold tabular-nums mt-0.5 ${valColor}`}>
                {m.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={onReturnHome}
          className="btn-tactile min-h-12 px-5 rounded-xl bg-white hover:bg-[#f2f4f7] border border-[#c4c6cf] text-[#43474e] text-sm font-semibold"
        >
          返回主畫面
        </button>
        <button
          type="button"
          onPointerDown={onRestart}
          className="btn-tactile min-h-12 px-5 rounded-xl bg-brand-primary text-white text-sm font-semibold hover:opacity-95"
        >
          再練一次
        </button>
      </div>
    </div>
  );
};
