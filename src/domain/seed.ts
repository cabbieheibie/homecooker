import type { CategoryId, ComparisonUnit, PurchaseUnit } from './types';

/**
 * 規格書 3.1 的預設食材清單。
 *
 * - defaultUnit：新增採買時預設帶入的購買單位（可隨時切換）。
 * - comparisonUnit：價格追蹤的「主要」比較基準。
 *   重量類一律以「元／台斤」為主（預設重量單位台斤），詳細頁同時顯示 元／100g、元／kg。
 *   以把、顆購買又沒秤重時，系統自動改用「元／把」「元／顆」，不與重量價格混比。
 * - 規格中的「其他自訂○○」不建成資料列，而是每個分類都有「＋自訂」按鈕。
 *
 * 升級預設清單時調高 SEED_VERSION，只補上缺少的項目，不覆蓋使用者修改過的資料。
 */
export const SEED_VERSION = 1;

export interface SeedIngredient {
  name: string;
  category: CategoryId;
  defaultUnit: PurchaseUnit;
  comparisonUnit: ComparisonUnit;
}

type Row = [name: string, defaultUnit: PurchaseUnit, comparisonUnit: ComparisonUnit];

const RAW: Record<CategoryId, Row[]> = {
  vegetable: [
    ['高麗菜', '顆', 'perJin'],
    ['洋蔥', 'jin', 'perJin'],
    ['青江菜', '把', 'perJin'],
    ['菠菜', '把', 'perJin'],
    ['花椰菜', '顆', 'perJin'],
    ['青花菜', '顆', 'perJin'],
    ['蔥', '把', 'perJin'],
    ['櫛瓜', '條', 'perJin'],
    ['紅蘿蔔', 'jin', 'perJin'],
    ['白蘿蔔', '條', 'perJin'],
    ['油菜', '把', 'perJin'],
    ['奶油白菜', '把', 'perJin'],
    ['蚵白菜', '把', 'perJin'],
    ['大白菜', '顆', 'perJin'],
    ['小白菜', '把', 'perJin'],
    ['地瓜葉', '把', 'perJin'],
    ['小黃瓜', '條', 'perJin'],
    ['茼蒿', '把', 'perJin'],
    ['山茼蒿', '把', 'perJin'],
  ],
  mushroom: [
    ['香菇', '盒', 'per100g'],
    ['金針菇', '包', 'per100g'],
    ['鴻喜菇', '包', 'per100g'],
    ['杏鮑菇', '包', 'per100g'],
    ['雪白菇', '包', 'per100g'],
  ],
  meat: [
    ['雞胸肉', 'jin', 'perJin'],
    ['雞腿肉', 'jin', 'perJin'],
    ['雞翅', 'jin', 'perJin'],
    ['豬里肌', 'jin', 'perJin'],
    ['豬絞肉', 'jin', 'perJin'],
    ['牛肉', 'jin', 'perJin'],
    ['牛五花', 'jin', 'perJin'],
  ],
  seafood: [
    ['鮭魚', 'jin', 'perJin'],
    ['鯛魚', 'jin', 'perJin'],
    ['鱈魚', 'jin', 'perJin'],
    ['蝦仁', 'jin', 'perJin'],
  ],
  soy: [
    ['板豆腐', '盒', 'per100g'],
    ['嫩豆腐', '盒', 'per100g'],
    ['無糖豆漿', '瓶', 'perL'],
  ],
  egg: [['雞蛋', '顆', 'per:顆']],
  staple: [
    ['地瓜', 'jin', 'perJin'],
    ['燕麥', '包', 'per100g'],
    ['馬鈴薯', 'jin', 'perJin'],
    ['十穀米', '包', 'perKg'],
  ],
  fruit: [
    ['香蕉', 'jin', 'perJin'],
    ['蘋果', '顆', 'per:顆'],
    ['奇異果', '顆', 'per:顆'],
    ['芭樂', 'jin', 'perJin'],
    ['柳丁', 'jin', 'perJin'],
    ['椪柑', 'jin', 'perJin'],
  ],
  nut: [
    ['奇亞籽', '包', 'per100g'],
    ['杏仁', '包', 'per100g'],
    ['核桃', '包', 'per100g'],
    ['綜合堅果', '包', 'per100g'],
  ],
  seasoning: [
    ['食用油', '瓶', 'perL'],
    ['醬油', '瓶', 'perL'],
    ['鹽', '包', 'perKg'],
    ['黑胡椒', '瓶', 'per100g'],
  ],
  other: [],
};

export const SEED_INGREDIENTS: SeedIngredient[] = (Object.keys(RAW) as CategoryId[]).flatMap((category) =>
  RAW[category].map(([name, defaultUnit, comparisonUnit]) => ({ name, category, defaultUnit, comparisonUnit })),
);
