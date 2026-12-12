import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { filterIngredients, listIngredients } from '../db/ingredientRepo';
import { recentIngredientIds } from '../db/purchaseRepo';
import { CATEGORIES } from '../domain/categories';
import type { CategoryId, Ingredient } from '../domain/types';

/** 選取結果：資料庫中的食材，或直接輸入的新名稱 */
export type PickResult =
  | { kind: 'ingredient'; ingredient: Ingredient }
  | { kind: 'custom'; name: string; category: CategoryId; addToDb: boolean };

/** 食材選擇器（全螢幕）：搜尋、最近購買、分類瀏覽、直接輸入新名稱 */
export interface IngredientPickerProps {
  open: boolean;
  onPick: (r: PickResult) => void;
  onClose: () => void;
}

export function IngredientPicker({ open, onPick, onClose }: IngredientPickerProps) {
  const [keyword, setKeyword] = useState('');
  const [newCat, setNewCat] = useState<CategoryId>('vegetable');
  const [addToDb, setAddToDb] = useState(true);
  const all = useLiveQuery(() => listIngredients(), []);
  const recentIds = useLiveQuery(() => recentIngredientIds(12), []);

  useEffect(() => {
    if (open) setKeyword('');
  }, [open]);

  const byId = useMemo(() => new Map((all ?? []).map((i) => [i.id, i])), [all]);
  const results = useMemo(() => filterIngredients(all ?? [], keyword, 30), [all, keyword]);
  const recent = (recentIds ?? []).map((id) => byId.get(id)).filter((i): i is Ingredient => !!i);
  const favorites = (all ?? []).filter((i) => i.isFavorite);
  const k = keyword.trim();
  const exact = results.some((r) => r.name === k);

  if (!open) return null;

  const pick = (ingredient: Ingredient) => onPick({ kind: 'ingredient', ingredient });

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-cream" role="dialog" aria-modal="true" aria-label="選擇食材">
      <div className="pt-safe border-b border-line bg-paper">
        <div className="flex items-center gap-2 px-4 py-3">
          <input
            autoFocus
            type="search"
            enterKeyHint="search"
            placeholder="搜尋或輸入食材名稱"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-base outline-none focus:border-leaf"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="button" className="px-1 text-sm text-leaf-dark" onClick={onClose}>
            取消
          </button>
        </div>
      </div>

      <div className="pb-safe flex-1 overflow-y-auto px-4 py-3">
        {k ? (
          <>
            {results.length > 0 && (
              <ul className="overflow-hidden rounded-2xl border border-line bg-paper">
                {results.map((i) => (
                  <li key={i.id} className="border-b border-line last:border-0">
                    <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-left active:bg-line" onClick={() => pick(i)}>
                      <span>{i.name}</span>
                      <span className="text-xs text-muted">{CATEGORIES.find((c) => c.id === i.category)?.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!exact && (
              <div className="mt-3 rounded-2xl border border-dashed border-leaf/50 bg-paper p-4">
                <p className="text-sm">
                  新食材「<b>{k}</b>」的分類：
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setNewCat(c.id)}
                      className={`rounded-full border px-2.5 py-1 text-xs ${newCat === c.id ? 'border-leaf bg-leaf text-white' : 'border-line bg-white'}`}
                    >
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" className="h-5 w-5 accent-leaf" checked={addToDb} onChange={(e) => setAddToDb(e.target.checked)} />
                  同時加入食材資料庫
                </label>
                <button
                  type="button"
                  className="mt-3 h-11 w-full rounded-xl bg-leaf text-sm font-medium text-white"
                  onClick={() => onPick({ kind: 'custom', name: k, category: newCat, addToDb })}
                >
                  使用「{k}」
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="mb-3 rounded-xl bg-leaf-soft px-3 py-2 text-xs text-leaf-dark" data-testid="picker-add-hint">
              💡 找不到食材？直接在上方輸入名稱，就能新增並加入食材庫（下次直接選）
            </p>
            {favorites.length > 0 && <ChipSection title="⭐ 常買" items={favorites} onPick={pick} />}
            {recent.length > 0 && <ChipSection title="🕘 最近購買" items={recent} onPick={pick} />}
            {CATEGORIES.map((c) => {
              const items = (all ?? []).filter((i) => i.category === c.id);
              return items.length ? <ChipSection key={c.id} title={`${c.emoji} ${c.label}`} items={items} onPick={pick} /> : null;
            })}
            {all && all.length === 0 && <p className="text-sm text-muted">食材資料庫是空的，直接在上方輸入名稱即可。</p>}
          </>
        )}
      </div>
    </div>
  );
}

function ChipSection({ title, items, onPick }: { title: string; items: Ingredient[]; onPick: (i: Ingredient) => void }) {
  return (
    <section className="mb-4">
      <h3 className="mb-1.5 text-xs font-semibold text-muted">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <button
            key={i.id}
            type="button"
            className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm active:bg-leaf-soft"
            onClick={() => onPick(i)}
          >
            {i.name}
          </button>
        ))}
      </div>
    </section>
  );
}
