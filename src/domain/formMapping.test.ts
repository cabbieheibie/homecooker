import { describe, it } from 'vitest';

/** 表單 ⇄ 資料、驗證 — Phase 2 實作 */
describe('formToBundle / bundleToForm', () => {
  it.todo('emptyForm(market) → 日期今天、1 個空攤位、重量單位台斤');
  it.todo('菜市場表單 → stall.totalAmount 與 purchase.totalAmount 自動重算');
  it.todo('好市多表單 → item.subtotal＝數量 × 單件價格');
  it.todo('編輯時保留 purchaseId 與 createdAt，更新 updatedAt');
  it.todo('bundleToForm(formToBundle(x)) 內容不變（往返一致）');
  it.todo('名稱快照：之後改食材名稱，舊紀錄仍顯示當時的名稱');
});

describe('validatePurchaseForm', () => {
  it.todo('日期空白或不存在 → 「請選擇日期」');
  it.todo('菜市場攤位沒有實付、也沒有任何價格 → 「請輸入這攤的金額」');
  it.todo('食材名稱空白 → 「請輸入食材名稱」');
  it.todo('好市多缺單件價格或包裝規格 → 對應欄位錯誤');
  it.todo('負數、非數字 → 「請輸入正確的數字」');
});
