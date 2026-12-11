# 家庭煮婦｜家庭伙食費管理 PWA

手機優先、本機儲存、可離線使用的家庭伙食費記帳工具。（目前進度：Phase 2 完成（採買記帳可用），詳見 `docs/Framework.md`，詳見 `docs/Roadmap.md`）

## 開發

```bash
npm install
npm run dev        # 開發伺服器
npm test           # 單元測試
npm run build      # 型別檢查 + 正式版打包（輸出到 dist/）
npm run preview    # 預覽正式版（可測試 PWA 與離線）
```

需求：Node.js 22 以上。

## 部署到 GitHub Pages

1. 在 GitHub 建立新的 repository（例如 `home-cooking-tracker`），把這個資料夾推上去（分支 `main`）。
2. 到 repo 的 **Settings → Pages → Build and deployment → Source** 選 **GitHub Actions**。
3. 每次 push 到 `main`，會自動測試、打包、部署。
4. 網址：`https://<你的帳號>.github.io/<repo 名稱>/`

## 安裝到 iPhone

1. 用 **Safari** 打開上面的網址。
2. 點下方「分享」→「加入主畫面」。
3. 從主畫面開啟，就是獨立 App，離線也能用。

## 資料夾結構

```
src/
  domain/    純計算邏輯（型別、日期、換算、金額），全部有單元測試
  db/        Dexie / IndexedDB 資料庫
  features/  各頁面
  components/共用元件
docs/        PRD、Roadmap、CHANGELOG
```

## 資料安全

所有資料只存在手機瀏覽器的 IndexedDB，不會上傳。清除 Safari 網站資料或換手機前，請先用「設定 → 備份」（Phase 5 完成）。
