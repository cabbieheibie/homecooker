import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { backupFileName, makeBackupFile, parseBackup, planMerge, type BackupData } from './backup';
import { HomeCookingDB, SETTING_KEYS } from '../db/db';
import { exportBackup, importBackup, markBackedUp } from '../db/backupRepo';
import { savePurchase } from '../db/purchaseRepo';
import { seedIngredients, setIngredientActive } from '../db/ingredientRepo';
import { emptyForm, emptyRow } from './formMapping';
import type { Ingredient, ItemFormRow } from './types';

const row = (r: Partial<ItemFormRow>): ItemFormRow => ({ ...emptyRow('market'), priceMode: 'lineTotal', quantity: '1', ...r });
const T = (s: string) => `2026-12-${s}T00:00:00.000Z`;

let d: HomeCookingDB;
let n = 0;
beforeEach(() => {
  d = new HomeCookingDB(`t-bk-${n++}`);
});
afterEach(async () => {
  d.close();
  await d.delete();
});

async function fill(db: HomeCookingDB) {
  await seedIngredients(db);
  const cab = (await db.ingredients.where('name').equals('高麗菜').first())!;
  const f = emptyForm('market', '2026-12-01');
  f.stalls[0] = { ...f.stalls[0]!, name: '阿姨', paidAmount: '300', items: [row({ name: '高麗菜', ingredientId: cab.id, category: 'vegetable', price: '45' }), row({ name: '青江菜' })] };
  await savePurchase(f, null, db);
  const c = emptyForm('costco', '2026-12-05');
  c.items = [row({ name: '雞腿肉', category: 'meat', unit: 'kg', quantity: '2', priceMode: 'perUnit', price: '215' })];
  await savePurchase(c, null, db);
}

describe('parseBackup', () => {
  it('不是 JSON → 格式錯誤', () => {
    expect(parseBackup('hello', 1)).toEqual({ ok: false, reason: '檔案格式錯誤，不是家庭煮婦的備份檔（無法讀取 JSON）' });
  });
  it('app 不符 → 拒絕', () => {
    expect(parseBackup(JSON.stringify({ app: 'other' }), 1).ok).toBe(false);
  });
  it('版本比目前新 → 請先更新 App', () => {
    const r = parseBackup(JSON.stringify({ app: 'home-cooking-tracker', schemaVersion: 2, data: {} }), 1);
    expect(r.ok === false && r.reason).toContain('請先更新 App');
  });
  it('明細的 purchaseId 不存在 → 拒絕', async () => {
    await fill(d);
    const f = await exportBackup('test', d);
    f.data.purchases = f.data.purchases.slice(1);
    const r = parseBackup(JSON.stringify(f), 1);
    expect(r.ok).toBe(false);
  });
  it('欄位格式錯誤 → 指出第幾筆', async () => {
    await fill(d);
    const f = await exportBackup('test', d);
    (f.data.purchases[0] as unknown as Record<string, unknown>).totalAmount = 'abc';
    const r = parseBackup(JSON.stringify(f), 1);
    expect(r.ok === false && r.reason).toBe('「採買」第 1 筆資料格式錯誤');
  });
  it('合法檔案 → 摘要', async () => {
    await fill(d);
    const r = parseBackup(JSON.stringify(await exportBackup('test', d)), 1);
    expect(r.ok && r.summary).toMatch(/^2 筆採買、57 項食材，備份於 \d{4}-\d{2}-\d{2}$/);
  });
});

function ing(id: string, name: string, updatedAt: string): Ingredient {
  return {
    id, name, category: 'vegetable', defaultUnit: 'jin', defaultPriceMode: 'lineTotal', costcoDefaultUnit: '包', defaultPackSize: null,
    comparisonUnit: 'perJin', isActive: true, isFavorite: false, isBuiltIn: false, note: '', sortOrder: 0, createdAt: updatedAt, updatedAt,
  };
}
const empty = (): BackupData => ({ purchases: [], stalls: [], purchaseItems: [], ingredients: [], settings: [] });

describe('planMerge', () => {
  const p = (id: string, updatedAt: string, totalAmount: number) => ({ id, date: '2026-12-01', source: 'market' as const, note: '', totalAmount, createdAt: T('01'), updatedAt });
  it('同 id：保留 updatedAt 較新的', () => {
    const cur = { ...empty(), purchases: [p('a', T('05'), 100), p('b', T('05'), 100)] };
    const inc = makeBackupFile({ ...empty(), purchases: [p('a', T('09'), 999), p('b', T('01'), 1)] }, 1, '', T('10'));
    const plan = planMerge(inc, cur);
    expect(plan.put.purchases.map((x) => x.id)).toEqual(['a']);
    expect(plan.replacePurchaseIds).toEqual(['a']);
    expect([plan.updated, plan.skipped]).toEqual([1, 1]);
  });
  it('同分類同名食材 → 合併，明細改指向既有食材 id', () => {
    const cur = { ...empty(), ingredients: [ing('local-cab', '高麗菜', T('01'))] };
    const inc = makeBackupFile(
      {
        ...empty(),
        ingredients: [ing('other-cab', '高麗菜', T('02'))],
        purchases: [p('x', T('02'), 45)],
        purchaseItems: [{ id: 'i', purchaseId: 'x', stallId: null, ingredientId: 'other-cab', itemNameSnapshot: '高麗菜', categorySnapshot: 'vegetable', quantity: 1, unit: '顆', weightValue: null, weightUnit: null, priceMode: 'lineTotal', unitPrice: null, subtotal: 45, note: '', sortOrder: 0 }],
      },
      1, '', T('10'),
    );
    const plan = planMerge(inc, cur);
    expect(plan.put.ingredients).toHaveLength(0);
    expect(plan.put.purchaseItems[0]?.ingredientId).toBe('local-cab');
  });
  it('設定保留手機上的，只補缺少的 key', () => {
    const cur = { ...empty(), settings: [{ key: 'defaultWeightUnit', value: 'g' }] };
    const inc = makeBackupFile({ ...empty(), settings: [{ key: 'defaultWeightUnit', value: 'jin' }, { key: 'x', value: 1 }] }, 1, '', T('10'));
    expect(planMerge(inc, cur).put.settings).toEqual([{ key: 'x', value: 1 }]);
  });
});

describe('匯出→匯入往返（驗收 #15）', () => {
  it('匯出後清空資料庫，再完整覆蓋匯入 → 採買、攤位、明細、食材完全一致', async () => {
    await fill(d);
    const c = (await d.ingredients.where('name').equals('菠菜').first())!;
    await setIngredientActive(c.id, false, d); // 停用狀態也要保留
    const before = await exportBackup('test', d);
    const text = JSON.stringify(before);

    const d2 = new HomeCookingDB(`t-bk-restore-${n++}`);
    const parsed = parseBackup(text, 1);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await importBackup(parsed.file, 'replace', d2);
    const after = await exportBackup('test', d2);
    const sort = <T extends { id?: string; key?: string }>(xs: T[]) => [...xs].sort((a, b) => String(a.id ?? a.key).localeCompare(String(b.id ?? b.key)));
    for (const k of ['purchases', 'stalls', 'purchaseItems', 'ingredients', 'settings'] as const) {
      expect(sort(after.data[k] as never[])).toEqual(sort(before.data[k] as never[]));
    }
    expect((await d2.ingredients.get(c.id))?.isActive).toBe(false);
    d2.close();
    await d2.delete();
  });

  it('格式錯誤的檔案匯入失敗 → 現有資料完全不變', async () => {
    await fill(d);
    const count = await d.purchases.count();
    const r = parseBackup('{"app":"home-cooking-tracker","schemaVersion":1,"data":{"purchases":"oops"}}', 1);
    expect(r.ok).toBe(false);
    expect(await d.purchases.count()).toBe(count);
  });

  it('合併匯入：同一份備份匯入兩次不會重複', async () => {
    await fill(d);
    const f = await exportBackup('test', d);
    const r = await importBackup(f, 'merge', d);
    expect(r).toEqual({ inserted: 0, updated: 0, skipped: 59 });
    expect(await d.purchases.count()).toBe(2);
    expect(await d.purchaseItems.count()).toBe(3);
  });

  it('合併匯入到另一支手機：新增採買，食材不重複', async () => {
    await fill(d);
    const f = await exportBackup('test', d);
    const d2 = new HomeCookingDB(`t-bk-merge-${n++}`);
    await seedIngredients(d2); // 另一支手機有自己的預設食材（id 不同）
    await importBackup(f, 'merge', d2);
    expect(await d2.purchases.count()).toBe(2);
    expect(await d2.ingredients.count()).toBe(57);
    const cabId = (await d2.ingredients.where('name').equals('高麗菜').first())!.id;
    expect((await d2.purchaseItems.toArray()).some((i) => i.ingredientId === cabId)).toBe(true);
    d2.close();
    await d2.delete();
  });

  it('覆蓋匯入保留這支手機的最後備份日期，且不匯出它', async () => {
    await markBackedUp(d);
    const f = await exportBackup('test', d);
    expect(f.data.settings.some((s) => s.key === SETTING_KEYS.lastBackupAt)).toBe(false);
    await importBackup(f, 'replace', d);
    expect(await d.settings.get(SETTING_KEYS.lastBackupAt)).toBeDefined();
  });
});

it('備份檔名', () => expect(backupFileName('2026-12-12')).toBe('家庭煮婦備份_2026-12-12.json'));

it('備份摘要日期以台灣時區顯示', () => {
  const f = makeBackupFile({ purchases: [], stalls: [], purchaseItems: [], ingredients: [], settings: [] }, 1, '', '2026-12-11T17:10:00.000Z');
  const r = parseBackup(JSON.stringify(f), 1);
  expect(r.ok && r.summary).toBe('0 筆採買、0 項食材，備份於 2026-12-12');
});
