import { afterEach, describe, expect, it } from 'vitest';
import { HomeCookingDB, initDatabase, SETTING_KEYS } from './db';
import { newId } from '../domain/id';
import { nowIso } from '../domain/date';

const opened: HomeCookingDB[] = [];
function openDb(name: string) {
  const d = new HomeCookingDB(name);
  opened.push(d);
  return d;
}
afterEach(async () => {
  for (const d of opened.splice(0)) {
    d.close();
    await d.delete();
  }
});

describe('IndexedDB 資料庫', () => {
  it('初始化寫入預設重量單位：台斤', async () => {
    const d = openDb('t-init');
    await initDatabase(d);
    expect((await d.settings.get(SETTING_KEYS.defaultWeightUnit))?.value).toBe('jin');
  });

  it('不覆蓋使用者已修改的設定', async () => {
    const d = openDb('t-keep');
    await d.settings.put({ key: SETTING_KEYS.defaultWeightUnit, value: 'g' });
    await initDatabase(d);
    expect((await d.settings.get(SETTING_KEYS.defaultWeightUnit))?.value).toBe('g');
  });

  it('關閉後重新開啟，資料仍然存在（驗收 #13 的資料層）', async () => {
    const name = 't-persist';
    const d1 = new HomeCookingDB(name);
    const id = newId();
    await d1.purchases.add({
      id,
      date: '2026-12-12',
      source: 'market',
      note: '',
      totalAmount: 300,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    d1.close();

    const d2 = openDb(name);
    const p = await d2.purchases.get(id);
    expect(p?.totalAmount).toBe(300);
  });

  it('可依日期區間查詢', async () => {
    const d = openDb('t-range');
    const mk = (date: string) => ({
      id: newId(),
      date,
      source: 'costco' as const,
      note: '',
      totalAmount: 1,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    await d.purchases.bulkAdd([mk('2026-11-30'), mk('2026-12-01'), mk('2026-12-31'), mk('2027-01-01')]);
    const dec = await d.purchases.where('date').between('2026-12-01', '2026-12-31', true, true).count();
    expect(dec).toBe(2);
  });
});

describe('newId', () => {
  it('產生不重複的 UUID', () => {
    const ids = new Set(Array.from({ length: 1000 }, newId));
    expect(ids.size).toBe(1000);
    expect([...ids][0]).toMatch(/^[0-9a-f-]{36}$/);
  });
});
