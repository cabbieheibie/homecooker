/**
 * 家庭煮婦 — 核心資料型別（框架定案版）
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

/**
 * 購買單位：數量單位、重量/容量單位，或自訂文字。
 * 若購買單位本身是重量/容量（例如「1 台斤」），數量即為重量。
 */
export type PurchaseUnit = CountUnit | MeasureUnit | (string & {});

/** 食材分類（順序即顯示順序，見 categories.ts） */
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

/**
 * 價格比較基準（食材的「主要」比較單位）。
 * 詳細頁仍會同時顯示同類可換算的其他基準（例如 perJin 也顯示 per100g、perKg）。
 */
export type ComparisonUnit =
  | 'per100g'
  | 'perKg'
  | 'perJin'
  | 'per100ml'
  | 'perL'
  | `per:${string}`; // 數量基準，例如 per:顆、per:把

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
  /** 攤位名稱，選填；空字串時顯示「攤位 1」等 */
  name: string;
  /** 使用者手動輸入的實際付款金額；null 表示沒有輸入，改用已知明細加總 */
  paidAmount: number | null;
  /** 此攤位有效金額（paidAmount ?? 已知明細加總），存檔時自動重算 */
  totalAmount: number;
  note: string;
  sortOrder: number;
}

/**
 * 採買明細
 *
 * 重量欄位的意義依通路不同（由 pricing.ts 統一處理）：
 * - 菜市場：weightValue/weightUnit ＝「這一行的總重量」（秤上看到的重量），選填。
 *   購買單位本身就是重量時（1 台斤），不需另填。
 * - 好市多：weightValue/weightUnit ＝「每一件的包裝規格」（2,000g、30 顆、1,800ml），必填。
 *   總量 ＝ quantity × weightValue。
 */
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
  weightValue: number | null;
  /** 重量/容量單位；好市多的計數包裝（30 顆）也放這裡 */
  weightUnit: PurchaseUnit | null;
  /** 單件價格（好市多必填；菜市場不使用，為 null） */
  unitPrice: number | null;
  /**
   * 此項金額（整數元）。
   * 菜市場：有填個別價格才有值，未知為 null。
   * 好市多：quantity × unitPrice，存檔時自動算。
   */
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
  /** 停用＝不出現在選單，但歷史紀錄保留（不真正刪除） */
  isActive: boolean;
  /** 常買食材（快速選取） */
  isFavorite: boolean;
  /** 是否為系統預設食材 */
  isBuiltIn: boolean;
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
  /** 新增：'new-market' / 'new-costco'；編輯：'edit-<purchaseId>' */
  id: string;
  source: PurchaseSource;
  purchaseId: string | null;
  payload: PurchaseFormState;
  updatedAt: string;
}

// ───────────── 表單狀態（UI 與草稿共用；金額為字串以便輸入） ─────────────

export interface ItemFormRow {
  key: string;
  ingredientId: string | null;
  name: string;
  category: CategoryId;
  quantity: string;
  unit: PurchaseUnit;
  weightValue: string;
  weightUnit: PurchaseUnit;
  /** 菜市場：個別價格；好市多：單件價格 */
  price: string;
  note: string;
}

export interface StallFormBlock {
  key: string;
  name: string;
  /** 實際付款金額（空字串＝未輸入） */
  paidAmount: string;
  note: string;
  items: ItemFormRow[];
}

export interface PurchaseFormState {
  source: PurchaseSource;
  date: string;
  note: string;
  /** 菜市場使用 */
  stalls: StallFormBlock[];
  /** 好市多使用 */
  items: ItemFormRow[];
}

/** 一次採買的完整資料（讀取明細、存檔、備份用） */
export interface PurchaseBundle {
  purchase: Purchase;
  stalls: Stall[];
  items: PurchaseItem[];
}
