# 智慧財產風險登錄表

基準：NeuroPulse v2.2 / `b6f43c5d3c8b26c36b8ac6350ac45216aadf1246`；更新日期：2026-12-06。

> [!NOTE]
> 本表為工程初篩與治理追蹤紀錄，**不構成正式法律意見**。`OPEN` 不等於已侵權，亦不等於可商用放行。

| ID | 風險項目 | 證據與檔案關聯 | 優先級 | 目前狀態／結案條件 |
|---|---|---|---|---|
| **IP-01** | 專案授權未選定 | [LICENSE](file:///C:/Users/user/Documents/NeuroPulse/LICENSE)、[docs/LICENSE_OPTIONS.md](file:///C:/Users/user/Documents/NeuroPulse/docs/LICENSE_OPTIONS.md) | **P0** | **PENDING HUMAN DECISION**：已提供方案比較，待權利人確認權利鏈並核准授權 |
| **IP-02** | 同名認知訓練 App 與商標風險 | App Store `id6804218649`；[docs/TRADEMARK_CLEARANCE.md](file:///C:/Users/user/Documents/NeuroPulse/docs/TRADEMARK_CLEARANCE.md) | **P0** | **OPEN / PENDING HUMAN DECISION**：已識別極高重疊市場衝突；待正式 USPTO/TIPO/WIPO 檢索與改名決策 |
| **IP-03** | RSVP / ORP 專利重疊 | [src/modules/rsvp/engine.ts](file:///C:/Users/user/Documents/NeuroPulse/src/modules/rsvp/engine.ts)、[View.tsx](file:///C:/Users/user/Documents/NeuroPulse/src/modules/rsvp/View.tsx)、[docs/PATENT_REVIEW.md](file:///C:/Users/user/Documents/NeuroPulse/docs/PATENT_REVIEW.md) | **P0** | **OPEN**：已完成 Claim Chart 初篩（US8903174B2 Active），已提出迴避方案；待專利律師審查或決策啟用迴避設計 |
| **IP-04** | Corsi 座標與 PEBL 關聯 | [src/modules/corsi/engine.ts](file:///C:/Users/user/Documents/NeuroPulse/src/modules/corsi/engine.ts)、[moduleGuides.ts](file:///C:/Users/user/Documents/NeuroPulse/src/data/moduleGuides.ts) | **P0** | **PARTIAL（技術核對完成）**：已確認現行 9 點正規化座標非複製 PEBL/Kessels 毫米座標，且已修正文件誤植；保留歷史 clean-room `UNVERIFIED` 紀錄 |
| **IP-05** | SDMT / TMT 商業測驗材料與名稱 | [src/modules/sdmt/View.tsx](file:///C:/Users/user/Documents/NeuroPulse/src/modules/sdmt/View.tsx)、[src/modules/tmt/engine.ts](file:///C:/Users/user/Documents/NeuroPulse/src/modules/tmt/engine.ts) | **P1** | **PARTIAL**：已確認未使用商業試卷／常模（12 種基本 SVG 幾何圖形 + 動態泊松盤面），且產品內已加註非臨床測驗聲明 |
| **IP-06** | 音檔、圖示、Stitch 設計與題庫來源 | [assets/ASSET_PROVENANCE.json](file:///C:/Users/user/Documents/NeuroPulse/assets/ASSET_PROVENANCE.json) | **P0** | **OPEN**：已完成 17 項資產 SHA-256 與技術規格盤點；WAV/PNG/Stitch 仍屬 `UNVERIFIED`，待補授權證明或原創替換 |
| **IP-07** | 第三方依賴授權與 SBOM 一致性 | [THIRD_PARTY_NOTICES.md](file:///C:/Users/user/Documents/NeuroPulse/THIRD_PARTY_NOTICES.md)、[sbom.cdx.json](file:///C:/Users/user/Documents/NeuroPulse/sbom.cdx.json)、[LegalNoticeModal.tsx](file:///C:/Users/user/Documents/NeuroPulse/src/ui/LegalNoticeModal.tsx) | **P0** | **MITIGATED / VERIFIED（工程面）**：已完成 `npm ci` 實地核對（7 項 Runtime 均允許商用，Dexie Apache-2.0 `NOTICE` 已整合至 UI）、CycloneDX 1.6 Schema 驗證與 CI 自動化 |
| **IP-08** | 科學文獻與產品過度宣稱 | [docs/SCIENTIFIC_REFERENCES.md](file:///C:/Users/user/Documents/NeuroPulse/docs/SCIENTIFIC_REFERENCES.md)、[docs/DISCLAIMER.md](file:///C:/Users/user/Documents/NeuroPulse/docs/DISCLAIMER.md)、[README.md](file:///C:/Users/user/Documents/NeuroPulse/README.md) | **P0** | **MITIGATED（工程面）**：已核實 9 大模組文獻與 DOI、修正三語指南過度宣稱並於產品 UI 整合三語免責聲明；待人類審閱 |
| **IP-09** | 歷史程式與設計 Clean-room 紀錄 | [docs/CLEAN_ROOM_RECORD.md](file:///C:/Users/user/Documents/NeuroPulse/docs/CLEAN_ROOM_RECORD.md) | **P1** | **OPEN**：已建立未來持續治理與檢查清單；歷史開發紀錄誠實維持 `UNVERIFIED` |
| **IP-10** | MOT / Dual N-Back 等其他專利 | [docs/PATENT_REVIEW.md](file:///C:/Users/user/Documents/NeuroPulse/docs/PATENT_REVIEW.md) | **P1** | **OPEN**：已識別 US20070218440A1（Posit Science MOT）線索；待正式 FTO 檢索 |

維護規則：每次依賴、素材、演算法、名稱或發布地域變更時重審；P0 風險未結案或未獲專案負責人核准前，不得以本文件作為商用發布批准。
