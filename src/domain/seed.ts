import { defaultMarketPriceMode } from './units';
import type { CategoryId, ComparisonUnit, PackSize, PriceMode, PurchaseUnit } from './types';

/**
 * 規格書 3.1 的預設食材清單（2026-12-12 依使用者決定調整）
 *
 * 使用者決定
 * 1. 蔬菜：菜市場預設 1 台斤，可在每一列切換成顆、把、條…
 * 2. 菇類：以「包」購買，每包可填幾克；金針菇預設 1 包 ＝ 200 g。
 * 3. 菜市場肉類：以台斤購買，填「每台斤單價」，總額自動計算（perUnit）。
 *    v2：所有以台斤購買的食材（蔬菜、水果、海鮮、地瓜…）都預設「每台斤單價」。
 *    v3：新增空心菜、水耕空心菜、茄子、紫地瓜。
 *    v4：豆腐、豆漿是固定包裝，價格追蹤改成「元／盒」「元／瓶」，不需要填重量。
 * 4. 好市多肉類：以公斤購買，填「每公斤單價」，例如 215 元/公斤 × 2 公斤 ＝ 430 元。
 *
 * 其他
 * - comparisonUnit：價格追蹤的主要比較基準；詳細頁仍會同時顯示可換算的其他基準。
 * - 好市多預設單位：肉類＝公斤；菜市場用台斤的其他食材 → 包；其餘同菜市場。
 * - 規格中的「其他自訂○○」不建成資料列，而是每個分類都有「＋自訂」按鈕。
 *
 * 升級預設清單時調高 SEED_VERSION，只補上缺少的項目，不覆蓋使用者修改過的資料。
 */
export const SEED_VERSION = 4;

export interface SeedIngredient {
  name: string;
  category: CategoryId;
  defaultUnit: PurchaseUnit;
  defaultPriceMode: PriceMode;
  costcoDefaultUnit: PurchaseUnit;
  defaultPackSize: PackSize | null;
  comparisonUnit: ComparisonUnit;
}

type Row = [name: string, defaultUnit: PurchaseUnit, comparisonUnit: ComparisonUnit, packSize?: PackSize];

const RAW: Record<CategoryId, Row[]> = {
  vegetable: [
    '高麗菜', '洋蔥', '青江菜', '菠菜', '花椰菜', '青花菜', '蔥', '櫛瓜', '紅蘿蔔', '白蘿蔔',
    '油菜', '奶油白菜', '蚵白菜', '大白菜', '小白菜', '地瓜葉', '小黃瓜', '茼蒿', '山茼蒿',
    '空心菜', '水耕空心菜', '茄子', // v3 新增
  ].map((n): Row => [n, 'jin', 'perJin']),
  mushroom: [
    ['香菇', '包', 'per100g'],
    ['金針菇', '包', 'per100g', { value: 200, unit: 'g' }],
    ['鴻喜菇', '包', 'per100g'],
    ['杏鮑菇', '包', 'per100g'],
    ['雪白菇', '包', 'per100g'],
  ],
  meat: ['雞胸肉', '雞腿肉', '雞翅', '豬里肌', '豬絞肉', '牛肉', '牛五花'].map((n): Row => [n, 'jin', 'perJin']),
  seafood: [
    ['鮭魚', 'jin', 'perJin'],
    ['鯛魚', 'jin', 'perJin'],
    ['鱈魚', 'jin', 'perJin'],
    ['蝦仁', 'jin', 'perJin'],
  ],
  soy: [
    ['板豆腐', '盒', 'per:盒'], // v4：固定包裝，只比每盒價格
    ['嫩豆腐', '盒', 'per:盒'],
    ['無糖豆漿', '瓶', 'per:瓶'],
  ],
  egg: [['雞蛋', '顆', 'per:顆']],
  staple: [
    ['地瓜', 'jin', 'perJin'],
    ['紫地瓜', 'jin', 'perJin'], // v3 新增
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

function costcoUnit(category: CategoryId, marketUnit: PurchaseUnit): PurchaseUnit {
  if (category === 'meat') return 'kg';
  return marketUnit === 'jin' ? '包' : marketUnit;
}

export const SEED_INGREDIENTS: SeedIngredient[] = (Object.keys(RAW) as CategoryId[]).flatMap((category) =>
  RAW[category].map(([name, defaultUnit, comparisonUnit, packSize]) => ({
    name,
    category,
    defaultUnit,
    defaultPriceMode: defaultMarketPriceMode(defaultUnit),
    costcoDefaultUnit: costcoUnit(category, defaultUnit),
    defaultPackSize: packSize ?? null,
    comparisonUnit,
  })),
);
