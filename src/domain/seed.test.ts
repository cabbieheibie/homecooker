import { describe, expect, it } from 'vitest';
import { SEED_INGREDIENTS } from './seed';
import { CATEGORIES } from './categories';

describe('預設食材資料（已定案）', () => {
  it('包含規格書 3.1 的 57 項＋使用者新增 4 項＝61 項', () => {
    expect(SEED_INGREDIENTS).toHaveLength(61);
  });
  it('同分類內名稱不重複', () => {
    const keys = SEED_INGREDIENTS.map((s) => `${s.category}/${s.name}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('分類都存在', () => {
    const ids = new Set(CATEGORIES.map((c) => c.id));
    for (const s of SEED_INGREDIENTS) expect(ids.has(s.category)).toBe(true);
  });
  it('蔬菜：菜市場預設台斤、每台斤單價', () => {
    for (const s of SEED_INGREDIENTS.filter((x) => x.category === 'vegetable')) {
      expect(s.defaultUnit).toBe('jin');
      expect(s.defaultPriceMode).toBe('perUnit');
    }
  });
  it('所有台斤購買的食材都預設每台斤單價；顆、包、盒則填這項金額', () => {
    for (const s of SEED_INGREDIENTS) expect(s.defaultPriceMode).toBe(s.defaultUnit === 'jin' ? 'perUnit' : 'lineTotal');
  });
  it('肉類：菜市場台斤＋單價計價；好市多公斤', () => {
    const meat = SEED_INGREDIENTS.filter((x) => x.category === 'meat');
    expect(meat).toHaveLength(7);
    for (const s of meat) {
      expect(s.defaultUnit).toBe('jin');
      expect(s.defaultPriceMode).toBe('perUnit');
      expect(s.costcoDefaultUnit).toBe('kg');
    }
  });
  it('菇類以包購買；金針菇預設 200 g', () => {
    for (const s of SEED_INGREDIENTS.filter((x) => x.category === 'mushroom')) expect(s.defaultUnit).toBe('包');
    expect(SEED_INGREDIENTS.find((s) => s.name === '金針菇')?.defaultPackSize).toEqual({ value: 200, unit: 'g' });
    expect(SEED_INGREDIENTS.find((s) => s.name === '鴻喜菇')?.defaultPackSize).toBeNull();
  });
  it('11 個分類', () => expect(CATEGORIES).toHaveLength(11));
  it.each(['高麗菜', '山茼蒿', '雪白菇', '牛五花', '鱈魚', '無糖豆漿', '雞蛋', '十穀米', '椪柑', '綜合堅果', '黑胡椒', '空心菜', '水耕空心菜', '茄子', '紫地瓜'])(
    '包含 %s',
    (name) => expect(SEED_INGREDIENTS.some((s) => s.name === name)).toBe(true),
  );
});
