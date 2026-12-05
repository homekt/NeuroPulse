# 智慧財產風險登錄表

基準：NeuroPulse v2.2 / b6f43c5d3c8b26c36b8ac6350ac45216aadf1246；2026-12-06。

本表為工程初篩，不是法律意見。OPEN 不等於已侵權，亦不等於可放行。

| ID | 風險 | 證據 | 優先級 | 狀態／結案條件 |
|---|---|---|---|---|
| IP-01 | 專案授權未選定 | 基準無 LICENSE | P0 | OPEN：權利人批准授權及貢獻權利鏈 |
| IP-02 | 同名認知訓練 App | TRADEMARK_CLEARANCE.md | P0 | OPEN：正式近似檢索與名稱決策 |
| IP-03 | RSVP/ORP 專利 | src/modules/rsvp/engine.ts；PATENT_REVIEW.md | P0 | OPEN：逐項權利要求比對與地域效力確認 |
| IP-04 | PEBL 座標來源 | README、src/modules/corsi/engine.ts、src/data/moduleGuides.ts | P0 | OPEN：證明座標來源及授權，否則獨立重設 |
| IP-05 | SDMT/TMT 等測驗材料與名稱 | src/modules/sdmt/engine.ts、src/modules/tmt/engine.ts | P1 | OPEN：確認未使用專有試卷、常模、題庫及商標 |
| IP-06 | 聲音、圖像、Stitch 設計及閱讀題庫 | assets/ASSET_PROVENANCE.json | P0 | OPEN：取得逐項來源及商用再散布證據 |
| IP-07 | 依賴授權及必要通知 | package-lock.json、sbom.cdx.json | P0 | OPEN：核對實際套件 LICENSE/NOTICE、產物及 MPL/CC-BY 義務 |
| IP-08 | 科學／臨床宣稱 | src/data/moduleGuides.ts、src/i18n/guides.ts、RSVP 題庫 | P0 | OPEN：修訂超出證據的宣稱、審核三語內容 |
| IP-09 | 歷史程式與設計來源 | CLEAN_ROOM_RECORD.md | P1 | OPEN：作者及來源證據，不可回溯虛構 clean-room |
| IP-10 | MOT 等其他專利 | PATENT_REVIEW.md | P1 | OPEN：正式 FTO 檢索 |

維護：每次依賴、素材、演算法、名稱或發布地域改變時重審；P0 未關閉不得以本文件作為商用發布批准。現有部署未在本次文件提交中變更。
