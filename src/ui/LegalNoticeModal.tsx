/**
 * 程式名稱：LegalNoticeModal.tsx
 * 生成日期：2026-12-06
 * 程式用途：提供繁中／英／日三語使用聲明（非醫療診斷與分數解讀限制）及離線第三方授權查閱介面
 */

import React, { useEffect, useState } from 'react';
import { useI18n } from '../i18n/context';

export interface LegalNoticeModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

const RUNTIME_LICENSES = [
  { name: 'react', version: '19.3.1', license: 'MIT', author: 'Meta Platforms, Inc.' },
  { name: 'react-dom', version: '19.3.1', license: 'MIT', author: 'Meta Platforms, Inc.' },
  { name: 'scheduler', version: '0.28.0', license: 'MIT', author: 'Meta Platforms, Inc.' },
  { name: 'd3-delaunay', version: '6.0.4', license: 'ISC', author: 'Observable, Inc.' },
  { name: 'delaunator', version: '5.1.0', license: 'ISC', author: 'Mapbox' },
  { name: 'robust-predicates', version: '3.0.3', license: 'Unlicense', author: 'Volodymyr Agafonkin' },
  { name: 'dexie', version: '4.4.7', license: 'Apache-2.0', author: 'David Fahlander' },
  { name: 'Workbox (PWA runtime)', version: 'vite-plugin-pwa 0.21.2', license: 'MIT', author: 'Google LLC' },
] as const;

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({ open, onClose }) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<'disclaimer' | 'licenses'>('disclaimer');

  useEffect(() => {
    if (!open) return;
    setTab('disclaimer');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-testid="legal-notice-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-notice-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white rounded-2xl border border-[#c4c6cf] shadow-studio-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#c4c6cf]/60 flex items-center justify-between gap-3">
          <h2 id="legal-notice-title" className="text-base sm:text-lg font-bold text-brand-primary">
            {t.legal.modalTitle}
          </h2>
          <button
            type="button"
            data-testid="btn-close-legal-modal"
            onClick={onClose}
            className="btn-tactile min-h-10 px-3 rounded-xl bg-[#f2f4f7] hover:bg-[#eceef1] text-xs font-semibold text-[#191c1e]"
          >
            {t.common.close}
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-[#c4c6cf]/40 flex gap-2">
          <button
            type="button"
            data-testid="tab-legal-disclaimer"
            aria-pressed={tab === 'disclaimer'}
            onClick={() => setTab('disclaimer')}
            className={`min-h-10 px-3.5 rounded-t-xl text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
              tab === 'disclaimer'
                ? 'border-brand-primary text-brand-primary bg-[#f7f9fc]'
                : 'border-transparent text-[#43474e] hover:bg-[#f2f4f7]'
            }`}
          >
            {t.legal.tabDisclaimer}
          </button>
          <button
            type="button"
            data-testid="tab-legal-licenses"
            aria-pressed={tab === 'licenses'}
            onClick={() => setTab('licenses')}
            className={`min-h-10 px-3.5 rounded-t-xl text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
              tab === 'licenses'
                ? 'border-brand-primary text-brand-primary bg-[#f7f9fc]'
                : 'border-transparent text-[#43474e] hover:bg-[#f2f4f7]'
            }`}
          >
            {t.legal.tabLicenses}
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-[#191c1e] leading-relaxed">
          {tab === 'disclaimer' ? (
            <>
              <div className="p-3.5 rounded-xl bg-[#f7f9fc] border border-[#c4c6cf]/60 space-y-2">
                <h3 className="font-bold text-brand-primary">{t.legal.nonClinicalTitle}</h3>
                <p>{t.legal.nonClinicalBody}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f7f9fc] border border-[#c4c6cf]/60 space-y-2">
                <h3 className="font-bold text-brand-primary">{t.legal.scoreLimitsTitle}</h3>
                <p>{t.legal.scoreLimitsBody}</p>
              </div>
              <p className="text-[11px] sm:text-xs text-[#74777f]">{t.legal.offlineNote}</p>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-[#43474e]">{t.legal.licensesIntro}</p>
              <div className="divide-y divide-[#c4c6cf]/40 border border-[#c4c6cf]/60 rounded-xl overflow-hidden">
                {RUNTIME_LICENSES.map((pkg) => (
                  <div
                    key={pkg.name}
                    className="px-3.5 py-2.5 bg-[#f7f9fc] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-semibold text-brand-primary">{pkg.name}</span>
                      <span className="ml-2 text-[11px] text-[#74777f]">v{pkg.version}</span>
                      <div className="text-[11px] text-[#43474e]">{pkg.author}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#c4c6cf]/70 text-[11px] font-semibold text-[#191c1e]">
                      {pkg.license}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-[#f7f9fc] border border-[#c4c6cf]/60 space-y-1">
                <div className="font-semibold text-brand-primary text-xs">
                  Apache-2.0 NOTICE (Dexie.js)
                </div>
                <pre className="text-[11px] font-mono text-[#43474e] whitespace-pre-wrap">
                  {`Dexie.js — Copyright (c) 2014-2017 David Fahlander\nLicensed under the Apache License, Version 2.0`}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
