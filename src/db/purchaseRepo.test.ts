import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HomeCookingDB } from './db';
import { deletePurchase, getPurchaseBundle, listPurchaseBundles, recentIngredientIds, savePurchase } from './purchaseRepo';
import { draftId, getDraft, saveDraft } from './draftRepo';
import { addIngredientQuick, filterIngredients, seedIngredients } from './ingredientRepo';
import { bundleToForm, emptyForm, emptyRow } from '../domain/formMapping';
import { FormValidationError } from '../domain/validation';
import type { ItemFormRow, PurchaseFormState } from '../domain/types';

let d: HomeCookingDB;
let n = 0;
beforeEach(() => {
  d = new HomeCookingDB(`t-repo-${n++}`);
});
afterEach(async () => {
  d.close();
  await d.delete();
});

const row = (r: Partial<ItemFormRow>): ItemFormRow => ({ ...emptyRow('market'), priceMode: 'lineTotal', quantity: '1', ...r });

function market(date: string, paid: string, items: Partial<ItemFormRow>[]): PurchaseFormState {
  const f = emptyForm('market', date);
  f.stalls[0] = { ...f.stalls[0]!, paidAmount: paid, items: items.map(row) };
  return f;
}

describe('savePurchase', () => {
  it('寫入採買、攤位、明細，並刪除草稿', async () => {
    const f = market('2026-12-12', '300', [{ name: '高麗菜', price: '45' }, { name: '青江菜' }]);
    await saveDraft(f, null, d);
    const id = await savePurchase(f, null, d);
    const b = await getPurchaseBundle(id, d);
    expect(b?.purchase.totalAmount).toBe(300);
    expect(b?.stalls).toHaveLength(1);
    expect(b?.items).toHaveLength(2);
    expect(await getDraft(draftId('market', null), d)).toBeUndefined();
  });

  it('驗證失敗 → 丟出 FormValidationError，不寫入任何資料', async () => {
    const f = market('2026-12-12', '', [{ name: '青江菜' }]);
    await expect(savePurchase(f, null, d)).rejects.toBeInstanceOf(FormValidationError);
    expect(await d.purchases.count()).toBe(0);
  });

  it('編輯：攤位與明細以新內容取代，id 與 createdAt 沿用，金額重算（驗收 #12 資料層）', async () => {
    const id = await savePurchase(market('2026-12-12', '300', [{ name: '高麗菜', price: '45' }, { name: '青江菜' }]), null, d);
    const before = (await getPurchaseBundle(id, d))!;
    const form = bundleToForm(before);
    form.stalls[0]!.paidAmount = '';
    form.stalls[0]!.items = form.stalls[0]!.items.slice(0, 1);
    await savePurchase(form, id, d);
    const after = (await getPurchaseBundle(id, d))!;
    expect(after.purchase.totalAmount).toBe(45);
    expect(after.purchase.createdAt).toBe(before.purchase.createdAt);
    expect(after.items.map((i) => i.id)).toEqual([before.items[0]!.id]);
    expect(await d.purchaseItems.count()).toBe(1);
  });

  it('編輯已被刪除的紀錄 → 錯誤訊息', async () => {
    await expect(savePurchase(market('2026-12-12', '10', []), 'nope', d)).rejects.toThrow('已被刪除');
  });
});

describe('deletePurchase', () => {
  it('連同攤位、明細一起刪除', async () => {
    const id = await savePurchase(market('2026-12-12', '300', [{ name: '高麗菜', price: '45' }]), null, d);
    await deletePurchase(id, d);
    expect(await d.purchases.count()).toBe(0);
    expect(await d.stalls.count()).toBe(0);
    expect(await d.purchaseItems.count()).toBe(0);
  });
});

describe('listPurchaseBundles', () => {
  beforeEach(async () => {
    await savePurchase(market('2026-11-30', '100', [{ name: '高麗菜', category: 'vegetable', price: '45' }]), null, d);
    await savePurchase(market('2026-12-05', '200', [{ name: '豬里肌', category: 'meat' }]), null, d);
    const c = emptyForm('costco', '2026-12-10');
    c.items = [row({ name: '雞腿', category: 'meat', unit: 'kg', quantity: '2', priceMode: 'perUnit', price: '215' })];
    await savePurchase(c, null, d);
  });
  it('依月份查詢，新到舊', async () => {
    const r = await listPurchaseBundles({ from: '2026-12-01', to: '2026-12-31' }, d);
    expect(r.map((b) => b.purchase.date)).toEqual(['2026-12-10', '2026-12-05']);
  });
  it('依通路', async () => {
    expect((await listPurchaseBundles({ source: 'costco' }, d)).map((b) => b.purchase.totalAmount)).toEqual([430]);
  });
  it('依食材關鍵字與分類', async () => {
    expect(await listPurchaseBundles({ keyword: '高麗' }, d)).toHaveLength(1);
    expect(await listPurchaseBundles({ category: 'meat' }, d)).toHaveLength(2);
  });
});

describe('食材資料', () => {
  it('第一次寫入 57 項預設食材；再次執行不重複寫入', async () => {
    expect(await seedIngredients(d)).toBe(57);
    expect(await seedIngredients(d)).toBe(0);
    expect(await d.ingredients.count()).toBe(57);
  });
  it('搜尋：完全相同優先，再來開頭相同', async () => {
    await seedIngredients(d);
    const all = await d.ingredients.toArray();
    expect(filterIngredients(all, '茼蒿', 5).map((i) => i.name)).toEqual(['茼蒿', '山茼蒿']);
    expect(filterIngredients(all, '雞', 10).map((i) => i.name)).toEqual(['雞胸肉', '雞腿肉', '雞翅', '雞蛋']);
  });
  it('新增食材：同分類同名回傳既有的那筆', async () => {
    const a = await addIngredientQuick('秋葵', 'vegetable', d);
    const b = await addIngredientQuick(' 秋葵 ', 'vegetable', d);
    expect(b.id).toBe(a.id);
    expect(a).toMatchObject({ defaultUnit: 'jin', isBuiltIn: false });
  });
  it('最近購買食材：新到舊、不重複', async () => {
    await savePurchase(market('2026-12-01', '50', [{ name: 'A', ingredientId: 'a', price: '1' }]), null, d);
    await savePurchase(market('2026-12-02', '50', [{ name: 'B', ingredientId: 'b', price: '1' }, { name: 'A', ingredientId: 'a', price: '1' }]), null, d);
    expect(await recentIngredientIds(5, d)).toEqual(['b', 'a']);
  });
});
