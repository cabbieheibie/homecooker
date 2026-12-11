import { isVolumeUnit, isWeightUnit, toGrams, toMl, unitKind, unitLabel, GRAMS_PER } from './units';
import type { ComparisonUnit, PurchaseItem } from './types';

/**
 * 單價計算（規格 4.4、六）
 *
 * 規則
 * 1. 只有「個別價格明確」的明細才能算單價（subtotal 為 null → 不納入）。
 * 2. 重量類可互換：元/100g、元/kg、元/台斤。容量類：元/100ml、元/L。數量類：元/顆、元/把…
 * 3. 不同類型不互比：「每把」不會和「每公斤」放在一起比較。
 * 4. 購買單位是重量/容量（1.5 台斤、2 公斤）→ 總量＝數量，直接算。
 * 5. 購買單位是包/把/顆… → 有包裝規格時總量＝數量 × 規格，同時得到重量單價與數量單價；
 *    沒有規格 → 只有數量單價（元/把）。
 *    例：金針菇 2 包 × 200 g、50 元 → 12.5 元/100g、25 元/包；雞蛋 1 盒 × 30 顆、239 元 → 7.97 元/顆。
 * 6. 單價一律用小計（實際花費）÷ 總量，perUnit 與 lineTotal 算法相同。
 */

export interface WeightPrices {
  per100g: number;
  perKg: number;
  perJin: number;
}
export interface VolumePrices {
  per100ml: number;
  perL: number;
}
export interface CountPrice {
  unit: string;
  price: number;
}

/** 一筆明細可能同時有重量單價與數量單價（例如「1 把、0.5 台斤、30 元」） */
export interface ItemPriceResult {
  itemId: string;
  weight?: WeightPrices;
  volume?: VolumePrices;
  counts: CountPrice[];
}

function fromGrams(amount: number, grams: number): WeightPrices {
  const perG = amount / grams;
  return { per100g: perG * 100, perKg: perG * GRAMS_PER.kg, perJin: perG * GRAMS_PER.jin };
}
function fromMl(amount: number, ml: number): VolumePrices {
  const perMl = amount / ml;
  return { per100ml: perMl * 100, perL: perMl * 1000 };
}

/**
 * 計算一筆明細的單價；無法計算（無個別價格、數量為 0…）回傳 null。
 * 單價保留完整小數精度，顯示時才四捨五入。
 */
export function computeItemPrices(item: Pick<PurchaseItem, 'id' | 'quantity' | 'unit' | 'weightValue' | 'weightUnit' | 'subtotal'>): ItemPriceResult | null {
  const { subtotal: amount, quantity: q, unit } = item;
  if (amount === null || !(q > 0)) return null;
  const r: ItemPriceResult = { itemId: item.id, counts: [] };

  if (isWeightUnit(unit)) {
    r.weight = fromGrams(amount, toGrams(q, unit));
    return r;
  }
  if (isVolumeUnit(unit)) {
    r.volume = fromMl(amount, toMl(q, unit));
    return r;
  }
  // 數量單位
  r.counts.push({ unit, price: amount / q });
  const pack = item.weightValue;
  const pu = item.weightUnit;
  if (pack !== null && pack > 0 && pu) {
    const total = q * pack;
    if (isWeightUnit(pu)) r.weight = fromGrams(amount, toGrams(total, pu));
    else if (isVolumeUnit(pu)) r.volume = fromMl(amount, toMl(total, pu));
    else if (pu !== unit) r.counts.push({ unit: pu, price: amount / total });
  }
  return r;
}

/** 依比較基準取出數值（取不到回傳 null，不硬湊） */
export function pickComparisonPrice(prices: ItemPriceResult, basis: ComparisonUnit): number | null {
  switch (basis) {
    case 'per100g':
      return prices.weight?.per100g ?? null;
    case 'perKg':
      return prices.weight?.perKg ?? null;
    case 'perJin':
      return prices.weight?.perJin ?? null;
    case 'per100ml':
      return prices.volume?.per100ml ?? null;
    case 'perL':
      return prices.volume?.perL ?? null;
    default: {
      const u = basis.slice(4);
      return prices.counts.find((c) => c.unit === u)?.price ?? null;
    }
  }
}

/** 比較基準的顯示名稱：「元／台斤」「元／顆」 */
export function comparisonLabel(basis: ComparisonUnit): string {
  const map: Record<string, string> = {
    per100g: '元／100g',
    perKg: '元／公斤',
    perJin: '元／台斤',
    per100ml: '元／100ml',
    perL: '元／L',
  };
  return map[basis] ?? `元／${basis.slice(4)}`;
}

/** 同類型可互換的基準（詳細頁切換用） */
export function siblingBases(basis: ComparisonUnit): ComparisonUnit[] {
  if (basis === 'per100g' || basis === 'perKg' || basis === 'perJin') return ['perJin', 'per100g', 'perKg'];
  if (basis === 'per100ml' || basis === 'perL') return ['perL', 'per100ml'];
  return [basis];
}

/** 依購買單位建議比較基準 */
export function suggestComparison(unit: string, packUnit?: string | null): ComparisonUnit {
  const k = unitKind(unit);
  if (k === 'weight') return 'perJin';
  if (k === 'volume') return 'perL';
  if (packUnit && isWeightUnit(packUnit)) return 'per100g';
  if (packUnit && isVolumeUnit(packUnit)) return 'perL';
  return `per:${packUnit || unit}`;
}

/** 顯示用單價：小於 100 元顯示 1 位小數，其餘整數 */
export function formatUnitPrice(value: number): string {
  return value < 100 ? value.toFixed(1) : Math.round(value).toLocaleString('en-US');
}

/**
 * 一筆明細的單價摘要（表單、明細頁用），最多 3 個。
 * 菜市場重量以台斤為主；好市多以公斤為主（標籤都是每公斤）。
 */
export function priceSummary(prices: ItemPriceResult | null, source: 'market' | 'costco' = 'market'): string[] {
  if (!prices) return [];
  const out: string[] = [];
  if (prices.weight) {
    // 菜市場只看「元／台斤」；好市多標籤是每公斤，另附每 100g 方便比較
    if (source === 'costco') out.push(`${formatUnitPrice(prices.weight.perKg)} 元／公斤`, `${formatUnitPrice(prices.weight.per100g)} 元／100g`);
    else out.push(`${formatUnitPrice(prices.weight.perJin)} 元／台斤`);
  }
  if (prices.volume) out.push(`${formatUnitPrice(prices.volume.perL)} 元／L`, ...(source === 'costco' ? [`${formatUnitPrice(prices.volume.per100ml)} 元／100ml`] : []));
  for (const c of prices.counts) out.push(`${formatUnitPrice(c.price)} 元／${unitLabel(c.unit)}`);
  return out.slice(0, 3);
}
