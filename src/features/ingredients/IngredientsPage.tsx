import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { listIngredients, toggleFavorite } from '../../db/ingredientRepo';
import { CATEGORIES } from '../../domain/categories';
import { comparisonLabel } from '../../domain/pricing';
import { unitLabel } from '../../domain/units';
import { PageHeader } from '../../components/ui';
import { inputBase } from '../../components/inputs';
import { routes } from '../../app/routes';
import type { CategoryId, Ingredient } from '../../domain/types';

export function IngredientsPage() {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<CategoryId | 'fav' | ''>('');
  const [showInactive, setShowInactive] = useState(false);
  const all = useLiveQuery(() => listIngredients({ includeInactive: true }), []);

  const k = keyword.trim();
  const list = (all ?? []).filter(
    (i) =>
      (showInactive || i.isActive) &&
      (!k || i.name.includes(k)) &&
      (category === '' || (category === 'fav' ? i.isFavorite : i.category === category)),
  );
  const inactiveCount = (all ?? []).filter((i) => !i.isActive).length;

  return (
    <>
      <PageHeader
        title="食材管理"
        subtitle={all ? `${all.filter((i) => i.isActive).length} 項使用中` : undefined}
        back={routes.settings}
        right={
          <Link to={`${routes.newIngredient}${category && category !== 'fav' ? `?category=${category}` : ''}`} className="rounded-full bg-leaf px-3 py-1.5 text-sm text-white">
            ＋ 新增
          </Link>
        }
      />
      <section className="mx-4 space-y-2">
        <input
          type="search"
          placeholder="🔍 搜尋食材"
          aria-label="搜尋食材"
          className={`${inputBase} border-line`}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
          <Chip active={category === ''} onClick={() => setCategory('')}>
            全部
          </Chip>
          <Chip active={category === 'fav'} onClick={() => setCategory('fav')}>
            ⭐ 常買
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
              {c.emoji} {c.label}
            </Chip>
          ))}
        </div>
        {inactiveCount > 0 && (
          <label className="flex items-center gap-2 px-1 text-sm text-muted">
            <input type="checkbox" className="h-4 w-4 accent-leaf" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            顯示已停用（{inactiveCount}）
          </label>
        )}
      </section>

      <ul className="mx-4 mt-2 overflow-hidden rounded-2xl border border-line bg-paper">
        {list.map((i) => (
          <IngredientRow key={i.id} ing={i} />
        ))}
        {all && list.length === 0 && <li className="p-6 text-center text-sm text-muted">沒有符合的食材</li>}
      </ul>
      <p className="mt-3 px-5 text-xs text-muted">點 ☆ 設為常買食材，記帳時會排在最上面。</p>
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${active ? 'border-leaf bg-leaf text-white' : 'border-line bg-paper'}`}
    >
      {children}
    </button>
  );
}

function unitText(i: Ingredient) {
  const m = i.defaultPriceMode === 'perUnit' ? `元／${unitLabel(i.defaultUnit)}` : unitLabel(i.defaultUnit);
  const pack = i.defaultPackSize ? `（${i.defaultPackSize.value}${unitLabel(i.defaultPackSize.unit)}）` : '';
  return `菜市場 ${m}${pack}・好市多 ${unitLabel(i.costcoDefaultUnit)}・比較 ${comparisonLabel(i.comparisonUnit)}`;
}

function IngredientRow({ ing }: { ing: Ingredient }) {
  return (
    <li className={`flex items-center border-b border-line last:border-0 ${ing.isActive ? '' : 'opacity-50'}`}>
      <button
        type="button"
        aria-label={ing.isFavorite ? `取消常買 ${ing.name}` : `設為常買 ${ing.name}`}
        className={`px-3 py-3 text-lg ${ing.isFavorite ? 'text-amber-500' : 'text-muted/50'}`}
        onClick={() => void toggleFavorite(ing.id)}
      >
        {ing.isFavorite ? '★' : '☆'}
      </button>
      <Link to={routes.editIngredient(ing.id)} className="flex min-w-0 flex-1 items-center justify-between py-2.5 pr-4">
        <div className="min-w-0">
          <p className="text-sm">
            {ing.name}
            {!ing.isActive && <span className="ml-1.5 text-xs text-muted">已停用</span>}
          </p>
          <p className="truncate text-[11px] text-muted">{unitText(ing)}</p>
        </div>
        <span className="ml-2 text-muted">›</span>
      </Link>
    </li>
  );
}
