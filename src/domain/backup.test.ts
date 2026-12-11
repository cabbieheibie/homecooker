import { describe, it } from 'vitest';

/** 規格十 — Phase 5 實作（驗收 #15） */
describe('parseBackup', () => {
  it.todo('不是 JSON → 「檔案格式錯誤，不是家庭煮婦的備份檔」');
  it.todo('app 不是 home-cooking-tracker → 拒絕');
  it.todo('schemaVersion 比目前新 → 「請先更新 App 再匯入」');
  it.todo('明細的 purchaseId 不存在 → 拒絕並說明');
  it.todo('合法檔案 → 摘要「N 筆採買、M 項食材，備份於 YYYY-MM-DD」');
});

describe('planMerge', () => {
  it.todo('同 id：保留 updatedAt 較新的');
  it.todo('同分類同名食材 → 合併，明細改指向既有食材 id');
  it.todo('設定保留手機上的，只補缺少的 key');
});

describe('匯出→匯入往返', () => {
  it.todo('匯出後清空資料庫，再完整覆蓋匯入 → 採買、攤位、明細、食材完全一致');
  it.todo('格式錯誤的檔案匯入失敗 → 現有資料完全不變');
});
