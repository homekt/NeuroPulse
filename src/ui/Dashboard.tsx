/**
 * 程式名稱：Dashboard.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:48
 * 程式用途：依 Stitch 非對稱 Bento 設計實作個人認知儀表板、模組 PB 統計、篩選刪除與本機備份管理
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ModuleId, SessionInputProfile, SessionRecord } from '../core/types';
import {
  computePersonalBest,
  formatSessionDateTime,
  formatSessionMetric,
} from '../data/moduleGuides';
import { computeTmtSwitchingCost } from '../modules/tmt/engine';
import { exportBackupJson, exportSessionsCsv, importBackupJson } from '../storage/backup';
import { db } from '../storage/db';
import { MODULE_NAV_ITEMS, type ModuleNavItem } from './Layout';

export interface DashboardProps {
  readonly refreshSignal: number;
  readonly onLaunchModule: (moduleId: ModuleId) => void;
}

const CHART_W = 680;
const CHART_H = 260;
const PAD_L = 56;
const PAD_R = 24;
const PAD_T = 24;
const PAD_B = 36;

const TRACK_STYLES: Record<
  Exclude<SessionInputProfile, 'mixed'>,
  { label: string; stroke: string; dash?: string }
> = {
  keyboard: { label: '鍵盤（實線）', stroke: '#022448' },
  touch: { label: '觸控（虛線）', stroke: '#43655a', dash: '8 5' },
  mouse: { label: '滑鼠（點線）', stroke: '#64748B', dash: '2 4' },
};

const DOMAIN_META: Record<
  ModuleNavItem['category'],
  { title: string; pillClass: string }
> = {
  spatial: { title: '空間與視覺搜尋', pillClass: 'bg-[#c5ebdd] text-[#002019]' },
  speed: { title: '極速反應與抑制控制', pillClass: 'bg-[#d5e3ff] text-[#001c3b]' },
  memory: { title: '工作記憶與序列', pillClass: 'bg-[#ffdcbd] text-[#2c1600]' },
};

export const Dashboard: React.FC<DashboardProps> = ({ refreshSignal, onLaunchModule }) => {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [selectedModule, setSelectedModule] = useState<ModuleId>('schulte');
  const [historyFilter, setHistoryFilter] = useState<'all' | ModuleId>('all');
  const [backupMessage, setBackupMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadSessions = useCallback(async () => {
    const rows = await db.sessions.orderBy('startedAt').toArray();
    setSessions(rows);
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions, refreshSignal]);

  const moduleSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.moduleId === selectedModule && !Number.isNaN(s.primaryMetricValue),
      ),
    [selectedModule, sessions],
  );

  const filteredHistory = useMemo(() => {
    const list =
      historyFilter === 'all'
        ? sessions
        : sessions.filter((s) => s.moduleId === historyFilter);
    return list.slice().reverse().slice(0, 20);
  }, [historyFilter, sessions]);

  const switchingCost = useMemo(() => computeTmtSwitchingCost(sessions), [sessions]);
  const selectedNav = useMemo(
    () => MODULE_NAV_ITEMS.find((m) => m.id === selectedModule) ?? MODULE_NAV_ITEMS[0]!,
    [selectedModule],
  );

  const chartData = useMemo(() => {
    if (moduleSessions.length === 0) return null;
    const values = moduleSessions.map((s) => s.primaryMetricValue);
    let minV = Math.min(...values);
    let maxV = Math.max(...values);
    if (minV === maxV) {
      minV = minV - 10;
      maxV = maxV + 10;
    }
    const plotW = CHART_W - PAD_L - PAD_R;
    const plotH = CHART_H - PAD_T - PAD_B;
    const count = moduleSessions.length;

    const mapPoint = (idx: number, val: number): { x: number; y: number } => {
      const x = count === 1 ? PAD_L + plotW / 2 : PAD_L + (idx / (count - 1)) * plotW;
      const y = PAD_T + (1 - (val - minV) / (maxV - minV)) * plotH;
      return { x, y };
    };

    const byTrack: Record<SessionInputProfile, { x: number; y: number; s: SessionRecord }[]> = {
      keyboard: [],
      touch: [],
      mouse: [],
      mixed: [],
    };

    moduleSessions.forEach((s, idx) => {
      const pt = mapPoint(idx, s.primaryMetricValue);
      byTrack[s.inputProfile].push({ ...pt, s });
    });

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      y: PAD_T + (1 - ratio) * plotH,
      val: minV + ratio * (maxV - minV),
    }));

    return { minV, maxV, byTrack, ticks };
  }, [moduleSessions]);

  const triggerDownload = (content: string, filename: string, mime: string): void => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = async (): Promise<void> => {
    const json = await exportBackupJson(db);
    triggerDownload(json, `cognitive-trainer-backup-${Date.now()}.json`, 'application/json');
    setBackupMessage({ type: 'ok', text: '已匯出 JSON 備份檔。' });
  };

  const handleExportCsv = (): void => {
    const csv = exportSessionsCsv(sessions);
    triggerDownload(csv, `cognitive-trainer-report-${Date.now()}.csv`, 'text/csv;charset=utf-8');
    setBackupMessage({ type: 'ok', text: '已匯出 CSV 報表。' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const res = await importBackupJson(raw, db);
      await loadSessions();
      setBackupMessage({
        type: 'ok',
        text: `匯入成功：新增 ${res.importedSessions} 筆紀錄，略過 ${res.skippedDuplicates} 筆重複紀錄。`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'err',
        text: err instanceof Error ? err.message : '匯入失敗，資料庫維持原狀。',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteSession = async (id: number | undefined): Promise<void> => {
    if (id === undefined) return;
    await db.sessions.delete(id);
    await loadSessions();
  };

  return (
    <div className="space-y-6">
      {/* Top Heading + Backup Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-primary">
            個人認知儀表板
          </h1>
          <p className="text-xs sm:text-sm text-[#43474e]">
            100% 本機 IndexedDB 儲存，依作答輸入裝置分軌繪製進步曲線，排除跨硬體延遲污染。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleExportJson();
            }}
            className="btn-tactile min-h-12 px-4 rounded-xl bg-white hover:bg-[#f2f4f7] border border-[#c4c6cf] text-[#191c1e] text-xs sm:text-sm font-semibold"
          >
            匯出 JSON 備份
          </button>
          <label className="btn-tactile min-h-12 px-4 rounded-xl bg-white hover:bg-[#f2f4f7] border border-[#c4c6cf] text-[#191c1e] text-xs sm:text-sm font-semibold inline-flex items-center cursor-pointer">
            還原 JSON 備份
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                void handleImportJson(e);
              }}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-tactile min-h-12 px-4 rounded-xl bg-brand-navy text-white text-xs sm:text-sm font-semibold hover:opacity-95"
          >
            匯出 CSV 報表
          </button>
        </div>
      </div>

      {backupMessage && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium border ${
            backupMessage.type === 'ok'
              ? 'bg-[#c5ebdd]/60 border-[#43655a]/30 text-[#002019]'
              : 'bg-[#ffdad6] border-[#ba1a1a]/30 text-[#93000a]'
          }`}
        >
          {backupMessage.text}
        </div>
      )}

      {/* Asymmetric Upper Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#c4c6cf]/60 p-5 sm:p-6 shadow-studio flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-brand-primary">
                三軌輸入裝置基準線趨勢圖
              </h2>
              <p className="text-xs text-[#74777f]">
                依作答輸入裝置獨立繪製，避免鍵盤與觸控延遲混淆進步幅度。
              </p>
            </div>
            <select
              aria-label="選擇趨勢圖模組"
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value as ModuleId)}
              className="min-h-12 px-3.5 rounded-xl border border-[#c4c6cf] bg-[#f7f9fc] text-sm font-semibold text-[#191c1e]"
            >
              {MODULE_NAV_ITEMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#43474e]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-[#022448] inline-block" /> 鍵盤（實線）
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-[#43655a] inline-block" /> 觸控（虛線）
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dotted border-[#64748B] inline-block" /> 滑鼠（點線）
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#fdba74] border border-[#2c1600] inline-block" /> 混合（散點）
            </span>
          </div>

          {chartData ? (
            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                className="w-full h-auto block"
                role="img"
                aria-label="三軌認知指標趨勢圖"
              >
                {chartData.ticks.map((tick) => (
                  <g key={tick.y}>
                    <line
                      x1={PAD_L}
                      y1={tick.y}
                      x2={CHART_W - PAD_R}
                      y2={tick.y}
                      stroke="#E6E8EB"
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={PAD_L - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      fontSize={11}
                      fill="#74777F"
                    >
                      {tick.val.toFixed(0)}
                    </text>
                  </g>
                ))}

                <line
                  x1={PAD_L}
                  y1={PAD_T}
                  x2={PAD_L}
                  y2={CHART_H - PAD_B}
                  stroke="#C4C6CF"
                  strokeWidth={1.5}
                />
                <line
                  x1={PAD_L}
                  y1={CHART_H - PAD_B}
                  x2={CHART_W - PAD_R}
                  y2={CHART_H - PAD_B}
                  stroke="#C4C6CF"
                  strokeWidth={1.5}
                />

                {(['keyboard', 'touch', 'mouse'] as const).map((track) => {
                  const pts = chartData.byTrack[track];
                  if (pts.length === 0) return null;
                  const spec = TRACK_STYLES[track];
                  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  return (
                    <g key={track}>
                      {pts.length > 1 && (
                        <path
                          d={d}
                          fill="none"
                          stroke={spec.stroke}
                          strokeWidth={2.5}
                          strokeDasharray={spec.dash}
                        />
                      )}
                      {pts.map((p) => (
                        <circle
                          key={p.s.sessionId}
                          cx={p.x}
                          cy={p.y}
                          r={4.5}
                          fill="#FFFFFF"
                          stroke={spec.stroke}
                          strokeWidth={2.5}
                        />
                      ))}
                    </g>
                  );
                })}

                {chartData.byTrack.mixed.map((p) => (
                  <circle
                    key={p.s.sessionId}
                    cx={p.x}
                    cy={p.y}
                    r={5}
                    fill="#FDBA74"
                    stroke="#2C1600"
                    strokeWidth={1.5}
                  />
                ))}
              </svg>
            </div>
          ) : (
            <div className="py-14 rounded-xl bg-[#f7f9fc] border border-dashed border-[#c4c6cf] text-center text-sm text-[#74777f]">
              「{selectedNav.label}」尚無紀錄，完成一輪訓練後將在此繪製分軌曲線。
            </div>
          )}
        </div>

        {/* Right 4-Col Stacked KPI Column */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6cf]/60 p-5 shadow-studio">
            <div className="text-xs font-semibold text-[#74777f]">累計完成場次</div>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-brand-primary tabular-nums">
                {sessions.length}
              </span>
              <span className="text-xs font-medium text-[#43655a] bg-[#c5ebdd]/70 px-2 py-0.5 rounded-full">
                本機永久保存
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#c4c6cf]/60 p-5 shadow-studio flex-1">
            <div className="text-xs font-semibold text-[#74777f]">
              TMT 轉換成本 (ΔT = TMT-B − TMT-A)
            </div>
            {switchingCost ? (
              <div className="mt-1.5 space-y-1">
                <div className="text-3xl font-extrabold text-brand-primary tabular-nums">
                  {(switchingCost.deltaMs / 1000).toFixed(2)} s
                </div>
                <p className="text-xs text-[#43474e]">
                  {Math.round(switchingCost.deltaMs)} ms · 同裝置 {switchingCost.inputProfile}（24h 內配對）
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#74777f] leading-relaxed">
                尚無同裝置 24 小時內配對的 TMT-A 與 TMT-B 紀錄。
              </p>
            )}
          </div>

          <div className="bg-brand-primary rounded-2xl p-5 text-white shadow-studio space-y-3">
            <div className="text-xs font-medium text-[#adc8f5]">快速進入訓練（含原理與方法說明）</div>
            <div className="text-lg font-bold">{selectedNav.label}</div>
            <button
              type="button"
              onClick={() => onLaunchModule(selectedModule)}
              className="btn-tactile w-full min-h-12 px-4 rounded-xl bg-white text-brand-primary text-sm font-bold hover:bg-[#f2f4f7]"
            >
              前往訓練 →
            </button>
          </div>
        </div>
      </div>

      {/* 9 Training Modules Studio Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-brand-primary">認知訓練模組工作室</h2>
          <span className="text-xs font-medium text-[#74777f]">3 大領域 · 9 項標準化範式（內建原理與紀錄）</span>
        </div>

        {(['spatial', 'speed', 'memory'] as const).map((cat) => {
          const meta = DOMAIN_META[cat];
          const items = MODULE_NAV_ITEMS.filter((m) => m.category === cat);
          return (
            <div key={cat} className="space-y-2.5">
              <div className="text-xs font-bold text-[#43474e] tracking-wide">{meta.title}</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {items.map((item) => {
                  const modSessions = sessions.filter((s) => s.moduleId === item.id);
                  const pb = computePersonalBest(item.id, modSessions);
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-[#c4c6cf]/60 p-4 shadow-studio flex flex-col justify-between gap-4 hover:border-brand-primary transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${meta.pillClass}`}
                          >
                            {meta.title}
                          </span>
                          <span className="text-[11px] font-medium text-[#74777f] tabular-nums">
                            {modSessions.length > 0
                              ? `${modSessions.length} 場 · 最佳 ${pb ? formatSessionMetric(pb) : 'N/A'}`
                              : '尚未紀錄'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-brand-primary">{item.label}</h3>
                        <p className="text-xs text-[#43474e] leading-relaxed">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchModule(item.id)}
                        className="btn-tactile w-full min-h-12 px-4 rounded-xl bg-[#f2f4f7] hover:bg-[#e6e8eb] text-brand-primary text-sm font-semibold flex items-center justify-between"
                      >
                        <span>開始訓練與查看說明</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Sessions Table */}
      <div className="bg-white rounded-2xl border border-[#c4c6cf]/60 p-5 sm:p-6 shadow-studio space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-brand-primary">近期訓練場次紀錄</h2>
            <span className="text-xs text-[#74777f]">顯示最近 20 筆本機紀錄</span>
          </div>

          <select
            aria-label="篩選模組歷史紀錄"
            value={historyFilter}
            onChange={(e) => setHistoryFilter(e.target.value as 'all' | ModuleId)}
            className="min-h-12 px-3 rounded-xl border border-[#c4c6cf] bg-[#f7f9fc] text-xs sm:text-sm font-semibold text-[#191c1e]"
          >
            <option value="all">全部模組</option>
            {MODULE_NAV_ITEMS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="text-sm text-[#74777f] py-4">尚無符合條件的訓練紀錄，請選擇上方任一模組開始。</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#c4c6cf]/60 text-[#74777f]">
                  <th className="py-2.5 pr-3 font-semibold">日期時間</th>
                  <th className="py-2.5 pr-4 font-semibold">模組 / 變體</th>
                  <th className="py-2.5 pr-4 font-semibold">主指標</th>
                  <th className="py-2.5 pr-4 font-semibold">正確率</th>
                  <th className="py-2.5 pr-4 font-semibold">輸入裝置</th>
                  <th className="py-2.5 pr-3 font-semibold">品質旗標</th>
                  <th className="py-2.5 text-right font-semibold">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((s) => (
                  <tr key={s.sessionId} className="border-b border-[#eceef1] last:border-b-0">
                    <td className="py-3 pr-3 text-[#43474e] tabular-nums whitespace-nowrap">
                      {formatSessionDateTime(s.startedAt)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#191c1e]">
                      {s.moduleId} <span className="text-[#74777f] font-normal">({s.variant})</span>
                    </td>
                    <td className="py-3 pr-4 font-bold text-brand-primary tabular-nums">
                      {formatSessionMetric(s)}
                    </td>
                    <td className="py-3 pr-4 text-[#43474e] tabular-nums">
                      {s.accuracy === null
                        ? 'N/A — 無測驗題'
                        : `${(s.accuracy * 100).toFixed(1)}%`}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f2f4f7] text-[#43474e] text-xs font-medium">
                        {s.inputProfile}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {s.qualityFlags.hadFrameDrop && (
                          <span className="px-2 py-0.5 rounded-full bg-[#ffdcbd] text-[#2c1600] text-xs font-medium">
                            掉幀
                          </span>
                        )}
                        {s.qualityFlags.hadVisibilityHidden && (
                          <span className="px-2 py-0.5 rounded-full bg-[#ffdcbd] text-[#2c1600] text-xs font-medium">
                            切出背景
                          </span>
                        )}
                        {s.qualityFlags.hadAudioFallback && (
                          <span className="px-2 py-0.5 rounded-full bg-[#ffdcbd] text-[#2c1600] text-xs font-medium">
                            音訊降級
                          </span>
                        )}
                        {!s.qualityFlags.hadFrameDrop &&
                          !s.qualityFlags.hadVisibilityHidden &&
                          !s.qualityFlags.hadAudioFallback && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#c5ebdd] text-[#002019] text-xs font-semibold">
                              有效基準
                            </span>
                          )}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          void handleDeleteSession(s.id);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50"
                      >
                        刪除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
