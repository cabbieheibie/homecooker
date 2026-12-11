# CHANGELOG

## 0.2.1 — 2026-12-12（框架調整）

- 新增價格填法 PriceMode：「這項金額」或「單價 × 數量自動計算」，每列可切換
- 食材新增欄位：菜市場預設價格填法、好市多預設單位、預設包裝規格
- 蔬菜預設台斤；菇類以包購買、金針菇預設 200 g；肉類菜市場台斤＋單價、好市多公斤＋單價
- 包裝規格欄位統一為「每一件的規格」（菜市場、好市多同一套規則）
- 測試規格增加至 85 項 todo

## 0.2.0 — 2026-12-12（全部框架）

- 15 個頁面路徑全部建立，可點著走完所有流程（內容以虛線區塊標示，不放假資料）
- 資料型別定案：表單狀態、草稿、PurchaseBundle；重量欄位依通路區分意義
- 11 個分類、57 項預設食材（含預設單位與比較基準）
- domain 介面定案：units、money、formMapping、validation、pricing、stats、backup
- db 介面定案：purchaseRepo、draftRepo、ingredientRepo、backupRepo
- 12 個共用元件 Props 定案（含 4 種圖表）
- 測試規格：70 項 it.todo 對應 15 項驗收標準
- 子頁面會亮起對應的底部分頁
- 「已可離線使用」提示 4 秒後自動消失
- 新增 recharts

## 0.1.0 — 2026-12-12（Phase 1）

- 建立 React 19 + TypeScript + Vite 8 + Tailwind 4 專案
- PWA：manifest、Service Worker（預先快取全部程式資源）、iPhone 主畫面圖示、新版本更新提示
- IndexedDB（Dexie 4）：purchases、stalls、purchaseItems、ingredients、settings、drafts 六張表
- 預設重量單位：台斤
- 台灣時區日期工具
- 底部五分頁導覽（首頁、新增採買、價格追蹤、採買紀錄、設定），支援 iPhone 瀏海與 Home Bar 安全區域
- 離線提示條
- GitHub Pages 自動部署 workflow
- 單元測試 16 項
