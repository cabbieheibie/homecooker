import { notImplemented } from '../domain/notImplemented';
import type { CategoryId, Ingredient } from '../domain/types';

/**
 * 食材資料存取
 *
 * - 不提供真正刪除，只能停用（歷史紀錄靠名稱快照，停用不影響報表）。
 * - 自由輸入的新食材，在存檔採買時可勾選「加入食材資料庫」。
 */

/** 第一次開啟或預設清單升版時，補上缺少的預設食材（不覆蓋使用者修改） */
export async function seedIngredients(): Promise<number> {
  return notImplemented('seedIngredients', 'Phase 3');
}

export async function listIngredients(_opts: { includeInactive?: boolean; category?: CategoryId }): Promise<Ingredient[]> {
  return notImplemented('listIngredients', 'Phase 3');
}

/** 名稱模糊搜尋（只搜尋啟用中的） */
export async function searchIngredients(_keyword: string, _limit: number): Promise<Ingredient[]> {
  return notImplemented('searchIngredients', 'Phase 3');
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
