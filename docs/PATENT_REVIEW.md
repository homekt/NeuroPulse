# 專利初篩與 FTO 工作紀錄

基準：NeuroPulse v2.2 / `b6f43c5d3c8b26c36b8ac6350ac45216aadf1246`；更新日期：2026-12-06。

> [!IMPORTANT]
> 本文件為工程層級之專利初篩與技術比對紀錄，**不構成正式法律意見、自由實施（FTO）結論、專利無效判定或不侵權保證**。所有涉及法律效力與侵權評估之事項，須由具備資格之專利律師於目標發布法域完成正式審查。

---

## 一、已識別候選專利族與法律狀態（公開資料庫初篩）

### 1. RSVP / ORP 序列文字顯示專利族（Spritz Technology, Inc. / Spritz Holding LLC）

| 專利／公開號 | 法域 | 申請日／授權日 | 公開資料庫顯示狀態（2026-12-06 初篩） | 備註 |
|---|---|---|---|---|
| **US8903174B2** | 美國 | 2012-07-12 申請 / 2014-12-02 授權 | 公開資料庫顯示為 **Active / In Force**（20 年法定期間至約 2032 年，視維持費繳納而定） | 基礎專利：*Serial text display for optimal recognition apparatus and method* |
| **US9483109B2** | 美國 | 續案／相關族 | 待查核官方 USPTO Patent Center 維持費與有效權項 | 涵蓋 RSVP 文字串流、UI 整合或內容追蹤 |
| **US9552596B2** | 美國 | 續案／相關族 | 待查核官方 USPTO Patent Center 維持費與有效權項 | 同上 |
| **EP2872984B1** | 歐洲（EPO） | 衍生自 PCT/US2013/050081 | 公開資料庫曾顯示 **Not-in-force / Lapsed**（各指定國驗證與年費狀態需個別查核） | 非官方法律結論 |
| **WO2014011884A1** | PCT 國際公開 | — | 國際公開案（無單獨實體專利權） | 對應多國國家階段申請 |
| 台灣／日本對應案 | TW / JP | 待查核 | **UNVERIFIED**：尚未完成 TIPO 與 J-PlatPat 對應案檢索 | 若計畫於台灣或日本商用發布須優先補查 |

### 2. 其他模組候選專利線索

| 模組 | 相關專利線索 | 權利人 | 狀態與備註 |
|---|---|---|---|
| **MOT** (`src/modules/mot/engine.ts`) | **US20070218440A1** (*Cognitive training using multiple object tracking*) | Posit Science Corporation | 公開申請案；涉及動態調整速度／目標數之多目標追蹤認知訓練。實際是否授權、是否仍有效及現行有效權項 **UNVERIFIED**。 |
| **Dual N-Back / 自適應訓練** | **UNVERIFIED**（尚待系統性檢索 Posit Science、Akili Interactive、大學技轉等自適應工作記憶專利） | 多方 | Jaeggi et al. (2008) 論文公開不代表無後續軟體或互動裝置專利。 |
| **其他七項範式** | 經典範式（1935–1974）本身屬早期學術公開，但特定數位化計分、UI 或自適應演算法仍可能有較新專利 | — | 尚未完成系統性 FTO 檢索。 |

---

## 二、RSVP / ORP 逐項技術比對表（Claim Chart 初篩）

比對標的：**US8903174B2** 核心技術特徵（依據公開說明書與獨立項概念摘要，**非逐字官方權項核對**）對照 NeuroPulse 實作（[src/modules/rsvp/engine.ts](file:///C:/Users/user/Documents/NeuroPulse/src/modules/rsvp/engine.ts) 與 [src/modules/rsvp/View.tsx](file:///C:/Users/user/Documents/NeuroPulse/src/modules/rsvp/View.tsx)）。

| 比對項目 | US8903174B2 公開技術特徵摘要 | NeuroPulse 現行實作證據 | 比對觀察 |
|---|---|---|---|
| **1. 序列文字呈現（RSVP）** | 於電子顯示器上逐詞序列顯示文字 | `tokenizeRsvpText()`（`engine.ts:270-296`）切分詞彙，`View.tsx:561-571` 逐詞渲染 | **重疊**（基礎 RSVP 概念早於 2012 年存在，單獨此項非差異點） |
| **2. 計算最佳辨識位置（ORP）** | 依詞長計算最佳辨識字元位置 | `buildRsvpToken()`（`engine.ts:251-268`）：非 CJK 取 `Math.floor(chars.length * 0.35)`，CJK 取 `Math.floor(chars.length / 2)` | **潛在重疊**（與偏左比例計算 ORP 特徵高度相似） |
| **3. 固定螢幕位置對齊 ORP** | 依 ORP 動態左右偏移詞彙，使每個詞的 ORP 固定於顯示區同一水平位置 | `View.tsx:563-567`（及 Demo `519-523`）：以兩側等寬 `flex-1`（`left` 右對齊、`right` 左對齊）將 `orpChar` 鎖定於正中央固定座標 | **高度潛在重疊**（此為 Spritz 專利族核心差異化特徵） |
| **4. 視覺標記 ORP 字元** | 以明顯顏色（如紅色）標記 ORP 位置以輔助定錨 | `View.tsx:521, 565`：`<span className="text-[#ba1a1a] ...">{currentToken.orpChar}</span>`（紅色標記） | **潛在重疊** |
| **5. 依標點／詞彙調整顯示時間** | 依詞長或標點調整序列呈現延時 | `computeDurationMultiplier()`（`engine.ts:238-243`）：句末標點 `2.0x`、分句標點 `1.4x` | **潛在重疊**（需對照從屬項確認） |

### 確認與未確認邊界

- **已確認事實**：NeuroPulse 現行實作確實包含「偏左比例 ORP 計算」、「將 ORP 字元固定於畫面中央水平座標」及「紅色標記 ORP 字元」三項技術元素。
- **合理推論**：若於美國市場商業發布且 US8903174B2（或其有效續案）有效權項涵蓋上述組合，現行 RSVP 實作存在不可忽略的專利重疊風險。
- **未確認事項**：尚未取得 USPTO 官方現行有效權項全文與全部檢索歷史（Prosecution History），亦未確認台灣、日本、歐洲最新有效國家階段狀態。

---

## 三、技術迴避設計建議（Design-Around Options，供產品負責人決策）

若正式 FTO 審查確認美國或其他目標市場存在有效專利風險，可採行以下低風險技術替代方案（須經負責人核准後實作）：

1. **方案 A（標準置中 RSVP 模式）**：移除「依 ORP 偏移對齊固定螢幕座標」與「ORP 紅色字元標記」，改為標準詞彙整體置中顯示（Conventional Center-Aligned RSVP），消除固定 ORP 錨點之核心特徵。
2. **方案 B（多詞語塊／整行高亮閱讀模式）**：改為 2–3 詞語塊序列呈現或段落內移動視窗高亮（Moving-Window Highlighting），保留閱讀速度與理解測驗訓練目標，但不使用單詞 ORP 定錨機制。
3. **方案 C（地區功能開關）**：於未取得專業 FTO 許可前，將 ORP 固定錨點模式預設關閉或僅保留標準置中模式。
