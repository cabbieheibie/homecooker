import { describe, expect, it } from 'vitest';
import { convertWeight, formatQuantity, GRAMS_PER, ML_PER, toGrams, toMl, unitKind } from './units';

describe('換算常數', () => {
  it('1 台斤 = 600 g、1 公斤 = 1000 g', () => {
    expect(GRAMS_PER.jin).toBe(600);
    expect(GRAMS_PER.kg).toBe(1000);
    expect(GRAMS_PER.g).toBe(1);
  });
  it('1 L = 1000 ml', () => expect(ML_PER.L).toBe(1000));
});

describe('單位換算（驗收 #7）', () => {
  it('1 台斤 → 600 g；1 台斤 → 0.6 kg', () => {
    expect(toGrams(1, 'jin')).toBe(600);
    expect(convertWeight(1, 'jin', 'kg')).toBeCloseTo(0.6);
  });
  it('2 台斤 → 1.2 kg；500 g → 0.8333… 台斤（保留小數）', () => {
    expect(convertWeight(2, 'jin', 'kg')).toBeCloseTo(1.2);
    expect(convertWeight(500, 'g', 'jin')).toBeCloseTo(0.83333, 4);
  });
  it('1.8 L → 1800 ml', () => expect(toMl(1.8, 'L')).toBeCloseTo(1800));
  it("unitKind：'jin'→weight、'ml'→volume、'把'→count、自訂 '串'→count", () => {
    expect(unitKind('jin')).toBe('weight');
    expect(unitKind('ml')).toBe('volume');
    expect(unitKind('把')).toBe('count');
    expect(unitKind('串')).toBe('count');
  });
  it('formatQuantity(1.5, jin) → 「1.5 台斤」；(3, 把) → 「3 把」', () => {
    expect(formatQuantity(1.5, 'jin')).toBe('1.5 台斤');
    expect(formatQuantity(3, '把')).toBe('3 把');
    expect(formatQuantity(1 / 3, 'kg')).toBe('0.333 公斤');
  });
});
