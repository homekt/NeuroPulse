/**
 * 程式名稱：moduleGuides.ts
 * 生成日期：2026-12-05
 * 生成時間：16:46
 * 程式用途：定義九大認知訓練模組之科學原理、操作方法、指標解讀與個人最佳成績計算工具
 */

import type { ModuleId, SessionRecord } from '../core/types';
import type { Locale } from '../core/preferences';
import { MODULE_GUIDES_EN, MODULE_GUIDES_ES, MODULE_GUIDES_JA } from '../i18n/guides';

export interface ModuleGuide {
  readonly id: ModuleId;
  readonly title: string;
  readonly domain: string;
  readonly principle: string;
  readonly methods: readonly string[];
  readonly metricExplanation: string;
  readonly higherIsBetter: boolean;
}

export const MODULE_GUIDES: Record<ModuleId, ModuleGuide> = {
  schulte: {
    id: 'schulte',
    title: '1. 舒爾特方格（Schulte Table）',
    domain: '空間與視覺搜尋',
    principle:
      '透過將視線穩定錨定於盤面中央並利用「周邊視野（Peripheral Vision）」平行掃描周圍數字，練習在本任務中以穩定凝視定位數字、減少不必要眼球跳視（Saccade）。Voronoi 變體圖型（圓形、正六邊形、正八邊形、菱形、方形有機）移除規則行列對齊線索，數字 1 固定於幾何中心作為中央凝視錨點。',
    methods: [
      '先選擇「標準方格 (3×3～9×9)」或「Voronoi 變體圖型」（圓形／正六邊形／正八邊形／菱形／方形有機，搭配 16／25／36／49 格），確認預覽盤面後點擊「開始訓練」。',
      '雙眼盡量注視盤面中心區域，以餘光定位目標，由 1 依序點擊至最大數字 K（Voronoi 模式之 1 固定於中央橙色錨點）。',
      '點錯數字不會推進目標進度，系統會記錄失誤次數 errorCount；測驗中可隨時按 Esc 暫停或點擊放棄。',
    ],
    metricExplanation:
      '主指標為 completionTimeMs（完成全部數字之有效耗時，單位毫秒 ms），已自動扣除暫停時間；數值越低代表視覺搜尋與注意力穩定度越佳。',
    higherIsBetter: false,
  },
  mot: {
    id: 'mot',
    title: '2. 多目標追蹤（MOT）',
    domain: '空間與視覺搜尋',
    principle:
      '基於 Pylyshyn 的多重視覺索引理論（FINST），訓練大腦同時分配多個空間注意力焦點並於動態干擾物交錯碰撞時持續維持目標身分。結合對稱乘除階梯法（Symmetric Staircase，步長比 1.15），精確收斂至個人極限追蹤速率。',
    methods: [
      '設定總球數 M（8～16 顆）與目標球數 T（3～6 顆）後點擊「開始訓練」，單回合固定執行 10 個試次。',
      '每試次分為四階段：亮橙色標記目標（2 秒）→ 全體變為同色球體彈性碰撞移動（8 秒）→ 靜止後點選出 T 顆目標球並按確認 → 立即顯示回饋。',
      '該試次 T 顆全對則下一題球速 ×1.15，任一顆答錯則球速 ÷1.15；中途按 Esc 可凍結球體暫停。',
    ],
    metricExplanation:
      '主指標為 last6GeoMeanSpeedPxPerSec（第 5 至第 10 題速度之幾何平均，單位 px/s）；數值越高代表動態多目標分配注意力的上限越強。',
    higherIsBetter: true,
  },
  tmt: {
    id: 'tmt',
    title: '3. 連線測驗（TMT-A / TMT-B）',
    domain: '空間與視覺搜尋',
    principle:
      '源自神經心理學經典測驗 Trail Making Test。TMT-A 評估視覺掃描與視動協調速度；TMT-B 要求在「數字」與「字母」兩套心理序列間不斷切換，專責測驗前額葉執行功能（Cognitive Flexibility / Set-Shifting）。所有節點均經幾何防交叉演算法生成，保證線段 100% 不相交。',
    methods: [
      '選擇 TMT-A（1→2→…→25）或 TMT-B（1→A→2→B→…→12→L→13）後點擊「開始訓練」。',
      '從亮橙色起點「1」開始，可用滑鼠／觸控逐一點擊節點，或按住拖曳劃線依序串聯至第 25 個節點。',
      '建議於同一裝置 24 小時內分別完成一次 TMT-A 與 TMT-B，儀表板將自動計算您的認知轉換成本 ΔT。',
    ],
    metricExplanation:
      '主指標為 completionTimeMs（完成 25 節點總毫秒數，越低越好）；儀表板配對計算 ΔT = TMT-B − TMT-A，ΔT 越小代表雙軌規則切換損耗越低。',
    higherIsBetter: false,
  },
  stroop: {
    id: 'stroop',
    title: '4. 史楚普測驗（Stroop Test）',
    domain: '極速反應與抑制控制',
    principle:
      '利用人類自動化閱讀優勢與顏色命名任務之間的衝突，測量大腦抑制強勢自動化反應（字義）並維持目標導向控制（墨水顏色）的能力，核心涉及前扣帶迴（ACC）與背外側前額葉（DLPFC）之衝突監控機制。',
    methods: [
      '點擊「開始測驗（48 題）」，包含 16 題一致、24 題不一致與 8 題中性「XXXX」刺激。',
      '專注「字體本身的墨水顏色」，忽略文字寫的是什麼字；每題限時 2.5 秒內作答。',
      '可使用鍵盤 R/1（紅）、G/2（綠）、B/3（藍）、Y/4（黃），或直接點擊畫面下方四色按鈕。',
    ],
    metricExplanation:
      '主指標為 stroopEffectMs（不一致題有效平均反應時 − 一致題有效平均反應時，自動剔除錯誤與 <150ms 搶答試次）；差值越小代表抗語義干擾控制力越強。',
    higherIsBetter: false,
  },
  flanker: {
    id: 'flanker',
    title: '5. 側翼任務（Eriksen Flanker）',
    domain: '極速反應與抑制控制',
    principle:
      '經典空間選擇性注意與反應抑制範式。螢幕中央箭頭僅閃現 200 毫秒（以螢幕更新率換算整數幀數鎖定呈現），迫使大腦在極短視覺暴露下過濾兩側同向或反向箭頭干擾，鎖定核心目標方向。',
    methods: [
      '點擊「開始測驗（60 題）」，左向與右向目標各佔 30 題，一致／不一致／中性六種條件完全均衡。',
      '注視中央「+」十字，箭頭閃現後僅依據「最中間那支箭頭的方向」作答（總反應窗 1.5 秒）。',
      '鍵盤可使用方向鍵 ← / → 或 F / J 鍵，行動裝置可直接點擊畫面下方左／右大按鈕。',
    ],
    metricExplanation:
      '主指標為 flankerEffectMs（不一致題有效平均反應時 − 一致題有效平均反應時，剔除錯誤與 <150ms 搶答）；數值越低代表空間注意聚焦與側翼抗干擾能力越好。',
    higherIsBetter: false,
  },
  sdmt: {
    id: 'sdmt',
    title: '6. 符號數字模態測驗（SDMT）',
    domain: '極速反應與抑制控制',
    principle:
      '評估資訊處理速度（Information Processing Speed）、視覺掃描效率與短期聯想配對能力。每次測驗隨機抽取 9 個幾何符號並洗牌雙射至數字 1～9，避免背誦舊金鑰造成練習效應偏差。',
    methods: [
      '點擊「開始測驗」後先完成 6 題不計時暖身練習，隨後自動進入 90 秒正式計時挑戰。',
      '對照畫面上方的「符號—數字金鑰列」，為中央出現的幾何符號輸入對應數字（1～9）。',
      '可使用鍵盤數字鍵 1～9（含右側數字鍵盤）或畫面數字按鍵；輸入後立即跳下一題，答錯不倒扣。',
    ],
    metricExplanation:
      '主指標為 correctCount（90 秒內正確完成題數），同步記錄正確率與錯誤題數；題數越多代表視覺搜尋與符號編碼速度越快。',
    higherIsBetter: true,
  },
  'dual-n-back': {
    id: 'dual-n-back',
    title: '7. 雙重 N-Back（Dual N-Back）',
    domain: '工作記憶與序列',
    principle:
      '同時挑戰視覺空間（3×3 九宮格位置）與聽覺語音（8 個抗混淆輔音字母 C,H,K,L,Q,R,S,T）兩條工作記憶迴路，要求受試者持續進行序列更新（Updating）與 N 步前記憶比對。每輪 20 個計分試次固定配置各通道 6 次匹配、14 次非匹配，杜絕機率偏移。',
    methods: [
      '選擇起始難度 N（1～9）與刺激節奏（標準 2500ms / 緊湊 1200ms / 極速 400ms）後點擊「開始訓練」。',
      '前 N 題為暖身記憶題（不計分）；從第 N+1 題起，若當前「亮格位置」與 N 步前相同按 KeyA（位置匹配），若「語音字母」與 N 步前相同按 KeyL（聲音匹配），兩者皆同則兩鍵都要按。',
      '採用雙通道對稱事件正確率計算（雙重匹配只按對一邊仍獲 50% 部分分）；綜合正確率 ≥ 80% 自動升 N+1，< 50% 則降 N-1。',
    ],
    metricExplanation:
      '主指標為 accuracy（雙通道綜合正確率 0%～100%，計算公式為 (Hits_V + Hits_A) / (Hits + Misses + FalseAlarms)），並紀錄當前挑戰之 N 值。',
    higherIsBetter: true,
  },
  corsi: {
    id: 'corsi',
    title: '8. 科西積木點擊測驗（Corsi Block）',
    domain: '工作記憶與序列',
    principle:
      '靈感源自視空間工作記憶廣度（Visuospatial Working Memory Span）範式。採用獨立設計之正規化非對稱 9 方塊座標並於每次練習隨機旋轉／翻轉以減少空間記憶慣性；順向練習短期序列保持，逆向則加入序列反轉重組。本工具僅供一般練習，非臨床常模測驗。',
    methods: [
      '選擇「順向 (Forward)」或「逆向 (Backward)」模式後點擊「開始測驗」。',
      '測驗自長度 L=3 開始，每個長度固定執行 2 個試次（即使第 1 題答對仍會進行第 2 題以累計總分）；任一試次答對即可晉級 L+1，連續兩次答錯（2-Strike）立即終止。',
      '觀察橙色亮燈順序後，順向依原順序、逆向依倒序依序點擊方塊作答。',
    ],
    metricExplanation:
      '主指標為 corsiSpan（通過的最大序列長度，若 L=3 連錯兩次則為 0），另記錄總分（Span × 總答對試次數）；廣度越大代表空間序列工作記憶容量越高。',
    higherIsBetter: true,
  },
  rsvp: {
    id: 'rsvp',
    title: '9. 快速序列視覺呈現（RSVP）',
    domain: '工作記憶與序列',
    principle:
      '透過將詞彙逐一置中顯示於螢幕中央，減少傳統閱讀中眼球掃視（Saccade）與回視（Regression）的移動，並在逗號（1.4×）與句末（2.0×）自動延長停頓時間幫助語意整合（註：高速呈現下理解率可能下降）。',
    methods: [
      '選擇「內建多語題庫（9 篇，讀完附 3 題理解測驗）」或「自由貼上／匯入 .txt 文本」，並以滑桿調整目標速度（150～1000 WPM）。',
      '點擊「開始速讀」，將視線輕放於畫面中央，讓詞彙流置中閃過（可隨時按 Esc 暫停）。',
      '內建短文閱讀完畢後完成 3 題四選一測驗；自由貼文因無標準題庫，結算正確率會明確標示為「N/A — 無測驗題」。',
    ],
    metricExplanation:
      '主指標為 wpm（每分鐘閱讀詞數）；建議在維持內建理解測驗正確率 ≥ 67% 的前提下逐步調升 WPM。',
    higherIsBetter: true,
  },
};

export function getModuleGuide(moduleId: ModuleId, locale: Locale = 'zh-TW'): ModuleGuide {
  if (locale === 'en') return MODULE_GUIDES_EN[moduleId];
  if (locale === 'ja') return MODULE_GUIDES_JA[moduleId];
  if (locale === 'es') return MODULE_GUIDES_ES[moduleId];
  return MODULE_GUIDES[moduleId];
}

export function formatSessionMetric(
  s: Pick<SessionRecord, 'moduleId' | 'primaryMetricValue'>,
  locale: Locale = 'zh-TW',
): string {
  if (Number.isNaN(s.primaryMetricValue)) {
    return locale === 'en'
      ? 'Insufficient valid trials'
      : locale === 'ja'
        ? '有効試行不足'
        : locale === 'es'
          ? 'Ensayos válidos insuficientes'
          : '有效試次不足';
  }
  if (s.moduleId === 'dual-n-back') return `${(s.primaryMetricValue * 100).toFixed(1)}%`;
  if (
    s.moduleId === 'schulte' ||
    s.moduleId === 'tmt' ||
    s.moduleId === 'stroop' ||
    s.moduleId === 'flanker'
  ) {
    return `${s.primaryMetricValue.toFixed(1)} ms`;
  }
  if (s.moduleId === 'mot') return `${s.primaryMetricValue.toFixed(1)} px/s`;
  if (s.moduleId === 'corsi') {
    return locale === 'en'
      ? `${s.primaryMetricValue} blocks`
      : locale === 'ja'
        ? `${s.primaryMetricValue} 個`
        : locale === 'es'
          ? `${s.primaryMetricValue} bloques`
          : `${s.primaryMetricValue} 塊`;
  }
  if (s.moduleId === 'rsvp') return `${s.primaryMetricValue} WPM`;
  if (s.moduleId === 'sdmt') {
    return locale === 'en'
      ? `${s.primaryMetricValue} pts`
      : locale === 'ja'
        ? `${s.primaryMetricValue} 問`
        : locale === 'es'
          ? `${s.primaryMetricValue} pts`
          : `${s.primaryMetricValue} 題`;
  }
  return String(s.primaryMetricValue);
}

export function computePersonalBest(
  moduleId: ModuleId,
  sessions: readonly SessionRecord[],
): SessionRecord | null {
  const valid = sessions.filter(
    (s) => s.moduleId === moduleId && Number.isFinite(s.primaryMetricValue),
  );
  if (valid.length === 0) return null;

  const higherIsBetter = MODULE_GUIDES[moduleId].higherIsBetter;
  let best = valid[0]!;
  for (let i = 1; i < valid.length; i++) {
    const curr = valid[i]!;
    if (higherIsBetter) {
      if (curr.primaryMetricValue > best.primaryMetricValue) {
        best = curr;
      }
    } else if (curr.primaryMetricValue < best.primaryMetricValue) {
      best = curr;
    }
  }
  return best;
}

export function formatSessionDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
}
