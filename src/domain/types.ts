/**
 * 家庭煮婦 — 核心資料型別
 *
 * 金額規則：所有「付款金額」皆為新台幣整數（元）。
 * 單價（元/100g 等）一律在查詢時即時計算，不存入資料庫。
 */

/** 採買通路 */
export type PurchaseSource = 'market' | 'costco';

export const SOURCE_LABEL: Record<PurchaseSource, string> = {
  market: '菜市場',
  costco: '好市多',
};

/** 重量單位（預設台斤） */
export type WeightUnit = 'g' | 'kg' | 'jin';
/** 容量單位 */
export type VolumeUnit = 'ml' | 'L';
/** 可度量的單位（重量 + 容量） */
export type MeasureUnit = WeightUnit | VolumeUnit;

/** 預設的數量單位；使用者也可以輸入自訂單位文字 */
export const COUNT_UNITS = ['顆', '個', '條', '把', '片', '包', '盒', '瓶', '罐', '袋', '份'] as const;
export type CountUnit = (typeof COUNT_UNITS)[number];

/** 購買單位：數量單位、重量/容量單位，或自訂文字 */
export type PurchaseUnit = CountUnit | MeasureUnit | (string & {});

/** 食材分類 */
export type CategoryId =
  | 'vegetable'
  | 'mushroom'
  | 'meat'
  | 'seafood'
  | 'soy'
  | 'egg'
  | 'staple'
  | 'fruit'
  | 'nut'
  | 'seasoning'
  | 'other';

/** 價格比較基準 */
export type ComparisonUnit =
  | 'per100g'
  | 'perKg'
  | 'perJin'
  | 'per100ml'
  | 'perL'
  | `per:${string}`; // 例如 per:顆、per:把

/** 一次採買 */
export interface Purchase {
  id: string;
  /** 台灣時區的日期 YYYY-MM-DD */
  date: string;
  source: PurchaseSource;
  note: string;
  /** 本次實際伙食費（各攤位有效金額加總 / 好市多商品小計加總），存檔時自動重算 */
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

/** 菜市場的攤位（好市多不使用） */
export interface Stall {
  id: string;
  purchaseId: string;
  name: string;
  /** 使用者手動輸入的實際付款金額；null 表示沒有輸入，改用已知明細加總 */
  paidAmount: number | null;
  /** 此攤位有效金額（paidAmount ?? 已知明細加總），存檔時自動重算 */
  totalAmount: number;
  note: string;
  sortOrder: number;
}

/** 採買明細 */
export interface PurchaseItem {
  id: string;
  purchaseId: string;
  /** 菜市場明細所屬攤位；好市多為 null */
  stallId: string | null;
  /** 對應食材資料庫；自由輸入時為 null */
  ingredientId: string | null;
  /** 採買當下的食材名稱快照 */
  itemNameSnapshot: string;
  /** 採買當下的食材分類快照 */
  categorySnapshot: CategoryId;
  quantity: number;
  unit: PurchaseUnit;
  /** 重量或容量（菜市場選填；好市多為包裝規格） */
  weightValue: number | null;
  weightUnit: MeasureUnit | null;
  /** 單件價格（好市多必填；菜市場不使用） */
  unitPrice: number | null;
  /** 此項金額；菜市場未知價格時為 null */
  subtotal: number | null;
  note: string;
  sortOrder: number;
}

/** 食材資料庫 */
export interface Ingredient {
  id: string;
  name: string;
  category: CategoryId;
  defaultUnit: PurchaseUnit;
  comparisonUnit: ComparisonUnit;
  isActive: boolean;
  isFavorite: boolean;
  note: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Setting {
  key: string;
  value: unknown;
}

/** 未完成的採買草稿（存在 IndexedDB，App 關閉也不會遺失） */
export interface Draft {
  id: string;
  source: PurchaseSource;
  /** 編輯既有紀錄時的 purchaseId；新增時為 null */
  purchaseId: string | null;
  payload: unknown;
  updatedAt: string;
}
