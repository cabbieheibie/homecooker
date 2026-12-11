import { describe, expect, it } from 'vitest';
import { SEED_INGREDIENTS } from './seed';
import { CATEGORIES } from './categories';

describe('預設食材資料（已定案）', () => {
  it('包含規格書 3.1 的全部 57 項', () => {
    expect(SEED_INGREDIENTS).toHaveLength(57);
  });
  it('同分類內名稱不重複', () => {
    const keys = SEED_INGREDIENTS.map((s) => `${s.category}/${s.name}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('分類都存在', () => {
    const ids = new Set(CATEGORIES.map((c) => c.id));
    for (const s of SEED_INGREDIENTS) expect(ids.has(s.category)).toBe(true);
  });
  it('11 個分類', () => expect(CATEGORIES).toHaveLength(11));
  it.each(['高麗菜', '山茼蒿', '雪白菇', '牛五花', '鱈魚', '無糖豆漿', '雞蛋', '十穀米', '椪柑', '綜合堅果', '黑胡椒'])(
    '包含 %s',
    (name) => expect(SEED_INGREDIENTS.some((s) => s.name === name)).toBe(true),
  );
});
