import type { CategoryId } from './types';

export interface CategoryDef {
  id: CategoryId;
  label: string;
  emoji: string;
}

/** 11 個預設分類（順序＝畫面顯示順序） */
export const CATEGORIES: readonly CategoryDef[] = [
  { id: 'vegetable', label: '蔬菜', emoji: '🥬' },
  { id: 'mushroom', label: '菇類', emoji: '🍄' },
  { id: 'meat', label: '肉類', emoji: '🥩' },
  { id: 'seafood', label: '海鮮', emoji: '🐟' },
  { id: 'soy', label: '豆製品', emoji: '🫘' },
  { id: 'egg', label: '蛋類', emoji: '🥚' },
  { id: 'staple', label: '主食', emoji: '🍠' },
  { id: 'fruit', label: '水果', emoji: '🍎' },
  { id: 'nut', label: '堅果與種子', emoji: '🥜' },
  { id: 'seasoning', label: '調味料與烹調用品', emoji: '🧂' },
  { id: 'other', label: '其他', emoji: '🧺' },
] as const;

export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label])) as Record<
  CategoryId,
  string
>;

/** 報表中「整攤差額」的顯示名稱（不屬於任何分類，只列入總額） */
export const UNALLOCATED_LABEL = '未拆分金額';
