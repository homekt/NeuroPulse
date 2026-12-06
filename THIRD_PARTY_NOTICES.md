# 第三方依賴與通知清冊

基準：NeuroPulse v2.2 / `b6f43c5d3c8b26c36b8ac6350ac45216aadf1246`；驗證日期：2026-12-06。

由 `package-lock.json`（Git blob `74c1e14b29aee2591f39a48e6fb4f233b61265df`）經 `npm ci` 安裝後實地核對（共 573 個鎖定安裝路徑，Windows 環境實際安裝 459 個、其餘 114 個為跨平台選用原生二進位套件）。本文件已於 2026-12-06 完成執行階段（Runtime）套件之實際 `LICENSE` 與 `NOTICE` 檔案核對。

## 一、產品執行階段（Runtime / 實際打包進 `dist/`）依賴

以下 7 項套件會實際打包或執行於使用者端瀏覽器中，**均允許免費商業使用與再散布**（須保留對應授權聲明與 `NOTICE`）：

| 套件名稱 | 版本 | 宣告授權 | 實際檔案驗證 | 商業使用／再散布義務 |
|---|---|---|---|---|
| `react` | 19.3.1 | MIT | `LICENSE` 已驗證 | 允許商用；須保留版權與 MIT 授權聲明 |
| `react-dom` | 19.3.1 | MIT | `LICENSE` 已驗證 | 允許商用；須保留版權與 MIT 授權聲明 |
| `scheduler` | 0.28.0 | MIT | `LICENSE` 已驗證 | 允許商用；須保留版權與 MIT 授權聲明 |
| `d3-delaunay` | 6.0.4 | ISC | `LICENSE` 已驗證 | 允許商用；須保留版權與 ISC 授權聲明 |
| `delaunator` | 5.1.0 | ISC | `LICENSE` 已驗證 | 允許商用；須保留版權與 ISC 授權聲明 |
| `robust-predicates` | 3.0.3 | Unlicense | `LICENSE` 已驗證 | 允許商用（公眾領域貢獻，無保留條款） |
| `dexie` | 4.4.7 | Apache-2.0 | `LICENSE` + `NOTICE` 已驗證 | 允許商用；須保留 `LICENSE` 與下方 `NOTICE` 歸屬聲明 |

註：生產建置時 `vite-plugin-pwa`（MIT）亦會於 `dist/` 產生 Workbox Service Worker 執行碼（Google LLC，MIT 授權）。

### Apache-2.0 必要 NOTICE 歸屬（Runtime）

```text
Dexie.js
Copyright (c) 2014-2017 David Fahlander
Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
```

## 二、開發／建置／測試依賴特殊授權查核（不打包進入 `dist/`）

| 授權類型 | 鎖定數量 | 代表套件 | 實際用途與義務評估 |
|---|---:|---|---|
| **MPL-2.0** | 12 | `lightningcss` 1.33.0 及 11 個平台原生二進位套件 | 僅於建置期由 `@tailwindcss/vite` 編譯 CSS 使用，**未打包進入 `dist/`**。未修改其原始碼且未再散布其二進位檔，無檔案級揭露觸發。 |
| **CC-BY-4.0** | 1 | `caniuse-lite` 1.0.30001830 | 僅於建置期供 `browserslist` 查詢瀏覽器相容性使用，**未打包進入 `dist/`**。若未來將其資料納入前端產物，須依 CC-BY-4.0 標示來源與授權。 |
| **Apache-2.0** | 14 | `dexie`（Runtime，見上）、`typescript`、`@playwright/test`、`playwright`、`playwright-core`（含 Microsoft / Puppeteer `NOTICE`）、`fake-indexeddb` 等 | 除 `dexie` 外皆為開發／測試工具，未打包進入 `dist/`。 |
| **BlueOak-1.0.0** | 9 | `glob`、`minimatch`、`lru-cache` 等 | 皆為開發工具鏈依賴，允許免費商業使用。 |
| **0BSD / Unlicense / (MIT OR CC0-1.0)** | 3 | `tslib` (0BSD)、`robust-predicates` (Unlicense)、`type-fest` (MIT OR CC0-1.0) | 皆為寬鬆授權，允許免費商業使用。 |

## 三、全鎖定清單授權統計（`package-lock.json` 共 573 項）

| 宣告授權 | 數量 | 備註 |
|---|---:|---|
| MIT | 503 | 包含 `react`、`react-dom`、`vite`、`vitest`、`tailwindcss` 等 |
| ISC | 18 | 包含 `d3-delaunay`、`delaunator` |
| Apache-2.0 | 14 | 含 1 項 Runtime（`dexie`） |
| MPL-2.0 | 12 | 皆為 `lightningcss` 建置期工具 |
| BlueOak-1.0.0 | 9 | 皆為開發期工具 |
| BSD-2-Clause | 6 | 開發期工具 |
| BSD-3-Clause | 6 | 開發期工具 |
| MIT-0 | 1 | 開發期工具 |
| 0BSD | 1 | 開發期工具 |
| CC-BY-4.0 | 1 | `caniuse-lite`（僅建置期） |
| Unlicense | 1 | `robust-predicates`（Runtime） |
| (MIT OR CC0-1.0) | 1 | `type-fest`（開發期） |

完整逐項組件清單、SHA-512/SHA-256 完整性雜湊與依賴關係圖見 [sbom.cdx.json](sbom.cdx.json)。驗證指令：`npm run governance:verify`。
