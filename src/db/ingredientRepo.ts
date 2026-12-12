import { db as defaultDb, type HomeCookingDB, SETTING_KEYS } from './db';
import { newId } from '../domain/id';
import { nowIso } from '../domain/date';
import { SEED_INGREDIENTS, SEED_VERSION } from '../domain/seed';
import { CATEGORIES } from '../domain/categories';
import { FormValidationError, validateIngredient } from '../domain/validation';
import { defaultMarketPriceMode } from '../domain/units';
import type { CategoryId, Ingredient } from '../domain/types';

/**
 * 食材資料存取
 *
 * - 不提供真正刪除，只能停用（歷史紀錄靠名稱快照，停用不影響報表）。
 * - 自由輸入的新食材，在採買時可勾選「加入食材資料庫」。
 */

const catOrder = new Map(CATEGORIES.map((c, i) => [c.id, i]));
export const byCategoryThenOrder = (a: Ingredient, b: Ingredient) =>
  catOrder.get(a.category)! - catOrder.get(b.category)! || a.sortOrder - b.sortOrder;

/** 第一次開啟或預設清單升版時，補上缺少的預設食材（不覆蓋使用者修改） */
export async function seedIngredients(database: HomeCookingDB = defaultDb): Promise<number> {
  return database.transaction('rw', database.ingredients, database.settings, async () => {
    const v = (await database.settings.get(SETTING_KEYS.seedVersion))?.value as number | undefined;
    if (v !== undefined && v >= SEED_VERSION) return 0;
    const existing = await database.ingredients.toArray();
    // v1 → v2：台斤購買的預設食材改為「每台斤單價」（只改使用者沒動過的預設食材）
    if (v !== undefined && v < 2) {
      for (const i of existing) {
        if (i.isBuiltIn && i.createdAt === i.updatedAt && i.defaultPriceMode === 'lineTotal' && defaultMarketPriceMode(i.defaultUnit) === 'perUnit') {
          await database.ingredients.update(i.id, { defaultPriceMode: 'perUnit' });
        }
      }
    }
    // v3 → v4：豆腐、豆漿改以每盒／每瓶比較（只改沒動過的預設食材）
    if (v !== undefined && v < 4) {
      const fix: Record<string, string> = { 板豆腐: 'per:盒', 嫩豆腐: 'per:盒', 無糖豆漿: 'per:瓶' };
      for (const i of existing) {
        const to = fix[i.name];
        if (to && i.isBuiltIn && i.createdAt === i.updatedAt && i.category === 'soy') {
          await database.ingredients.update(i.id, { comparisonUnit: to as Ingredient['comparisonUnit'] });
        }
      }
    }
    const have = new Set(existing.map((e) => `${e.category}/${e.name}`));
    const now = nowIso();
    const toAdd: Ingredient[] = SEED_INGREDIENTS.filter((s) => !have.has(`${s.category}/${s.name}`)).map((s) => ({
      ...s,
      id: newId(),
      isActive: true,
      isFavorite: false,
      isBuiltIn: true,
      note: '',
      sortOrder: SEED_INGREDIENTS.indexOf(s),
      createdAt: now,
      updatedAt: now,
    }));
    if (toAdd.length) await database.ingredients.bulkAdd(toAdd);
    await database.settings.put({ key: SETTING_KEYS.seedVersion, value: SEED_VERSION });
    return toAdd.length;
  });
}

export async function listIngredients(
  opts: { includeInactive?: boolean; category?: CategoryId } = {},
  database: HomeCookingDB = defaultDb,
): Promise<Ingredient[]> {
  const all = opts.category
    ? await database.ingredients.where('category').equals(opts.category).toArray()
    : await database.ingredients.toArray();
  return all.filter((i) => opts.includeInactive || i.isActive).sort(byCategoryThenOrder);
}

/** 名稱模糊搜尋（只搜尋啟用中的）；完全相同 → 開頭相同 → 包含 */
export function filterIngredients(all: ReadonlyArray<Ingredient>, keyword: string, limit: number): Ingredient[] {
  const k = keyword.trim();
  if (!k) return [];
  const rank = (i: Ingredient) => (i.name === k ? 0 : i.name.startsWith(k) ? 1 : 2);
  return all
    .filter((i) => i.isActive && i.name.includes(k))
    .sort((a, b) => rank(a) - rank(b) || byCategoryThenOrder(a, b))
    .slice(0, limit);
}

export async function searchIngredients(keyword: string, limit: number): Promise<Ingredient[]> {
  return filterIngredients(await defaultDb.ingredients.toArray(), keyword, limit);
}

/** 依分類給新食材合理的預設值 */
export function defaultsForCategory(category: CategoryId): Pick<
  Ingredient,
  'defaultUnit' | 'defaultPriceMode' | 'costcoDefaultUnit' | 'defaultPackSize' | 'comparisonUnit'
> {
  const isWeighed = ['vegetable', 'meat', 'seafood', 'fruit'].includes(category);
  return {
    defaultUnit: isWeighed ? 'jin' : '包',
    defaultPriceMode: defaultMarketPriceMode(isWeighed ? 'jin' : '包'),
    costcoDefaultUnit: category === 'meat' ? 'kg' : '包',
    defaultPackSize: null,
    comparisonUnit: isWeighed ? 'perJin' : 'per100g',
  };
}

/** 新增食材（採買時輸入的新名稱）；同分類同名已存在則回傳既有那筆 */
export async function addIngredientQuick(name: string, category: CategoryId, database: HomeCookingDB = defaultDb): Promise<Ingredient> {
  const trimmed = name.trim();
  const found = await database.ingredients.where('name').equals(trimmed).filter((i) => i.category === category).first();
  if (found) {
    if (!found.isActive) await database.ingredients.update(found.id, { isActive: true, updatedAt: nowIso() });
    return { ...found, isActive: true };
  }
  const now = nowIso();
  const ing: Ingredient = {
    id: newId(),
    name: trimmed,
    category,
    ...defaultsForCategory(category),
    isActive: true,
    isFavorite: false,
    isBuiltIn: false,
    note: '',
    sortOrder: 1000 + (await database.ingredients.where('category').equals(category).count()),
    createdAt: now,
    updatedAt: now,
  };
  await database.ingredients.add(ing);
  return ing;
}

export type IngredientInput = Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt' | 'sortOrder' | 'isBuiltIn'> & { id?: string };

/** 新增或修改食材；驗證失敗丟出 FormValidationError */
export async function saveIngredient(data: IngredientInput, database: HomeCookingDB = defaultDb): Promise<string> {
  return database.transaction('rw', database.ingredients, async () => {
    const all = await database.ingredients.toArray();
    const v = validateIngredient({ id: data.id, name: data.name, category: data.category }, all);
    if (!v.ok) throw new FormValidationError(v.errors);
    const now = nowIso();
    const name = data.name.trim();
    if (data.id) {
      const old = all.find((i) => i.id === data.id);
      if (!old) throw new Error('找不到這項食材');
      // 換分類時排到新分類最後
      const sortOrder = old.category === data.category ? old.sortOrder : 1000 + all.filter((i) => i.category === data.category).length;
      await database.ingredients.put({ ...old, ...data, id: old.id, name, sortOrder, updatedAt: now });
      return old.id;
    }
    const id = newId();
    await database.ingredients.add({
      ...data,
      id,
      name,
      isBuiltIn: false,
      sortOrder: 1000 + all.filter((i) => i.category === data.category).length,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  });
}

export async function setIngredientActive(id: string, active: boolean, database: HomeCookingDB = defaultDb): Promise<void> {
  await database.ingredients.update(id, { isActive: active, updatedAt: nowIso() });
}

export async function toggleFavorite(id: string, database: HomeCookingDB = defaultDb): Promise<void> {
  const i = await database.ingredients.get(id);
  if (i) await database.ingredients.update(id, { isFavorite: !i.isFavorite, updatedAt: nowIso() });
}
