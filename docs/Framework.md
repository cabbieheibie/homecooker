# 框架總覽（v0.2.0）

> 原則：**全部框架先完成，再實作**。
> 本版所有頁面、路由、資料模型、函式介面、計算規則、測試規格都已定案；
> 函式內容以 `notImplemented()` 佔位，頁面以虛線 `Slot` 標示「這裡會放什麼、哪個 Phase 做」，不顯示任何假數字。

---

## 1. 頁面與路由（15 個路徑）

| 分頁 | 路徑 | 頁面 | 實作 |
|---|---|---|---|
| 首頁 | `/` | 首頁總覽 | P4（最近採買 P2） |
| 首頁 | `/reports` | 月報／年報 | P4 |
| 新增採買 | `/new` | 選擇通路＋草稿提示 | P2 |
| 新增採買 | `/new/market` | 菜市場攤位式表單 | P2 |
| 新增採買 | `/new/costco` | 好市多商品式表單 | P2 |
| 採買紀錄 | `/history` | 紀錄清單＋篩選 | P2 |
| 採買紀錄 | `/purchases/:id` | 採買明細（編輯、刪除） | P2 |
| 採買紀錄 | `/purchases/:id/edit` | 編輯（依通路切換表單） | P2 |
| 價格追蹤 | `/prices` | 有價格紀錄的食材清單 | P4 |
| 價格追蹤 | `/prices/:ingredientId` | 價格詳細＋折線圖 | P4 |
| 設定 | `/settings` | 設定首頁 | P3 |
| 設定 | `/settings/ingredients` | 食材管理（目前顯示預設清單供確認） | P3 |
| 設定 | `/settings/ingredients/new`、`/:id` | 新增／編輯食材 | P3 |
| 設定 | `/settings/backup` | 備份與還原 | P5 |

子頁面會讓對應的底部分頁亮起（例如 `/purchases/:id` 亮「採買紀錄」）。

---

## 2. 程式分層

```
src/
├─ domain/          純計算（不碰資料庫、不碰畫面）→ 全部單元測試
│  ├─ types.ts        資料型別＋表單狀態型別        ✅ 定案
│  ├─ categories.ts   11 個分類                      ✅ 定案
│  ├─ seed.ts         57 項預設食材                  ✅ 定案（待你確認單位）
│  ├─ date.ts         台灣時區日期                   ✅ 已實作
│  ├─ id.ts           UUID                           ✅ 已實作
│  ├─ units.ts        換算（台斤 600g）              介面 → P3
│  ├─ money.ts        攤位／採買／好市多金額          介面 → P2
│  ├─ formMapping.ts  表單 ⇄ 資料庫                  介面 → P2
│  ├─ validation.ts   表單驗證（繁中錯誤）           介面 → P2/P3
│  ├─ pricing.ts      單價與比較基準                 介面 → P3
│  ├─ stats.ts        月報、年報、分類、價格歷史      介面 → P4
│  └─ backup.ts       備份格式、驗證、合併規則        介面 → P5
├─ db/              IndexedDB（Dexie）
│  ├─ db.ts           6 張表＋設定                   ✅ 已實作
│  ├─ purchaseRepo.ts 存檔／查詢／刪除（transaction） 介面 → P2
│  ├─ draftRepo.ts    草稿                           介面 → P2
│  ├─ ingredientRepo.ts 食材、預設資料寫入           介面 → P3
│  └─ backupRepo.ts   匯出／匯入                     介面 → P5
├─ components/      共用元件（Props 已定案）
│  ├─ IngredientPicker、UnitSelector、MoneyInput、NumberInput
│  ├─ MonthSwitcher、SegmentedControl、ConfirmDialog、Toast
│  └─ charts/ MonthlyTrend、SourcePie、CategoryBar、PriceHistory
└─ features/        各頁面（目前為 Slot 骨架）
```

資料流：**頁面 → repo（讀寫 IndexedDB）→ domain（計算）→ 頁面顯示**。
統計一律從實際資料即時計算，不存快取，所以修改或刪除後報表自動同步。

---

## 3. 已定案的計算規則

### 金額（money.ts）
- 攤位有效金額 ＝ 實付金額 ?? 已知明細加總
- 差額 ＝ 實付 − 已知明細：**只列入總額，不分攤**；報表顯示為「未拆分金額」
- 差額為負（明細比實付多）→ 提醒確認，以實付為準
- 採買總額只加攤位有效金額，**不再加明細**（不重複計算）
- 好市多小計 ＝ 數量 × 單件價格（四捨五入到整數元）

### 重量欄位的意義
- 菜市場：重量 ＝ 這一行秤出來的**總重量**（選填）
- 好市多：重量 ＝ **每一件**的包裝規格（必填），總量 ＝ 數量 × 規格
- 好市多的計數包裝（30 顆）也放在包裝規格欄位 → 算出「元／顆」

### 單價（pricing.ts）
- 只有個別價格明確的明細才算單價；整攤總價不產生價格
- 重量類互換（台斤／100g／kg）、容量類互換（100ml／L）、數量類各自獨立
- 「元／把」與「元／台斤」不混比；一筆同時有把數與秤重時兩種都算

---

## 4. 測試規格

| 檔案 | 已通過 | 待實作（it.todo） |
|---|---:|---:|
| date / db / seed / units 常數 | 33 | — |
| money（P2） | — | 15 |
| formMapping＋validation（P2） | — | 11 |
| units 換算（P3） | — | 5 |
| pricing（P3） | — | 12 |
| stats（P4） | — | 17 |
| backup（P5） | — | 10 |
| **合計** | **33** | **70** |

每個 Phase 實作時，把對應的 `it.todo` 改成真正的測試；全部 todo 清空＝計算邏輯完成。

---

## 5. 待確認

1. `seed.ts` 57 項預設食材的「預設單位」與「比較基準」（可在 App 的 設定 → 食材管理 查看）。
2. 規格中的「其他自訂○○」不建成資料列，改為每個分類都有「＋自訂」按鈕。
