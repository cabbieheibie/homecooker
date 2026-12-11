import { computeCostcoTotal, computeLineSubtotal, computeMarketTotal, computeStallTotals, defaultPackFor, parseDecimal, parseMoney, type StallTotals } from './money';
import { newId } from './id';
import { unitKind } from './units';
import type {
  CategoryId,
  Ingredient,
  ItemFormRow,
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
    quantity: '1',
    unit: source === 'market' ? defaultWeightUnit : '包',
    weightValue: '',
    weightUnit: 'g',
    weightFromDefault: false,
    priceMode: source === 'market' ? 'lineTotal' : 'perUnit',
    price: '',
    note: '',
  };
}

/** 從食材資料庫選取 → 帶入該通路的預設單位、價格填法、包裝規格 */
export function rowFromIngredient(ing: Ingredient, source: PurchaseSource, base?: ItemFormRow): ItemFormRow {
  const unit = source === 'market' ? ing.defaultUnit : ing.costcoDefaultUnit;
  const pack = defaultPackFor(unit, ing.defaultPackSize);
  return {
    key: base?.key ?? newId(),
    ingredientId: ing.id,
    name: ing.name,
    category: ing.category,
    quantity: base?.quantity || '1',
    unit,
    weightValue: pack ? String(pack.value) : '',
    weightUnit: pack ? pack.unit : 'g',
    weightFromDefault: pack !== null,
    priceMode: source === 'market' ? ing.defaultPriceMode : 'perUnit',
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
  return {
    ...row,
    key: base?.key ?? row.key,
    name: name.trim(),
    category,
    quantity: base?.quantity || '1',
    unit: source === 'costco' ? (category === 'meat' ? 'kg' : '包') : weighed ? defaultWeightUnit : '包',
    priceMode: source === 'costco' || category === 'meat' ? 'perUnit' : 'lineTotal',
    price: base?.price ?? '',
    note: base?.note ?? '',
  };
}

/** 改購買單位：自動規格只在仍是預設時更新；手動填過的規格保留 */
export function changeRowUnit(row: ItemFormRow, unit: PurchaseUnit, ing: Ingredient | undefined): ItemFormRow {
  const next = { ...row, unit };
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

export function stallFormTotals(block: StallFormBlock): StallTotals {
  const rows = block.items.filter((r) => !isBlankRow(r));
  const paid = parseMoney(block.paidAmount);
  return computeStallTotals(
    rows.map(rowSubtotal),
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

export function rowToItem(row: ItemFormRow, purchaseId: string, stallId: string | null, sortOrder: number): PurchaseItem {
  const quantity = parseDecimal(row.quantity);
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
    subtotal: rowSubtotal(row),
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
        rows.forEach((r, i) => items.push(rowToItem(r, purchaseId, block.key, i)));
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
    quantity: String(it.quantity),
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
