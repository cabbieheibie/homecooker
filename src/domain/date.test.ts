import { describe, expect, it } from 'vitest';
import { addMonths, formatMonthLabel, isValidDateString, toTaiwanDate } from './date';

describe('台灣時區日期', () => {
  it('UTC 16:00 已經是台灣隔天', () => {
    expect(toTaiwanDate(new Date('2026-12-11T16:00:00Z'))).toBe('2026-12-12');
  });
  it('UTC 15:59 仍是台灣當天', () => {
    expect(toTaiwanDate(new Date('2026-12-11T15:59:59Z'))).toBe('2026-12-11');
  });
  it('跨年', () => {
    expect(toTaiwanDate(new Date('2026-12-31T16:30:00Z'))).toBe('2027-01-01');
  });
});

describe('月份加減', () => {
  it.each([
    ['2026-12', 1, '2027-01'],
    ['2026-01', -1, '2025-12'],
    ['2026-05', 0, '2026-05'],
    ['2026-03', -14, '2025-01'],
  ])('%s %+d → %s', (m, d, out) => {
    expect(addMonths(m, d)).toBe(out);
  });
});

describe('日期驗證', () => {
  it('合法日期', () => expect(isValidDateString('2028-02-29')).toBe(true));
  it('不存在的日期', () => expect(isValidDateString('2026-02-29')).toBe(false));
  it('格式錯誤', () => expect(isValidDateString('2026/12/01')).toBe(false));
});

it('月份標籤', () => expect(formatMonthLabel('2026-03')).toBe('2026年3月'));
