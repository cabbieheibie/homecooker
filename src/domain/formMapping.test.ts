import { describe, expect, it } from 'vitest';
import {
  bundleToForm,
  changeRowUnit,
  emptyForm,
  emptyRow,
  formToBundle,
  formTotal,
  rowFromIngredient,
  stallBackCalc,
  stallFormTotals,
  backCalcBlocker,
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
const cabbage = ing({ name: '高麗菜', category: 'vegetable', defaultPriceMode: 'perUnit' });
const pork = ing({ name: '豬里肌', category: 'meat', defaultPriceMode: 'perUnit', costcoDefaultUnit: 'kg' });
const enoki = ing({ name: '金針菇', category: 'mushroom', defaultUnit: '包', defaultPackSize: { value: 200, unit: 'g' } });

const row = (r: Partial<ItemFormRow>): ItemFormRow => ({ ...emptyRow('market'), priceMode: 'lineTotal', quantity: '1', ...r });

describe('建立表單', () => {
  it('emptyForm(market) → 日期今天、1 個空攤位', () => {
    const f = emptyForm('market', '2026-12-12');
    expect(f.date).toBe('2026-12-12');
    expect(f.stalls).toHaveLength(1);
    expect(emptyRow('market').unit).toBe('jin');
  });
  it('台斤購買一律預設「每台斤單價」，數量空白（可秤重或回推）', () => {
    expect(rowFromIngredient(cabbage, 'market')).toMatchObject({ unit: 'jin', priceMode: 'perUnit', quantity: '' });
    expect(rowFromIngredient(pork, 'market')).toMatchObject({ unit: 'jin', priceMode: 'perUnit', quantity: '' });
    expect(emptyRow('market')).toMatchObject({ unit: 'jin', priceMode: 'perUnit', quantity: '' });
  });
  it('還沒填價格時改單位：台斤 → 每台斤單價；顆 → 這項金額（數量補 1）', () => {
    const r = rowFromIngredient(cabbage, 'market');
    expect(changeRowUnit(r, '顆', cabbage)).toMatchObject({ priceMode: 'lineTotal', quantity: '1' });
    expect(changeRowUnit(changeRowUnit(r, '顆', cabbage), 'jin', cabbage).priceMode).toBe('perUnit');
    expect(changeRowUnit({ ...r, price: '45' }, '顆', cabbage).priceMode).toBe('perUnit'); // 已填價格不改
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

describe('由實付回推重量（攤位只買一樣）', () => {
  const banana = () => row({ key: 'b', name: '香蕉', category: 'fruit', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '27' });
  const stallWith = (paid: string, items: ItemFormRow[]): PurchaseFormState => {
    const f = emptyForm('market', '2026-12-12');
    f.stalls[0] = { ...f.stalls[0]!, paidAmount: paid, items };
    return f;
  };
  it('香蕉 27 元／台斤、實付 50 → 約 1.85 台斤，小計 50，沒有未拆分', () => {
    const f = stallWith('50', [banana()]);
    expect(stallBackCalc(f.stalls[0]!)?.quantity).toBeCloseTo(1.85185, 4);
    expect(stallFormTotals(f.stalls[0]!)).toMatchObject({ knownSum: 50, difference: 0, effectiveTotal: 50 });
    const b = formToBundle(f, null, NOW);
    expect(b.items[0]).toMatchObject({ subtotal: 50, unitPrice: 27, quantityEstimated: true });
    expect(b.items[0]!.quantity).toBeCloseTo(1.85185, 4);
    expect(validatePurchaseForm(f).ok).toBe(true);
  });
  it('回推後的價格追蹤＝原本的單價 27 元／台斤', () => {
    const it = formToBundle(stallWith('50', [banana()]), null, NOW).items[0]!;
    expect(it.subtotal! / it.quantity).toBeCloseTo(27);
  });
  it('高麗菜 12 元／台斤（沒填重量）＋ 櫛瓜 3 條 10 元、實付 44 → 高麗菜 34 元、約 2.83 台斤', () => {
    const cab = row({ key: 'c', name: '高麗菜', category: 'vegetable', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '12' });
    const zuc = row({ key: 'z', name: '櫛瓜', category: 'vegetable', unit: '條', quantity: '3', price: '10' });
    const f = stallWith('44', [cab, zuc]);
    const bc = stallBackCalc(f.stalls[0]!)!;
    expect(bc).toMatchObject({ rowKey: 'c', subtotal: 34, othersSum: 10 });
    expect(bc.quantity).toBeCloseTo(2.8333, 3);
    expect(stallFormTotals(f.stalls[0]!)).toMatchObject({ mode: 'itemized', knownSum: 44, difference: 0 });
    const b = formToBundle(f, null, NOW);
    expect(b.items.find((i) => i.id === 'c')).toMatchObject({ subtotal: 34, quantityEstimated: true });
    expect(b.items.find((i) => i.id === 'z')).toMatchObject({ subtotal: 10 });
    expect(b.items.find((i) => i.id === 'z')?.quantityEstimated).toBeUndefined();
  });
  it('其他項目用單價也可以：豬肉 1.5 台斤 × 120 ＋ 絞肉 140 元／台斤（沒填重量）、實付 250 → 絞肉 0.5 台斤', () => {
    const pork = row({ key: 'p', name: '豬里肌', unit: 'jin', priceMode: 'perUnit', quantity: '1.5', price: '120' });
    const mince = row({ key: 'm', name: '豬絞肉', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '140' });
    const bc = stallBackCalc(stallWith('250', [pork, mince]).stalls[0]!)!;
    expect(bc).toMatchObject({ rowKey: 'm', subtotal: 70, othersSum: 180 });
    expect(bc.quantity).toBeCloseTo(0.5);
  });
  it('兩項都只填單價、沒填重量 → 無法分辨，不回推', () => {
    const a = row({ name: '高麗菜', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '12' });
    const b2 = row({ name: '茄子', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '40' });
    const f = stallWith('100', [a, b2]);
    expect(stallBackCalc(f.stalls[0]!)).toBeNull();
    expect(backCalcBlocker(f.stalls[0]!, a.key)).toBe('這攤還有 1 項沒有金額，無法回推重量；這項金額列入未拆分');
  });
  it('實付扣掉其他項目沒有剩餘 → 不回推，並說明原因', () => {
    const cab = row({ key: 'c', name: '高麗菜', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '12' });
    const zuc = row({ name: '櫛瓜', unit: '條', quantity: '3', price: '50' });
    const f = stallWith('44', [cab, zuc]);
    expect(stallBackCalc(f.stalls[0]!)).toBeNull();
    expect(backCalcBlocker(f.stalls[0]!, 'c')).toBe('實付扣掉其他項目後沒有剩餘金額，無法回推重量');
  });
  it('沒填實付 → 提示填實付就能回推', () => {
    const cab = row({ key: 'c', name: '高麗菜', unit: 'jin', priceMode: 'perUnit', quantity: '', price: '12' });
    expect(backCalcBlocker(stallWith('', [cab]).stalls[0]!, 'c')).toBe('填這攤的實付金額，就會自動回推重量');
  });
  it('攤位有兩項（有未拆分）→ 不回推，香蕉金額未知', () => {
    const f = stallWith('80', [banana(), row({ name: '芭樂' })]);
    expect(stallBackCalc(f.stalls[0]!)).toBeNull();
    expect(stallFormTotals(f.stalls[0]!)).toMatchObject({ knownSum: 0, difference: 80 });
    expect(validatePurchaseForm(f).ok).toBe(true); // 每台斤單價可以不填重量
  });
  it('有填重量 → 用重量計算，不回推', () => {
    const f = stallWith('50', [{ ...banana(), quantity: '1.8' }]);
    expect(stallBackCalc(f.stalls[0]!)).toBeNull();
    expect(stallFormTotals(f.stalls[0]!)).toMatchObject({ knownSum: 49, difference: 1 });
  });
  it('沒填實付 → 無法回推，要求金額', () => {
    const f = stallWith('', [banana()]);
    expect(stallBackCalc(f.stalls[0]!)).toBeNull();
    expect(validatePurchaseForm(f).errors.map((e) => e.path)).toContain('stalls.0.paidAmount');
  });
  it('沒填重量的項目，編輯時仍是空白（不會變成 0 而無法儲存）', () => {
    const b1 = formToBundle(stallWith('80', [banana(), row({ name: '芭樂', priceMode: 'perUnit', quantity: '', price: '35' })]), { purchaseId: 'p', createdAt: NOW }, NOW);
    const form = bundleToForm(b1);
    expect(form.stalls[0]!.items.map((r) => r.quantity)).toEqual(['', '']);
    expect(validatePurchaseForm(form).ok).toBe(true);
    expect(formToBundle(form, { purchaseId: 'p', createdAt: NOW }, NOW)).toEqual(b1);
  });
  it('編輯回推過的紀錄 → 數量保持空白，再存一次結果相同', () => {
    const b1 = formToBundle(stallWith('50', [banana()]), { purchaseId: 'p', createdAt: NOW }, NOW);
    const form = bundleToForm(b1);
    expect(form.stalls[0]!.items[0]!.quantity).toBe('');
    expect(formToBundle(form, { purchaseId: 'p', createdAt: NOW }, NOW)).toEqual(b1);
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
  it('好市多包裝規格一律選填：豆腐 6 盒 × 23 不用填每盒幾克', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ name: '板豆腐', unit: '盒', quantity: '6', priceMode: 'perUnit', price: '23' })];
    expect(validatePurchaseForm(f).ok).toBe(true);
    const b = formToBundle(f, null, NOW);
    expect(b.items[0]).toMatchObject({ subtotal: 138, weightValue: null });
  });
  it('好市多肉品：每公斤 215＋總價 430、沒填重量 → 約 2 公斤，小計 430', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ key: 'leg', name: '雞腿肉', category: 'meat', unit: 'kg', quantity: '', priceMode: 'perUnit', price: '215', total: '430' })];
    expect(validatePurchaseForm(f).ok).toBe(true);
    const it = formToBundle(f, null, NOW).items[0]!;
    expect(it).toMatchObject({ subtotal: 430, unitPrice: 215, quantity: 2, quantityEstimated: true });
  });
  it('好市多肉品：每公斤 239＋總價 517 → 約 2.16 公斤，價格追蹤＝239 元／公斤', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ name: '雞腿肉', unit: 'kg', quantity: '', priceMode: 'perUnit', price: '239', total: '517' })];
    const it = formToBundle(f, null, NOW).items[0]!;
    expect(it.quantity).toBeCloseTo(2.163, 3);
    expect(it.subtotal! / it.quantity).toBeCloseTo(239);
  });
  it('好市多肉品：重量和總價都沒填 → 「請輸入重量或總價」', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ name: '雞腿肉', unit: 'kg', quantity: '', priceMode: 'perUnit', price: '215' })];
    expect(validatePurchaseForm(f).errors).toContainEqual({ path: 'items.0.quantity', message: '請輸入重量或總價' });
  });
  it('好市多肉品：有填重量沒填總價 → 照舊用重量 × 單價', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ name: '雞腿肉', unit: 'kg', quantity: '2', priceMode: 'perUnit', price: '215' })];
    expect(formToBundle(f, null, NOW).items[0]).toMatchObject({ subtotal: 430, quantity: 2 });
  });
  it('好市多肉品：編輯時總價保留、重量保持空白，再存一次結果相同', () => {
    const f = emptyForm('costco', '2026-12-12');
    f.items = [row({ key: 'leg', name: '雞腿肉', unit: 'kg', quantity: '', priceMode: 'perUnit', price: '215', total: '430' })];
    const b1 = formToBundle(f, { purchaseId: 'p', createdAt: NOW }, NOW);
    const form = bundleToForm(b1);
    expect(form.items[0]).toMatchObject({ quantity: '', price: '215', total: '430' });
    expect(formToBundle(form, { purchaseId: 'p', createdAt: NOW }, NOW)).toEqual(b1);
  });
  it('負數、非數字 → 錯誤', () => {
    const f = marketForm();
    f.stalls[0]!.paidAmount = '-1';
    f.stalls[1]!.items[0]!.quantity = 'abc';
    const paths = validatePurchaseForm(f).errors.map((e) => e.path);
    expect(paths).toEqual(expect.arrayContaining(['stalls.0.paidAmount', 'stalls.1.items.0.quantity']));
  });
});
