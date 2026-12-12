import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HomeCookingDB } from './db';
import { addIngredientQuick, defaultsForCategory, listIngredients, saveIngredient, seedIngredients, setIngredientActive, toggleFavorite } from './ingredientRepo';
import { FormValidationError, validateIngredient } from '../domain/validation';

let d: HomeCookingDB;
let n = 0;
beforeEach(async () => {
  d = new HomeCookingDB(`t-ing-${n++}`);
  await seedIngredients(d);
});
afterEach(async () => {
  d.close();
  await d.delete();
});

const base = { isActive: true, isFavorite: false, note: '', ...defaultsForCategory('vegetable') };

describe('食材管理', () => {
  it('新增自訂食材', async () => {
    const id = await saveIngredient({ ...base, name: ' 秋葵 ', category: 'vegetable' }, d);
    const i = await d.ingredients.get(id);
    expect(i).toMatchObject({ name: '秋葵', isBuiltIn: false, defaultUnit: 'jin' });
  });
  it('同分類同名 → 「同分類已有相同名稱的食材」', async () => {
    await expect(saveIngredient({ ...base, name: '高麗菜', category: 'vegetable' }, d)).rejects.toBeInstanceOf(FormValidationError);
  });
  it('不同分類可以同名', async () => {
    await expect(saveIngredient({ ...base, name: '高麗菜', category: 'other' }, d)).resolves.toBeTypeOf('string');
  });
  it('編輯：修改金針菇預設規格', async () => {
    const enoki = (await d.ingredients.where('name').equals('金針菇').first())!;
    await saveIngredient({ ...enoki, defaultPackSize: { value: 180, unit: 'g' } }, d);
    expect((await d.ingredients.get(enoki.id))?.defaultPackSize).toEqual({ value: 180, unit: 'g' });
  });
  it('停用後不出現在選單；重新啟用後恢復', async () => {
    const c = (await d.ingredients.where('name').equals('高麗菜').first())!;
    await setIngredientActive(c.id, false, d);
    expect((await listIngredients({}, d)).some((i) => i.id === c.id)).toBe(false);
    expect((await listIngredients({ includeInactive: true }, d)).some((i) => i.id === c.id)).toBe(true);
    await setIngredientActive(c.id, true, d);
    expect((await listIngredients({}, d)).some((i) => i.id === c.id)).toBe(true);
  });
  it('常買切換', async () => {
    const c = (await d.ingredients.where('name').equals('雞蛋').first())!;
    await toggleFavorite(c.id, d);
    expect((await d.ingredients.get(c.id))?.isFavorite).toBe(true);
    await toggleFavorite(c.id, d);
    expect((await d.ingredients.get(c.id))?.isFavorite).toBe(false);
  });
  it('採買時輸入已停用的食材名稱 → 自動重新啟用，不重複建立', async () => {
    const c = (await d.ingredients.where('name').equals('菠菜').first())!;
    await setIngredientActive(c.id, false, d);
    const r = await addIngredientQuick('菠菜', 'vegetable', d);
    expect(r.id).toBe(c.id);
    expect((await d.ingredients.get(c.id))?.isActive).toBe(true);
  });
  it('validateIngredient：名稱空白', () => {
    expect(validateIngredient({ name: ' ', category: 'other' }, []).errors[0]?.message).toBe('請輸入食材名稱');
  });
});

describe('預設食材升級 v1 → v2', () => {
  it('沒改過的台斤預設食材改成每台斤單價；使用者改過的不動', async () => {
    const x = new HomeCookingDB(`t-mig-${n++}`);
    const t = '2026-12-01T00:00:00.000Z';
    const base = { isActive: true, isFavorite: false, isBuiltIn: true, note: '', sortOrder: 0, costcoDefaultUnit: '包', defaultPackSize: null, comparisonUnit: 'perJin' as const };
    await x.ingredients.bulkAdd([
      { ...base, id: 'a', name: '高麗菜', category: 'vegetable', defaultUnit: 'jin', defaultPriceMode: 'lineTotal', createdAt: t, updatedAt: t },
      { ...base, id: 'b', name: '菠菜', category: 'vegetable', defaultUnit: 'jin', defaultPriceMode: 'lineTotal', createdAt: t, updatedAt: '2026-12-05T00:00:00.000Z' },
      { ...base, id: 'c', name: '雞蛋', category: 'egg', defaultUnit: '顆', defaultPriceMode: 'lineTotal', createdAt: t, updatedAt: t },
    ]);
    await x.settings.put({ key: 'seedVersion', value: 1 });
    await seedIngredients(x);
    expect((await x.ingredients.get('a'))?.defaultPriceMode).toBe('perUnit');
    expect((await x.ingredients.get('b'))?.defaultPriceMode).toBe('lineTotal');
    expect((await x.ingredients.get('c'))?.defaultPriceMode).toBe('lineTotal');
    expect(await x.ingredients.count()).toBe(61); // 補上其他缺少的
    x.close();
    await x.delete();
  });
});

describe('預設食材升級 → v4', () => {
  it('豆腐、豆漿改成每盒／每瓶比較；使用者改過的不動', async () => {
    const x = new HomeCookingDB(`t-mig4-${n++}`);
    const t = '2026-12-01T00:00:00.000Z';
    const base = { isActive: true, isFavorite: false, isBuiltIn: true, note: '', sortOrder: 0, costcoDefaultUnit: '盒', defaultPackSize: null, defaultPriceMode: 'lineTotal' as const, category: 'soy' as const };
    await x.ingredients.bulkAdd([
      { ...base, id: 'a', name: '板豆腐', defaultUnit: '盒', comparisonUnit: 'per100g', createdAt: t, updatedAt: t },
      { ...base, id: 'b', name: '嫩豆腐', defaultUnit: '盒', comparisonUnit: 'per100g', createdAt: t, updatedAt: '2026-12-05T00:00:00.000Z' },
      { ...base, id: 'c', name: '無糖豆漿', defaultUnit: '瓶', comparisonUnit: 'perL', createdAt: t, updatedAt: t },
    ]);
    await x.settings.put({ key: 'seedVersion', value: 3 });
    await seedIngredients(x);
    expect((await x.ingredients.get('a'))?.comparisonUnit).toBe('per:盒');
    expect((await x.ingredients.get('b'))?.comparisonUnit).toBe('per100g');
    expect((await x.ingredients.get('c'))?.comparisonUnit).toBe('per:瓶');
    x.close();
    await x.delete();
  });
});
