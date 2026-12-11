import { describe, it } from 'vitest';

/** 表單 ⇄ 資料、驗證 — Phase 2 實作 */
describe('formToBundle / bundleToForm', () => {
  it.todo('emptyForm(market) → 日期今天、1 個空攤位、重量單位台斤');
  it.todo('選蔬菜 → 單位台斤、直接填金額；選肉類 → 單位台斤、填每台斤單價');
  it.todo('好市多選肉類 → 單位公斤、填每公斤單價，不需包裝規格');
  it.todo('選金針菇 → 單位包、規格 200 g 自動帶入；改數量 2 包 → 規格不變（總量 400 g）');
  it.todo('手動改過規格後再改單位 → 不再自動覆蓋');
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
  it.todo('好市多缺單價 → 「請輸入價格」');
  it.todo('好市多單位是包／盒／瓶而缺包裝規格 → 「請輸入包裝規格」；單位是公斤則不需要');
  it.todo('負數、非數字 → 「請輸入正確的數字」');
});
