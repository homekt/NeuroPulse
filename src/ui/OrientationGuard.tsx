/**
 * 程式名稱：OrientationGuard.tsx
 * 生成日期：2026-12-05
 * 生成時間：15:48
 * 程式用途：於手機直立視口窄幅模式顯示橫向操作建議橫幅（針對舒爾特方格與多目標追蹤）
 */

import React, { useEffect, useState } from 'react';

export interface OrientationGuardProps {
  moduleLabel: string;
}

export const OrientationGuard: React.FC<OrientationGuardProps> = ({ moduleLabel }) => {
  const [isNarrowPortrait, setIsNarrowPortrait] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = (): void => {
      const narrow = window.innerWidth < 640 && window.innerHeight > window.innerWidth;
      setIsNarrowPortrait(narrow);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (!isNarrowPortrait || dismissed) {
    return null;
  }

  return (
    <div
      role="note"
      className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 flex items-center justify-between gap-3"
    >
      <p className="text-xs sm:text-sm leading-relaxed">
        建議將裝置轉為橫向（Landscape）以獲得「{moduleLabel}」最佳視覺視野與觸控熱區體驗。
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="min-h-12 min-w-12 px-3 rounded-lg bg-amber-200 hover:bg-amber-300 text-xs font-semibold shrink-0"
      >
        關閉
      </button>
    </div>
  );
};
