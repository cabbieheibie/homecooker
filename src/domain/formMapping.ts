import { computeCostcoTotal, computeLineSubtotal, computeMarketTotal, computeStallTotals, defaultPackFor, parseDecimal, parseMoney, type StallTotals } from './money';
import { newId } from './id';
import { defaultMarketPriceMode, unitKind } from './units';
import type {
  CategoryId,
  Ingredient,
  ItemFormRow,
  PriceMode,
  Purchase,
  PurchaseBundle,
  PurchaseFormState,
  PurchaseItem,
  PurchaseSource,
  PurchaseUnit,
  Stall,
  StallFormBlock,
  WeightUnit,
} from './types';

/**
 * 表單狀態 ⇄ 資料庫資料 的轉換（純函式，可單元測試）。
 * 存檔時由此重新計算 stall.totalAmount、item.subtotal、purchase.totalAmount。
 * 表單列的 key 就是資料庫的 id，編輯時 id 會沿用。
 */

// ───────────── 建立表單列 ─────────────

/** 空白食材列（自由輸入用） */
export function emptyRow(source: PurchaseSource, defaultWeightUnit: WeightUnit = 'jin'): ItemFormRow {
  return {
    key: newId(),
    ingredientId: null,
    name: '',
    category: 'other',
    quantity: source === 'market' && defaultMarketPriceMode(defaultWeightUnit) === 'perUnit' ? '' : '1',
    unit: source === 'market' ? defaultWeightUnit : '包',
    weightValue: '',
    weightUnit: 'g',
    weightFromDefault: false,
    priceMode: source === 'market' ? defaultMarketPriceMode(defaultWeightUnit) : 'perUnit',
    price: '',
    note: '',
  };
}

/** 從食材資料庫選取 → 帶入該通路的預設單位、價格填法、包裝規格 */
export function rowFromIngredient(ing: Ingredient, source: PurchaseSource, base?: ItemFormRow): ItemFormRow {
  const unit = source === 'market' ? ing.defaultUnit : ing.costcoDefaultUnit;
  const pack = defaultPackFor(unit, ing.defaultPackSize);
  const priceMode = source === 'market' ? ing.defaultPriceMode : 'perUnit';
  return {
    key: base?.key ?? newId(),
    ingredientId: ing.id,
    name: ing.name,
    category: ing.category,
    quantity: base ? base.quantity : defaultQuantity(source, priceMode),
    unit,
    weightValue: pack ? String(pack.value) : '',
    weightUnit: pack ? pack.unit : 'g',
    weightFromDefault: pack !== null,
    priceMode,
    price: base?.price ?? '',
    note: base?.note ?? '',
  };
}

/** 直接輸入、不在資料庫的新食材：依分類給合理預設（肉類填單價；好市多肉類用公斤） */
export function rowFromCustom(
  name: string,
  category: CategoryId,
  source: PurchaseSource,
  defaultWeightUnit: WeightUnit = 'jin',
  base?: ItemFormRow,
): ItemFormRow {
  const row = emptyRow(source, defaultWeightUnit);
  const weighed = ['vegetable', 'meat', 'seafood', 'fruit'].includes(category);
  const unit: PurchaseUnit = source === 'costco' ? (category === 'meat' ? 'kg' : '包') : weighed ? defaultWeightUnit : '包';
  const priceMode = source === 'costco' ? 'perUnit' : defaultMarketPriceMode(unit);
  return {
    ...row,
    key: base?.key ?? row.key,
    name: name.trim(),
    category,
    quantity: base ? base.quantity : defaultQuantity(source, priceMode),
    unit,
    priceMode,
    price: base?.price ?? '',
    note: base?.note ?? '',
  };
}

/** 菜市場「每台斤單價」的列，數量預設空白（秤重後再填，或由實付回推）；其他預設 1 */
export function defaultQuantity(source: PurchaseSource, priceMode: PriceMode): string {
  return source === 'market' && priceMode === 'perUnit' ? '' : '1';
}

/**
 * 改購買單位：
 * - 菜市場、還沒填價格時，價格填法跟著單位走（台斤 → 每台斤單價；顆、把 → 這項金額）。
 * - 自動規格只在仍是預設時更新；手動填過的規格保留。
 */
export function changeRowUnit(row: ItemFormRow, unit: PurchaseUnit, ing: Ingredient | undefined, source: PurchaseSource = 'market'): ItemFormRow {
  const next = { ...row, unit };
  if (source === 'market' && row.price.trim() === '') {
    next.priceMode = defaultMarketPriceMode(unit);
    if (next.priceMode === 'lineTotal' && next.quantity === '') next.quantity = '1';
  }
  if (row.weightFromDefault || row.weightValue === '') {
    const pack = defaultPackFor(unit, ing?.defaultPackSize ?? null);
    next.weightValue = pack ? String(pack.value) : '';
    next.weightUnit = pack ? pack.unit : row.weightUnit;
    next.weightFromDefault = pack !== null;
  }
  return next;
}

export function emptyStall(): StallFormBlock {
  return { key: newId(), name: '', paidAmount: '', note: '', items: [] };
}

/** 新的空白表單：日期預設今天、菜市場預設 1 個攤位 */
export function emptyForm(source: PurchaseSource, today: string): PurchaseFormState {
  return {
    source,
    date: today,
    note: '',
    stalls: source === 'market' ? [emptyStall()] : [],
    items: [],
  };
}

// ───────────── 即時計算（畫面與存檔共用） ─────────────

/** 一列的小計；未知或輸入錯誤回傳 null */
export function rowSubtotal(row: ItemFormRow): number | null {
  if (row.priceMode === 'lineTotal') {
    const v = parseMoney(row.price);
    return typeof v === 'number' ? v : null;
  }
  const q = parseDecimal(row.quantity);
  const p = parseDecimal(row.price);
  if (typeof q !== 'number' || typeof p !== 'number') return null;
  return computeLineSubtotal(q, p);
}

/** 完全空白、可忽略的列（按了「新增」但沒填） */
export function isBlankRow(row: ItemFormRow): boolean {
  return row.name.trim() === '' && row.price.trim() === '';
}

export function isBlankStall(s: StallFormBlock): boolean {
  return s.name.trim() === '' && s.paidAmount.trim() === '' && s.items.every(isBlankRow);
}

/** 回推結果：重量＝實付 ÷ 單價 */
export interface BackCalc {
  rowKey: string;
  quantity: number;
  subtotal: number;
}

/**
 * 由實付回推重量（使用者規則 2026-12-12）
 * 條件：攤位「只有一項」食材、該項填了單價（每台斤單價）、沒填數量，且攤位有實付金額。
 * 例：香蕉 27 元／台斤、實付 50 → 約 1.85 台斤。
 * 攤位有兩項以上時，實付可能包含其他沒填價格的東西（未拆分），不回推。
 */
export function stallBackCalc(block: StallFormBlock): BackCalc | null {
  const rows = block.items.filter((r) => !isBlankRow(r));
  if (rows.length !== 1) return null;
  const row = rows[0]!;
  if (row.priceMode !== 'perUnit' || parseDecimal(row.quantity) !== null) return null;
  const price = parseDecimal(row.price);
  const paid = parseMoney(block.paidAmount);
  if (typeof price !== 'number' || price <= 0 || typeof paid !== 'number' || paid <= 0) return null;
  return { rowKey: row.key, quantity: paid / price, subtotal: paid };
}

export function stallFormTotals(block: StallFormBlock): StallTotals {
  const rows = block.items.filter((r) => !isBlankRow(r));
  const paid = parseMoney(block.paidAmount);
  const bc = stallBackCalc(block);
  return computeStallTotals(
    rows.map((r) => (bc && bc.rowKey === r.key ? bc.subtotal : rowSubtotal(r))),
    typeof paid === 'number' ? paid : null,
  );
}

/** 表單目前的總金額 */
export function formTotal(form: PurchaseFormState): number {
  if (form.source === 'market') {
    return computeMarketTotal(form.stalls.filter((s) => !isBlankStall(s)).map(stallFormTotals));
  }
  return computeCostcoTotal(form.items.filter((r) => !isBlankRow(r)).map((r) => rowSubtotal(r) ?? 0));
}

// ───────────── 表單 ⇄ 資料庫 ─────────────

export function rowToItem(
  row: ItemFormRow,
  purchaseId: string,
  stallId: string | null,
  sortOrder: number,
  backCalc?: BackCalc | null,
): PurchaseItem {
  const estimated = !!backCalc && backCalc.rowKey === row.key;
  const quantity = estimated ? backCalc!.quantity : parseDecimal(row.quantity);
  const pack = parseDecimal(row.weightValue);
  const hasPack = unitKind(row.unit) === 'count' && typeof pack === 'number' && pack > 0;
  const unitPrice = row.priceMode === 'perUnit' ? parseDecimal(row.price) : null;
  return {
    id: row.key,
    purchaseId,
    stallId,
    ingredientId: row.ingredientId,
    itemNameSnapshot: row.name.trim(),
    categorySnapshot: row.category,
    quantity: typeof quantity === 'number' ? quantity : 0,
    unit: row.unit,
    weightValue: hasPack ? (pack as number) : null,
    weightUnit: hasPack ? row.weightUnit : null,
    priceMode: row.priceMode,
    unitPrice: typeof unitPrice === 'number' ? unitPrice : null,
    subtotal: estimated ? backCalc!.subtotal : rowSubtotal(row),
    ...(estimated ? { quantityEstimated: true } : {}),
    note: row.note.trim(),
    sortOrder,
  };
}

/** 表單 → 要寫入資料庫的資料（請先通過 validatePurchaseForm） */
export function formToBundle(
  form: PurchaseFormState,
  existing: { purchaseId: string; createdAt: string } | null,
  now: string,
): PurchaseBundle {
  const purchaseId = existing?.purchaseId ?? newId();
  const stalls: Stall[] = [];
  const items: PurchaseItem[] = [];

  if (form.source === 'market') {
    form.stalls
      .filter((s) => !isBlankStall(s))
      .forEach((block, si) => {
        const rows = block.items.filter((r) => !isBlankRow(r));
        const totals = stallFormTotals(block);
        const paid = parseMoney(block.paidAmount);
        stalls.push({
          id: block.key,
          purchaseId,
          name: block.name.trim(),
          paidAmount: typeof paid === 'number' ? paid : null,
          totalAmount: totals.effectiveTotal,
          note: block.note.trim(),
          sortOrder: si,
        });
        const bc = stallBackCalc(block);
        rows.forEach((r, i) => items.push(rowToItem(r, purchaseId, block.key, i, bc)));
      });
  } else {
    form.items.filter((r) => !isBlankRow(r)).forEach((r, i) => items.push(rowToItem(r, purchaseId, null, i)));
  }

  const totalAmount =
    form.source === 'market'
      ? stalls.reduce((s, st) => s + st.totalAmount, 0)
      : items.reduce((s, it) => s + (it.subtotal ?? 0), 0);

  const purchase: Purchase = {
    id: purchaseId,
    date: form.date,
    source: form.source,
    note: form.note.trim(),
    totalAmount,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  return { purchase, stalls, items };
}

function numStr(n: number | null): string {
  return n === null ? '' : String(n);
}

function itemToRow(it: PurchaseItem): ItemFormRow {
  return {
    key: it.id,
    ingredientId: it.ingredientId,
    name: it.itemNameSnapshot,
    category: it.categorySnapshot,
    // 回推的數量、沒填的數量（存成 0）→ 表單保持空白
    quantity: it.quantityEstimated || it.quantity <= 0 ? '' : String(it.quantity),
    unit: it.unit,
    weightValue: numStr(it.weightValue),
    weightUnit: it.weightUnit ?? 'g',
    weightFromDefault: false,
    priceMode: it.priceMode,
    price: it.priceMode === 'perUnit' ? numStr(it.unitPrice) : numStr(it.subtotal),
    note: it.note,
  };
}

/** 資料庫資料 → 表單（編輯既有紀錄） */
export function bundleToForm(bundle: PurchaseBundle): PurchaseFormState {
  const { purchase, stalls, items } = bundle;
  const sorted = [...items].sort((a, b) => a.sortOrder - b.sortOrder);
  return {
    source: purchase.source,
    date: purchase.date,
    note: purchase.note,
    stalls: [...stalls]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((s) => ({
        key: s.id,
        name: s.name,
        paidAmount: numStr(s.paidAmount),
        note: s.note,
        items: sorted.filter((i) => i.stallId === s.id).map(itemToRow),
      })),
    items: purchase.source === 'costco' ? sorted.map(itemToRow) : [],
  };
}
