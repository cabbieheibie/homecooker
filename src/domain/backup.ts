import { toTaiwanDate } from './date';
import type { Ingredient, Purchase, PurchaseItem, Setting, Stall } from './types';

/**
 * JSON 備份格式（規格十）
 *
 * - 草稿（drafts）不備份。
 * - 匯入前先完整驗證；任何錯誤都不寫入，現有資料不受影響。
 * - 版本比目前 App 新 → 拒絕（請先更新 App）；版本較舊 → 依版本升級格式後再匯入。
 */
export const BACKUP_APP_ID = 'home-cooking-tracker';

export interface BackupData {
  purchases: Purchase[];
  stalls: Stall[];
  purchaseItems: PurchaseItem[];
  ingredients: Ingredient[];
  settings: Setting[];
}

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  counts: { purchases: number; stalls: number; purchaseItems: number; ingredients: number };
  data: BackupData;
}

export type ImportMode = 'replace' | 'merge';

export type BackupCheck = { ok: true; file: BackupFile; summary: string } | { ok: false; reason: string };

export function makeBackupFile(data: BackupData, schemaVersion: number, appVersion: string, exportedAt: string): BackupFile {
  return {
    app: BACKUP_APP_ID,
    schemaVersion,
    appVersion,
    exportedAt,
    counts: {
      purchases: data.purchases.length,
      stalls: data.stalls.length,
      purchaseItems: data.purchaseItems.length,
      ingredients: data.ingredients.length,
    },
    data,
  };
}

// ───────────── 驗證 ─────────────

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNumOrNull = (v: unknown) => v === null || isNum(v);
const isStrOrNull = (v: unknown) => v === null || isStr(v);

type Check = (r: Record<string, unknown>) => boolean;
const RULES: Record<keyof Omit<BackupData, 'settings'>, { label: string; check: Check }> = {
  purchases: {
    label: '採買',
    check: (r) =>
      isStr(r.id) && isStr(r.date) && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && (r.source === 'market' || r.source === 'costco') && isNum(r.totalAmount) && isStr(r.createdAt) && isStr(r.updatedAt),
  },
  stalls: {
    label: '攤位',
    check: (r) => isStr(r.id) && isStr(r.purchaseId) && isStr(r.name) && isNumOrNull(r.paidAmount) && isNum(r.totalAmount),
  },
  purchaseItems: {
    label: '明細',
    check: (r) =>
      isStr(r.id) &&
      isStr(r.purchaseId) &&
      isStrOrNull(r.stallId) &&
      isStrOrNull(r.ingredientId) &&
      isStr(r.itemNameSnapshot) &&
      isStr(r.categorySnapshot) &&
      isNum(r.quantity) &&
      isStr(r.unit) &&
      isNumOrNull(r.subtotal) &&
      (r.priceMode === 'lineTotal' || r.priceMode === 'perUnit'),
  },
  ingredients: {
    label: '食材',
    check: (r) => isStr(r.id) && isStr(r.name) && isStr(r.category) && isStr(r.defaultUnit) && isStr(r.comparisonUnit) && typeof r.isActive === 'boolean',
  },
};

/** 解析並驗證檔案內容：格式、版本、必要欄位、關聯 */
export function parseBackup(text: string, currentSchemaVersion: number): BackupCheck {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: '檔案格式錯誤，不是家庭煮婦的備份檔（無法讀取 JSON）' };
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP_ID) return { ok: false, reason: '這不是家庭煮婦的備份檔' };
  if (!isNum(raw.schemaVersion)) return { ok: false, reason: '備份檔缺少版本資訊' };
  if (raw.schemaVersion > currentSchemaVersion) return { ok: false, reason: '這份備份來自較新版本的 App，請先更新 App 再匯入' };
  if (!isObj(raw.data)) return { ok: false, reason: '備份檔缺少資料內容' };
  const data = raw.data;

  for (const key of Object.keys(RULES) as (keyof typeof RULES)[]) {
    const list = data[key];
    if (!Array.isArray(list)) return { ok: false, reason: `備份檔缺少「${RULES[key].label}」資料` };
    const bad = list.findIndex((r) => !isObj(r) || !RULES[key].check(r));
    if (bad >= 0) return { ok: false, reason: `「${RULES[key].label}」第 ${bad + 1} 筆資料格式錯誤` };
    const ids = new Set(list.map((r) => (r as { id: string }).id));
    if (ids.size !== list.length) return { ok: false, reason: `「${RULES[key].label}」有重複的 ID` };
  }
  if (!Array.isArray(data.settings)) return { ok: false, reason: '備份檔缺少設定資料' };

  const d = data as unknown as BackupData;
  const purchaseIds = new Set(d.purchases.map((p) => p.id));
  const stallIds = new Set(d.stalls.map((s) => s.id));
  if (d.stalls.some((s) => !purchaseIds.has(s.purchaseId))) return { ok: false, reason: '有攤位找不到所屬的採買紀錄，檔案可能不完整' };
  if (d.purchaseItems.some((i) => !purchaseIds.has(i.purchaseId) || (i.stallId !== null && !stallIds.has(i.stallId)))) {
    return { ok: false, reason: '有明細找不到所屬的採買紀錄，檔案可能不完整' };
  }

  const file: BackupFile = {
    app: BACKUP_APP_ID,
    schemaVersion: raw.schemaVersion,
    appVersion: isStr(raw.appVersion) ? raw.appVersion : '',
    exportedAt: isStr(raw.exportedAt) ? raw.exportedAt : '',
    counts: { purchases: d.purchases.length, stalls: d.stalls.length, purchaseItems: d.purchaseItems.length, ingredients: d.ingredients.length },
    data: upgradeData(d, raw.schemaVersion),
  };
  const when = file.exportedAt && !Number.isNaN(Date.parse(file.exportedAt)) ? `，備份於 ${toTaiwanDate(new Date(file.exportedAt))}` : '';
  return { ok: true, file, summary: `${file.counts.purchases} 筆採買、${file.counts.ingredients} 項食材${when}` };
}

/** 舊版本格式升級（目前只有 v1，預留） */
function upgradeData(data: BackupData, _fromVersion: number): BackupData {
  return data;
}

// ───────────── 合併 ─────────────

export interface MergePlan {
  /** 要寫入（put）的資料 */
  put: BackupData;
  /** 要先刪除既有攤位與明細的採買 id（被較新的備份取代） */
  replacePurchaseIds: string[];
  inserted: number;
  updated: number;
  skipped: number;
}

/**
 * 合併規則
 * - 採買：同 id 保留 updatedAt 較新的那筆（攤位、明細跟著所屬採買整批取代）。
 * - 食材：同 id 保留較新；不同 id 但同分類同名 → 視為同一筆，明細改指向手機上既有的食材。
 * - 設定：保留目前手機上的，只補缺少的 key。
 */
export function planMerge(incoming: BackupFile, current: BackupData): MergePlan {
  const inc = incoming.data;
  const put: BackupData = { purchases: [], stalls: [], purchaseItems: [], ingredients: [], settings: [] };
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  // 食材
  const curIng = new Map(current.ingredients.map((i) => [i.id, i]));
  const curByName = new Map(current.ingredients.map((i) => [`${i.category}/${i.name}`, i]));
  const remap = new Map<string, string>();
  for (const ing of inc.ingredients) {
    const same = curIng.get(ing.id);
    if (same) {
      if (ing.updatedAt > same.updatedAt) {
        put.ingredients.push(ing);
        updated++;
      } else skipped++;
      continue;
    }
    const byName = curByName.get(`${ing.category}/${ing.name}`);
    if (byName) {
      remap.set(ing.id, byName.id);
      skipped++;
      continue;
    }
    put.ingredients.push(ing);
    inserted++;
  }

  // 採買
  const curP = new Map(current.purchases.map((p) => [p.id, p]));
  const replacePurchaseIds: string[] = [];
  for (const p of inc.purchases) {
    const same = curP.get(p.id);
    if (same && !(p.updatedAt > same.updatedAt)) {
      skipped++;
      continue;
    }
    if (same) {
      replacePurchaseIds.push(p.id);
      updated++;
    } else inserted++;
    put.purchases.push(p);
    put.stalls.push(...inc.stalls.filter((s) => s.purchaseId === p.id));
    put.purchaseItems.push(
      ...inc.purchaseItems
        .filter((i) => i.purchaseId === p.id)
        .map((i) => (i.ingredientId && remap.has(i.ingredientId) ? { ...i, ingredientId: remap.get(i.ingredientId)! } : i)),
    );
  }

  // 設定
  const curKeys = new Set(current.settings.map((s) => s.key));
  put.settings = inc.settings.filter((s) => !curKeys.has(s.key));

  return { put, replacePurchaseIds, inserted, updated, skipped };
}

/** 備份檔名：家庭煮婦備份_2026-12-12.json */
export function backupFileName(today: string): string {
  return `家庭煮婦備份_${today}.json`;
}
