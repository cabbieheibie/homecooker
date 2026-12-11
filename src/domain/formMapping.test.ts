import { describe, expect, it } from 'vitest';
import {
  bundleToForm,
  changeRowUnit,
  emptyForm,
  emptyRow,
  formToBundle,
  formTotal,
  rowFromIngredient,
} from './formMapping';
import { validatePurchaseForm } from './validation';
import type { Ingredient, ItemFormRow, PurchaseFormState } from './types';

const NOW = '2026-12-12T01:00:00.000Z';

function ing(partial: Partial<Ingredient> & Pick<Ingredient, 'name' | 'category'>): Ingredient {
  return {
    id: `ing-${partial.name}`,
    defaultUnit: 'jin',
    defaultPriceMode: 'lineTotal',
    costcoDefaultUnit: '包',
    defaultPackSize: null,
    comparisonUnit: 'perJin',
    isActive: true,
    isFavorite: false,
    isBuiltIn: true,
    note: '',
    sortOrder: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...partial,
  };
}
const cabbage = ing({ name: '高麗菜', category: 'vegetable' });
const pork = ing({ name: '豬里肌', category: 'meat', defaultPriceMode: 'perUnit', costcoDefaultUnit: 'kg' });
const enoki = ing({ name: '金針菇', category: 'mushroom', defaultUnit: '包', defaultPackSize: { value: 200, unit: 'g' } });

const row = (r: Partial<ItemFormRow>): ItemFormRow => ({ ...emptyRow('market'), ...r });

describe('建立表單', () => {
  it('emptyForm(market) → 日期今天、1 個空攤位', () => {
    const f = emptyForm('market', '2026-12-12');
    expect(f.date).toBe('2026-12-12');
    expect(f.stalls).toHaveLength(1);
    expect(emptyRow('market').unit).toBe('jin');
  });
  it('選蔬菜 → 單位台斤、直接填金額；選肉類 → 單位台斤、填每台斤單價', () => {
    expect(rowFromIngredient(cabbage, 'market')).toMatchObject({ unit: 'jin', priceMode: 'lineTotal' });
    expect(rowFromIngredient(pork, 'market')).toMatchObject({ unit: 'jin', priceMode: 'perUnit' });
  });
  it('好市多選肉類 → 單位公斤、填每公斤單價', () => {
    expect(rowFromIngredient(pork, 'costco')).toMatchObject({ unit: 'kg', priceMode: 'perUnit', weightValue: '' });
  });
  it('選金針菇 → 單位包、規格 200 g 自動帶入', () => {
    expect(rowFromIngredient(enoki, 'market')).toMatchObject({ unit: '包', weightValue: '200', weightUnit: 'g', weightFromDefault: true });
  });
  it('金針菇改成台斤 → 規格清除；再改回包 → 重新帶入 200 g', () => {
    const a = changeRowUnit(rowFromIngredient(enoki, 'market'), 'jin', enoki);
    expect(a.weightValue).toBe('');
    expect(changeRowUnit(a, '包', enoki).weightValue).toBe('200');
  });
  it('手動改過規格後再改單位 → 不再自動覆蓋', () => {
    const manual = { ...rowFromIngredient(enoki, 'market'), weightValue: '150', weightFromDefault: false };
    expect(changeRowUnit(manual, '盒', enoki).weightValue).toBe('150');
  });
});

function marketForm(): PurchaseFormState {
  const f = emptyForm('market', '2026-12-12');
  f.stalls = [
    {
      key: 's1',
      name: '阿姨菜攤',
      paidAmount: '300',
      note: '',
      items: [
        row({ key: 'i1', name: '高麗菜', category: 'vegetable', unit: '顆', price: '45' }),
        row({ key: 'i2', name: '青江菜', category: 'vegetable' }),
        row({ key: 'i3', name: '', price: '' }), // 空白列
      ],
    },
    {
      key: 's2',
      name: '肉攤',
      paidAmount: '',
      note: '',
      items: [
        row({ key: 'i4', name: '豬里肌', category: 'meat', quantity: '1.5', priceMode: 'perUnit', price: '120' }),
        row({ key: 'i5', name: '豬絞肉', category: 'meat', quantity: '0.5', price: '100' }),
      ],
    },
  ];
  return f;
}

describe('formToBundle / bundleToForm', () => {
  it('菜市場表單 → 攤位與採買總額自動重算；不重複計算', () => {
    const f = marketForm();
    expect(formTotal(f)).toBe(580);
    const b = formToBundle(f, null, NOW);
    expect(b.stalls.map((s) => s.totalAmount)).toEqual([300, 280]);
    expect(b.purchase.totalAmount).toBe(580);
    expect(b.items).toHaveLength(4); // 空白列忽略
    expect(b.items.find((i) => i.id === 'i2')?.subtotal).toBeNull(); // 未知價格不產生金額
    expect(b.items.find((i) => i.id === 'i4')).toMatchObject({ subtotal: 180, unitPrice: 120, priceMode: 'perUnit' });
  });
  it('好市多表單 → 小計＝數量 × 單價', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [
      row({ name: '雞腿', category: 'meat', unit: 'kg', quantity: '2', priceMode: 'perUnit', price: '215' }),
      row({ name: '無糖豆漿', category: 'soy', unit: '瓶', quantity: '2', priceMode: 'perUnit', price: '129', weightValue: '1800', weightUnit: 'ml' }),
    ];
    const b = formToBundle(f, null, NOW);
    expect(b.items.map((i) => i.subtotal)).toEqual([430, 258]);
    expect(b.items[0]?.weightValue).toBeNull(); // 公斤計價不需規格
    expect(b.items[1]).toMatchObject({ weightValue: 1800, weightUnit: 'ml', stallId: null });
    expect(b.purchase.totalAmount).toBe(688);
  });
  it('編輯時保留 purchaseId 與 createdAt，更新 updatedAt', () => {
    const b = formToBundle(marketForm(), { purchaseId: 'p1', createdAt: '2026-01-01T00:00:00Z' }, NOW);
    expect(b.purchase).toMatchObject({ id: 'p1', createdAt: '2026-01-01T00:00:00Z', updatedAt: NOW });
    expect(b.items.every((i) => i.purchaseId === 'p1')).toBe(true);
  });
  it('bundleToForm(formToBundle(x)) 再存一次，結果相同（往返一致）', () => {
    const b1 = formToBundle(marketForm(), { purchaseId: 'p1', createdAt: NOW }, NOW);
    const b2 = formToBundle(bundleToForm(b1), { purchaseId: 'p1', createdAt: NOW }, NOW);
    expect(b2).toEqual(b1);
  });
  it('名稱快照：明細保存當時的名稱與分類', () => {
    const b = formToBundle(marketForm(), null, NOW);
    expect(b.items[0]).toMatchObject({ itemNameSnapshot: '高麗菜', categorySnapshot: 'vegetable' });
  });
});

describe('validatePurchaseForm', () => {
  it('合法表單通過', () => expect(validatePurchaseForm(marketForm()).ok).toBe(true));
  it('日期空白或不存在 → 「請選擇日期」', () => {
    const f = { ...marketForm(), date: '2026-02-30' };
    expect(validatePurchaseForm(f).errors).toContainEqual({ path: 'date', message: '請選擇日期' });
  });
  it('菜市場攤位沒有實付、也沒有任何價格 → 要求金額', () => {
    const f = marketForm();
    f.stalls[0]!.paidAmount = '';
    f.stalls[0]!.items = [row({ name: '青江菜' })];
    expect(validatePurchaseForm(f).errors.map((e) => e.path)).toContain('stalls.0.paidAmount');
  });
  it('食材名稱空白但有價格 → 「請輸入食材名稱」', () => {
    const f = marketForm();
    f.stalls[0]!.items.push(row({ name: '', price: '30' }));
    expect(validatePurchaseForm(f).errors).toContainEqual({ path: 'stalls.0.items.3.name', message: '請輸入食材名稱' });
  });
  it('全部空白 → 至少一個攤位', () => {
    expect(validatePurchaseForm(emptyForm('market', '2026-12-12')).errors[0]?.path).toBe('stalls');
  });
  it('好市多缺單價 → 「請輸入價格」', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ name: '雞腿', unit: 'kg', priceMode: 'perUnit', price: '' })];
    expect(validatePurchaseForm(f).errors).toContainEqual({ path: 'items.0.price', message: '請輸入價格' });
  });
  it('好市多單位是包／盒／瓶而缺包裝規格 → 要求規格；單位是公斤則不需要', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [
      row({ name: '豆漿', unit: '瓶', priceMode: 'perUnit', price: '129' }),
      row({ name: '雞腿', unit: 'kg', priceMode: 'perUnit', price: '215' }),
    ];
    const paths = validatePurchaseForm(f).errors.map((e) => e.path);
    expect(paths).toEqual(['items.0.weightValue']);
  });
  it('負數、非數字 → 錯誤', () => {
    const f = marketForm();
    f.stalls[0]!.paidAmount = '-1';
    f.stalls[1]!.items[0]!.quantity = 'abc';
    const paths = validatePurchaseForm(f).errors.map((e) => e.path);
    expect(paths).toEqual(expect.arrayContaining(['stalls.0.paidAmount', 'stalls.1.items.0.quantity']));
  });
});
