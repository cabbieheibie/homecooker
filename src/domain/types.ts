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
 * 計價方式
 * - lineTotal：直接輸入這一項的金額（菜市場「高麗菜 45 元」）。
 * - perUnit：輸入「每一個購買單位的單價」，小計＝數量 × 單價，自動計算。
 *   例：菜市場豬肉 1.5 台斤 × 120 元/台斤 ＝ 180 元
 *       好市多雞腿 2 公斤 × 215 元/公斤 ＝ 430 元
 *       好市多豆漿 2 瓶 × 129 元/瓶 ＝ 258 元
 * 好市多一律 perUnit；菜市場依食材預設（肉類 perUnit、其他 lineTotal），每一列都可切換。
 */
export type PriceMode = 'lineTotal' | 'perUnit';

/** 包裝規格：每一包（盒、瓶…）的重量、容量或個數，例如 200 g、1,800 ml、30 顆 */
export interface PackSize {
  value: number;
  unit: PurchaseUnit;
}

/**
 * 採買明細
 *
 * 重量欄位（weightValue / weightUnit）＝這一列的「每一件包裝規格」：
 * - 購買單位本身就是重量或容量（1.5 台斤、2 公斤、500 ml）→ 不需要包裝規格，數量就是重量。
 * - 購買單位是包、盒、瓶、顆、把… → 可填每一件的規格；總量＝數量 × 規格。
 *   食材有預設規格時自動帶入（金針菇 1 包 ＝ 200 g），可修改。
 *   菜市場選填；好市多在購買單位不是重量/容量時必填（才能算每 kg、每 100g）。
 *   菜市場一把菜秤出 0.3 台斤 → 數量 1 把、規格 0.3 台斤。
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
  /** 規格單位（g、kg、台斤、ml、L、顆…） */
  weightUnit: PurchaseUnit | null;
  priceMode: PriceMode;
  /** perUnit 時的單價（每一個 unit 多少元，可有小數）；lineTotal 時為 null */
  unitPrice: number | null;
  /**
   * 此項金額（整數元）。
   * perUnit：round(數量 × 單價)，存檔時自動算。
   * lineTotal：使用者輸入；菜市場未知價格時為 null。
   */
  subtotal: number | null;
  /**
   * 數量是「由實付回推」的估計值（攤位只買一樣、填了單價沒填重量時：重量＝實付 ÷ 單價）。
   * 舊資料沒有此欄位＝false。
   */
  quantityEstimated?: boolean;
  note: string;
  sortOrder: number;
}

/** 食材資料庫 */
export interface Ingredient {
  id: string;
  name: string;
  category: CategoryId;
  /** 菜市場預設購買單位（蔬菜、肉類＝台斤） */
  defaultUnit: PurchaseUnit;
  /** 菜市場預設計價方式（肉類＝perUnit：填每台斤單價自動算總額） */
  defaultPriceMode: PriceMode;
  /** 好市多預設購買單位（肉類＝公斤，其他多為包、盒、瓶） */
  costcoDefaultUnit: PurchaseUnit;
  /** 預設包裝規格（金針菇＝200 g）；沒有則 null，採買時再填 */
  defaultPackSize: PackSize | null;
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
  /** 包裝規格 */
  weightValue: string;
  weightUnit: PurchaseUnit;
  /** 規格是否由食材預設自動帶入（使用者手動修改後變 false） */
  weightFromDefault: boolean;
  priceMode: PriceMode;
  /** lineTotal：這一項金額；perUnit：每單位單價 */
  price: string;
  /**
   * 「單價 × 數量」的列可另外直接填總價（好市多肉品標籤：每公斤 215 元、總價 430 元）。
   * 有總價、沒填數量 → 數量＝總價 ÷ 單價（回推）。舊草稿沒有此欄位。
   */
  total?: string;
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
