/** 日期工具：所有日期統一以台灣時區（Asia/Taipei, UTC+8）處理 */

export const TZ = 'Asia/Taipei';

const dateFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 取得某時刻在台灣的日期字串 YYYY-MM-DD */
export function toTaiwanDate(at: Date = new Date()): string {
  return dateFmt.format(at);
}

/** 今天（台灣時區） */
export function todayTW(): string {
  return toTaiwanDate(new Date());
}

/** 本月（台灣時區）YYYY-MM */
export function currentMonthTW(): string {
  return todayTW().slice(0, 7);
}

/** YYYY-MM 加減月份 */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const idx = y * 12 + (m - 1) + delta;
  const ny = Math.floor(idx / 12);
  const nm = (idx % 12) + 1;
  return `${ny}-${String(nm).padStart(2, '0')}`;
}

export function isValidDateString(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** 「2026年12月」 */
export function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-');
  return `${y}年${Number(m)}月`;
}

/** ISO 時間戳記（存 createdAt/updatedAt 用） */
export function nowIso(): string {
  return new Date().toISOString();
}
