import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../domain/categories';
import { SEED_INGREDIENTS } from '../../domain/seed';
import { UNIT_LABEL } from '../../domain/units';
import type { ComparisonUnit, MeasureUnit, PurchaseUnit } from '../../domain/types';
import { Bullets, Card, PageHeader, Slot, Stack } from '../../components/ui';
import { routes } from '../../app/routes';

// 框架審閱用的顯示文字（正式版由 units.ts / pricing.ts 提供）
const unitText = (u: PurchaseUnit) => UNIT_LABEL[u as MeasureUnit] ?? u;
const basisText: Record<string, string> = {
  perJin: '元／台斤',
  per100g: '元／100g',
  perKg: '元／kg',
  per100ml: '元／100ml',
  perL: '元／L',
};
const compText = (c: ComparisonUnit) => basisText[c] ?? `元／${c.replace('per:', '')}`;

export function IngredientsPage() {
  return (
    <>
      <PageHeader
        title="食材管理"
        back={routes.settings}
        right={
          <Link to={routes.newIngredient} className="rounded-full bg-leaf px-3 py-1.5 text-sm text-white">
            ＋ 新增
          </Link>
        }
      />
      <Stack>
        <Slot title="搜尋＋分類標籤＋顯示停用" phase="Phase 3">
          <Bullets items={['每列：名稱、預設單位、比較基準、☆ 常買、停用開關；點選 → 編輯']} />
        </Slot>
        <p className="px-5 text-xs text-muted">
          以下是 Phase 3 第一次開啟時會寫入的預設食材（共 {SEED_INGREDIENTS.length} 項），「元／台斤」表示填單價、自動算總額；其他填這項金額。
        </p>
        {CATEGORIES.map((c) => {
          const list = SEED_INGREDIENTS.filter((s) => s.category === c.id);
          return (
            <Card key={c.id} className="!p-3">
              <h2 className="mb-1.5 text-sm font-semibold">
                {c.emoji} {c.label} <span className="font-normal text-muted">（{list.length}）</span>
              </h2>
              {list.length === 0 ? (
                <p className="text-xs text-muted">預設無項目，可用「＋ 新增」自訂</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-muted">
                      <th className="py-1 font-normal">名稱</th>
                      <th className="py-1 font-normal">菜市場</th>
                      <th className="py-1 font-normal">好市多</th>
                      <th className="py-1 font-normal">比較</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((s) => (
                      <tr key={s.name} className="border-t border-line">
                        <td className="py-1.5">{s.name}</td>
                        <td className="py-1.5">
                          {s.defaultPriceMode === 'perUnit' ? `元／${unitText(s.defaultUnit)}` : unitText(s.defaultUnit)}
                          {s.defaultPackSize && (
                            <span className="text-muted">（{s.defaultPackSize.value}
                              {unitText(s.defaultPackSize.unit)}）</span>
                          )}
                        </td>
                        <td className="py-1.5">
                          {s.category === 'meat' ? `元／${unitText(s.costcoDefaultUnit)}` : unitText(s.costcoDefaultUnit)}
                        </td>
                        <td className="py-1.5">{compText(s.comparisonUnit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="mt-1.5 text-[11px] text-muted">＋ 自訂{c.label}</p>
            </Card>
          );
        })}
      </Stack>
    </>
  );
}
