import { db as defaultDb, type HomeCookingDB, SETTING_KEYS } from './db';
import { notImplemented } from '../domain/notImplemented';
import { newId } from '../domain/id';
import { nowIso } from '../domain/date';
import { SEED_INGREDIENTS, SEED_VERSION } from '../domain/seed';
import { CATEGORIES } from '../domain/categories';
import type { CategoryId, Ingredient } from '../domain/types';

/**
 * 食材資料存取
 *
 * - 不提供真正刪除，只能停用（歷史紀錄靠名稱快照，停用不影響報表）。
 * - 自由輸入的新食材，在存檔採買時可勾選「加入食材資料庫」。
 */

const catOrder = new Map(CATEGORIES.map((c, i) => [c.id, i]));
const byCategoryThenOrder = (a: Ingredient, b: Ingredient) =>
  (catOrder.get(a.category)! - catOrder.get(b.category)!) || a.sortOrder - b.sortOrder;

/** 第一次開啟或預設清單升版時，補上缺少的預設食材（不覆蓋使用者修改） */
export async function seedIngredients(database: HomeCookingDB = defaultDb): Promise<number> {
  return database.transaction('rw', database.ingredients, database.settings, async () => {
    const v = (await database.settings.get(SETTING_KEYS.seedVersion))?.value as number | undefined;
    if (v !== undefined && v >= SEED_VERSION) return 0;
    const existing = await database.ingredients.toArray();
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

export async function listIngredients(opts: { includeInactive?: boolean; category?: CategoryId } = {}): Promise<Ingredient[]> {
  const all = opts.category
    ? await defaultDb.ingredients.where('category').equals(opts.category).toArray()
    : await defaultDb.ingredients.toArray();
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

/** 新增食材（採買時輸入的新名稱可加入資料庫）；同分類同名已存在則回傳既有 id */
export async function addIngredientQuick(name: string, category: CategoryId, database: HomeCookingDB = defaultDb): Promise<Ingredient> {
  const trimmed = name.trim();
  const found = await database.ingredients.where('name').equals(trimmed).filter((i) => i.category === category).first();
  if (found) return found;
  const now = nowIso();
  const count = await database.ingredients.where('category').equals(category).count();
  const isWeighed = ['vegetable', 'meat', 'seafood', 'fruit'].includes(category);
  const ing: Ingredient = {
    id: newId(),
    name: trimmed,
    category,
    defaultUnit: isWeighed ? 'jin' : '包',
    defaultPriceMode: category === 'meat' ? 'perUnit' : 'lineTotal',
    costcoDefaultUnit: category === 'meat' ? 'kg' : '包',
    defaultPackSize: null,
    comparisonUnit: isWeighed ? 'perJin' : 'per100g',
    isActive: true,
    isFavorite: false,
    isBuiltIn: false,
    note: '',
    sortOrder: 1000 + count,
    createdAt: now,
    updatedAt: now,
  };
  await database.ingredients.add(ing);
  return ing;
}

export async function saveIngredient(
  _data: Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt' | 'sortOrder' | 'isBuiltIn'> & { id?: string },
): Promise<string> {
  return notImplemented('saveIngredient', 'Phase 3');
}

export async function setIngredientActive(_id: string, _active: boolean): Promise<void> {
  return notImplemented('setIngredientActive', 'Phase 3');
}

export async function toggleFavorite(_id: string): Promise<void> {
  return notImplemented('toggleFavorite', 'Phase 3');
}
