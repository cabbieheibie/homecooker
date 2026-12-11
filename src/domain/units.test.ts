import { describe, expect, it } from 'vitest';
import { GRAMS_PER, ML_PER } from './units';

describe('換算常數（已定案）', () => {
  it('1 台斤 = 600 g、1 公斤 = 1000 g', () => {
    expect(GRAMS_PER.jin).toBe(600);
    expect(GRAMS_PER.kg).toBe(1000);
    expect(GRAMS_PER.g).toBe(1);
  });
  it('1 L = 1000 ml', () => expect(ML_PER.L).toBe(1000));
});

/** 驗收 #7 — Phase 3 實作 */
describe('單位換算', () => {
  it.todo('1 台斤 → 600 g；1 台斤 → 0.6 kg');
  it.todo('2 台斤 → 1.2 kg；500 g → 0.8333… 台斤（保留小數）');
  it.todo('1.8 L → 1800 ml');
  it.todo("unitKind：'jin'→weight、'ml'→volume、'把'→count、自訂 '串'→count");
  it.todo('formatQuantity(1.5, jin) → 「1.5 台斤」；(3, 把) → 「3 把」');
});
