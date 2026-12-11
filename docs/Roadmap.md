# Roadmap

| 階段 | 內容 | 狀態 |
|---|---|---|
| Phase 1 | 專案基礎：Vite + React + TS、PWA、IndexedDB、導覽與手機版面 | ✅ 完成（2026-12-12） |
| 框架 | 全部頁面／路由、資料模型、函式介面、計算規則、元件 Props、測試規格（見 Framework.md） | ✅ 完成（2026-12-12），待確認 |
| Phase 2 | 採買記帳：菜市場三種模式、好市多、自動加總、草稿、歷史紀錄編輯刪除 | ✅ 完成（2026-12-12） |
| Phase 3 | 食材資料庫：預設 57 項、自訂食材、單位換算（預設台斤）、單價 | ✅ 完成（2026-12-12） |
| Phase 4 | 統計與價格追蹤：首頁總覽、月報年報、4 種圖表、價格歷史 | ✅ 完成（2026-12-12） |
| Phase 5 | 備份與測試：JSON 匯出匯入、離線、iPhone、README、部署說明 | ✅ 完成（2026-12-12）；iPhone 實機測試待部署後進行 |

## 驗收標準對照

| # | 驗收項目 | Phase | 測試位置 |
|---|---|---|---|
| 1–3 | 菜市場多攤位／只有總價／部分價格 | 2 | money.test.ts |
| 4 | 不重複計算 | 2 | money.test.ts |
| 5 | 好市多多商品 | 2 | money.test.ts |
| 6 | 好市多每公斤與每 100g | 3 | pricing.test.ts |
| 7–8 | 台斤換算；預設台斤 | 3 | units.test.ts、db.test.ts |
| 9 | 月份統計 | 4 | stats.test.ts |
| 10–11 | 歷史價格；無個別價格不產生價格 | 3–4 | pricing.test.ts、stats.test.ts |
| 12 | 修改刪除後報表同步 | 2＋4 | stats.test.ts |
| 13 | 關閉再開資料仍在 | ✅ | db.test.ts、e2e；iPhone 實測見 DEPLOY.md |
| 14 | 離線記帳 | ✅ | e2e；iPhone 實測見 DEPLOY.md |
| 15 | JSON 備份完整還原 | 5 | backup.test.ts |

## 未列入 MVP

庫存、保存期限、食譜、營養、多人帳號、雲端同步、發票 OCR、自動抓價、AI 辨識、預算推播。
