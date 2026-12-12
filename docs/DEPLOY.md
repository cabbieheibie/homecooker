# 上傳 GitHub、部署、安裝到 iPhone

整個流程約 10 分鐘。完成後網址會是：
`https://<你的 GitHub 帳號>.github.io/<repo 名稱>/`

---

## 一、建立 GitHub repository

1. 登入 GitHub → 右上角 **＋** → **New repository**
2. Repository name：`home-cooking-tracker`（可自訂，會變成網址的一部分）
3. 選 **Public**（GitHub Pages 免費版需要公開 repo；程式碼公開，但你的記帳資料只在手機裡，不會上傳）
4. **不要**勾選「Add a README」等任何初始檔案
5. 按 **Create repository**，複製頁面上的網址，例如 `https://github.com/你的帳號/home-cooking-tracker.git`

## 二、上傳程式碼（擇一）

### 方法 A：終端機（推薦，專案已經是 git repo，含開發紀錄）

```bash
cd home-cooking-tracker
git remote add origin https://github.com/你的帳號/home-cooking-tracker.git
git push -u origin main
```

第一次 push 會要求登入：使用者名稱填 GitHub 帳號，密碼填 **Personal Access Token**
（GitHub → Settings → Developer settings → Personal access tokens → 產生一組有 `repo` 權限的 token）。
或安裝 GitHub Desktop：File → Add Local Repository → 選資料夾 → Publish。

### 方法 B：GitHub 網頁上傳

1. 在剛建立的 repo 頁面點 **uploading an existing file**
2. 把資料夾**裡面的所有檔案與資料夾**拖進去（不要拖 `node_modules`、`dist`）
3. ⚠️ **一定要包含 `.github` 資料夾**（自動部署設定在裡面）。
   Mac 的 Finder 預設隱藏「.」開頭的資料夾，按 **⌘ + Shift + .** 可以顯示。
4. 按 **Commit changes**

## 三、開啟 GitHub Pages

1. repo 頁面 → **Settings** → 左側 **Pages**
2. **Build and deployment → Source** 選 **GitHub Actions**
3. 到 **Actions** 分頁，會看到「部署到 GitHub Pages」正在執行（會先跑 174 項測試，再打包）
4. 約 1～2 分鐘變綠色勾勾 ✅ 就完成了；點進去可以看到網址

如果 Actions 沒有自動執行：Actions 分頁 → 左側「部署到 GitHub Pages」→ **Run workflow**。

## 四、安裝到 iPhone

1. 用 **Safari** 打開網址（必須是 Safari，Chrome 無法加入主畫面成為 App）
2. 點下方 **分享** 按鈕 → **加入主畫面** → 名稱「家庭煮婦」→ **加入**
3. 從主畫面的雙貓圖示開啟，就是全螢幕 App
4. 第一次開啟出現「已可離線使用 🎉」後，沒有網路也能記帳

## 五、iPhone 實機檢查清單

| # | 檢查項目 | 對應驗收 |
|---|---|---|
| 1 | 主畫面圖示是雙貓、名稱「家庭煮婦」、開啟後沒有 Safari 網址列 | PWA |
| 2 | 新增一筆菜市場（兩攤、一攤只填總價）＋一筆好市多，金額正確 | 1–5 |
| 3 | 輸入框點下去畫面不會自動放大；數字欄位跳出數字鍵盤 | 介面 |
| 4 | 底部導覽列沒有被 Home 條擋住；瀏海區不擋標題 | 介面 |
| 5 | 從多工畫面滑掉 App 再開，資料還在 | 13 |
| 6 | 開飛航模式，App 仍能開啟並新增採買 | 14 |
| 7 | 設定 → 備份與還原 → 匯出 → 分享選單 →「儲存到檔案」 | 15 |
| 8 | 匯入剛剛的備份檔（合併）→ 顯示「新增 0」不會重複 | 15 |

## 六、之後更新 App

改完程式後 `git push`，GitHub 會自動重新部署。
iPhone 上下次開啟 App 會出現「有新版本可以更新」，按 **立即更新** 即可；資料不受影響。
也可以到 **設定 → App 版本 → 檢查更新** 手動檢查。

## 常見問題

**Q：網址打開是 404？**
確認 Settings → Pages 的 Source 是 **GitHub Actions**，且 Actions 已執行成功。網址結尾要有 repo 名稱與 `/`。

**Q：Actions 失敗、顯示紅色叉叉？**
點進去看哪一步失敗。若是 `npm test` 失敗，代表有測試沒過，請把錯誤訊息貼給 Claude。

**Q：更新後畫面一片空白，或一直是舊版本？**
電腦：按 **⌘ + Shift + R** 強制重新整理（GitHub Pages 會讓瀏覽器保留頁面 10 分鐘，這個按法會略過）。
iPhone：從多工畫面把 App 滑掉再打開。強制重新整理不會刪除記帳資料。

**Q：換手機怎麼辦？**
舊手機：設定 → 備份與還原 → 匯出完整備份（存到 iCloud Drive）。
新手機：安裝 App → 備份與還原 → 選擇備份檔 → 完整覆蓋。

**Q：資料會被 iPhone 自動清掉嗎？**
加入主畫面的 App 會申請「持久儲存」，被清除的機率很低；但刪除主畫面 App 會一併刪除資料。建議每週備份一次（超過 7 天首頁會提醒）。
