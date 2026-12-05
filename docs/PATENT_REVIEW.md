# 專利初篩與 FTO 工作紀錄

基準：NeuroPulse v2.2 / b6f43c5d3c8b26c36b8ac6350ac45216aadf1246；2026-12-06。

已識別候選族：Spritz serial text display，US8903174B2（https://patents.google.com/patent/US8903174B2/en）、EP2872984B1（https://patents.google.com/patent/EP2872984B1/en）、WO2014011884A1。來源：https://patents.google.com/patent/EP2872984A4/en 。資料庫顯示 EP 狀態 Not-in-force，但非官方法律結論；美國及其他地域未確認。

| 比對項 | NeuroPulse 實作 | 結論 |
|---|---|---|
| 固定辨識位置與序列文字呈現 | src/modules/rsvp/engine.ts、View.tsx | 潛在重疊，未逐項比對權利要求 |
| ORP 選位及顏色標示 | 同上 | 潛在重疊，非侵權判定 |
| 依字詞／標點調整延時 | 同上 | 待比對獨立及從屬項 |
| 多目標追蹤、自適應速度 | src/modules/mot/engine.ts | 未完成候選族搜索 |
| 雙通道 N-back、其他七項範式 | src/modules/ | 未完成候選族搜索 |

下一步：按預計發布地區（台灣、美國、歐洲及其他市場）搜尋 patent family、續案與法律事件，取得官方有效權項，逐項 claim chart 對應程式版本，記錄缺失元素、設計替代及專利律師審核。查詢詞：serial text display optimal recognition position、adaptive multiple object tracking cognitive training、dual n-back adaptive training。官方入口：https://www.uspto.gov/patents/search/patent-public-search 。不得以論文年代或獨立開發推定無專利風險。
