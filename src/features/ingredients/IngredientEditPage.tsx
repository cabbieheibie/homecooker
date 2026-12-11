import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db } from '../../db/db';
import { defaultsForCategory, saveIngredient, setIngredientActive, type IngredientInput } from '../../db/ingredientRepo';
import { CATEGORIES } from '../../domain/categories';
import { comparisonLabel, suggestComparison } from '../../domain/pricing';
import { parseDecimal } from '../../domain/money';
import { unitKind, unitLabel } from '../../domain/units';
import { FormValidationError } from '../../domain/validation';
import { PageHeader } from '../../components/ui';
import { FieldError, inputBase, Label, NumberInput, TextInput } from '../../components/inputs';
import { UnitSelector } from '../../components/UnitSelector';
import { SegmentedControl } from '../../components/SegmentedControl';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { showToast } from '../../components/Toast';
import { routes } from '../../app/routes';
import type { CategoryId, ComparisonUnit, Ingredient, PriceMode, PurchaseUnit } from '../../domain/types';

interface FormState {
  name: string;
  category: CategoryId;
  defaultUnit: PurchaseUnit;
  defaultPriceMode: PriceMode;
  costcoDefaultUnit: PurchaseUnit;
  packValue: string;
  packUnit: PurchaseUnit;
  comparisonUnit: ComparisonUnit;
  isFavorite: boolean;
  note: string;
}

function toForm(i: Ingredient): FormState {
  return {
    name: i.name,
    category: i.category,
    defaultUnit: i.defaultUnit,
    defaultPriceMode: i.defaultPriceMode,
    costcoDefaultUnit: i.costcoDefaultUnit,
    packValue: i.defaultPackSize ? String(i.defaultPackSize.value) : '',
    packUnit: i.defaultPackSize?.unit ?? 'g',
    comparisonUnit: i.comparisonUnit,
    isFavorite: i.isFavorite,
    note: i.note,
  };
}

function newForm(category: CategoryId): FormState {
  const d = defaultsForCategory(category);
  return { name: '', category, ...d, packValue: '', packUnit: 'g', isFavorite: false, note: '' };
}

export function IngredientEditPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [orig, setOrig] = useState<Ingredient | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOff, setConfirmOff] = useState(false);

  useEffect(() => {
    void (async () => {
      if (id) {
        const i = await db.ingredients.get(id);
        if (i) {
          setOrig(i);
          setForm(toForm(i));
        }
      } else {
        const c = params.get('category') as CategoryId | null;
        setForm(newForm(c && CATEGORIES.some((x) => x.id === c) ? c : 'vegetable'));
      }
    })();
  }, [id, params]);

  if (!form) return <PageHeader title={id ? '編輯食材' : '新增食材'} back={routes.ingredients} />;

  const set = (patch: Partial<FormState>) => setForm({ ...form, ...patch });
  const pack = parseDecimal(form.packValue);
  const packValid = typeof pack === 'number' && pack > 0;
  const compOptions = Array.from(
    new Set<ComparisonUnit>([
      'perJin',
      'per100g',
      'perKg',
      'per100ml',
      'perL',
      ...(unitKind(form.defaultUnit) === 'count' ? [`per:${form.defaultUnit}` as const] : []),
      ...(unitKind(form.costcoDefaultUnit) === 'count' ? [`per:${form.costcoDefaultUnit}` as const] : []),
      ...(packValid && unitKind(form.packUnit) === 'count' ? [`per:${form.packUnit}` as const] : []),
      form.comparisonUnit,
    ]),
  );

  const onSave = async () => {
    if (form.packValue && !packValid) {
      setErrors({ pack: '請輸入正確的數字' });
      return;
    }
    const input: IngredientInput = {
      id: orig?.id,
      name: form.name,
      category: form.category,
      defaultUnit: form.defaultUnit,
      defaultPriceMode: form.defaultPriceMode,
      costcoDefaultUnit: form.costcoDefaultUnit,
      defaultPackSize: packValid ? { value: pack as number, unit: form.packUnit } : null,
      comparisonUnit: form.comparisonUnit,
      isActive: orig?.isActive ?? true,
      isFavorite: form.isFavorite,
      note: form.note.trim(),
    };
    try {
      await saveIngredient(input);
      showToast(orig ? '已更新食材' : '已新增食材');
      nav(routes.ingredients, { replace: true });
    } catch (e) {
      if (e instanceof FormValidationError) setErrors(Object.fromEntries(e.errors.map((x) => [x.path, x.message])));
      else showToast(e instanceof Error ? e.message : '儲存失敗', 'error');
    }
  };

  return (
    <>
      <PageHeader title={orig ? '編輯食材' : '新增食材'} back={routes.ingredients} />
      <div className="mx-4 space-y-4 rounded-2xl border border-line bg-paper p-4">
        <TextInput label="名稱" value={form.name} error={errors.name} placeholder="例如 秋葵" onChange={(v) => set({ name: v })} />

        <div>
          <Label>分類</Label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => set(orig ? { category: c.id } : { ...newForm(c.id), name: form.name, isFavorite: form.isFavorite, note: form.note })}
                className={`rounded-full border px-2.5 py-1 text-xs ${form.category === c.id ? 'border-leaf bg-leaf text-white' : 'border-line bg-white'}`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </div>

        <fieldset className="space-y-2 rounded-xl bg-leaf-soft/50 p-3">
          <legend className="px-1 text-xs font-semibold text-leaf-dark">🥬 菜市場預設</legend>
          <div className="grid grid-cols-[auto_1fr] items-center gap-2">
            <span className="text-sm">單位</span>
            <UnitSelector value={form.defaultUnit} onChange={(u) => set({ defaultUnit: u })} />
          </div>
          <SegmentedControl
            size="sm"
            ariaLabel="菜市場價格填法"
            value={form.defaultPriceMode}
            onChange={(m) => set({ defaultPriceMode: m })}
            options={[
              { value: 'lineTotal', label: '填這項金額' },
              { value: 'perUnit', label: `填每${unitLabel(form.defaultUnit)}單價` },
            ]}
          />
        </fieldset>

        <fieldset className="space-y-2 rounded-xl bg-costco-soft/60 p-3">
          <legend className="px-1 text-xs font-semibold text-costco">🛒 好市多預設</legend>
          <div className="grid grid-cols-[auto_1fr] items-center gap-2">
            <span className="text-sm">單位</span>
            <UnitSelector value={form.costcoDefaultUnit} onChange={(u) => set({ costcoDefaultUnit: u })} />
          </div>
        </fieldset>

        <div>
          <Label>預設包裝規格（選填，單位是包／盒／瓶時自動帶入）</Label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <NumberInput aria-label="預設包裝規格" placeholder="例如 200" value={form.packValue} onChange={(v) => set({ packValue: v })} />
            <UnitSelector kind="pack" ariaLabel="預設規格單位" value={form.packUnit} className="w-[5.5rem]" onChange={(u) => set({ packUnit: u })} />
          </div>
          <FieldError message={errors.pack} />
        </div>

        <label className="block">
          <Label>價格追蹤比較基準</Label>
          <select
            className={`${inputBase} border-line`}
            value={form.comparisonUnit}
            onChange={(e) => set({ comparisonUnit: e.target.value as ComparisonUnit })}
          >
            {compOptions.map((c) => (
              <option key={c} value={c}>
                {comparisonLabel(c)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="mt-1 text-xs text-leaf-dark"
            onClick={() => set({ comparisonUnit: suggestComparison(form.defaultUnit, packValid ? form.packUnit : null) })}
          >
            依單位自動建議
          </button>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-leaf" checked={form.isFavorite} onChange={(e) => set({ isFavorite: e.target.checked })} />
          ⭐ 常買食材
        </label>

        <TextInput label="備註" placeholder="選填" value={form.note} onChange={(v) => set({ note: v })} />
      </div>

      <div className="mx-4 mt-4 space-y-2">
        <button type="button" className="h-12 w-full rounded-xl bg-leaf font-medium text-white" onClick={() => void onSave()}>
          儲存
        </button>
        {orig &&
          (orig.isActive ? (
            <button type="button" className="h-11 w-full rounded-xl bg-tomato-soft text-sm text-tomato" onClick={() => setConfirmOff(true)}>
              停用此食材
            </button>
          ) : (
            <button
              type="button"
              className="h-11 w-full rounded-xl bg-leaf-soft text-sm text-leaf-dark"
              onClick={async () => {
                await setIngredientActive(orig.id, true);
                showToast('已重新啟用');
                nav(routes.ingredients, { replace: true });
              }}
            >
              重新啟用
            </button>
          ))}
      </div>

      <ConfirmDialog
        open={confirmOff}
        title={`停用「${orig?.name ?? ''}」？`}
        message="停用後不會出現在記帳選單，但過去的採買紀錄與價格追蹤都會保留，隨時可以重新啟用。"
        confirmText="停用"
        danger
        onCancel={() => setConfirmOff(false)}
        onConfirm={async () => {
          setConfirmOff(false);
          if (orig) await setIngredientActive(orig.id, false);
          showToast('已停用');
          nav(routes.ingredients, { replace: true });
        }}
      />
    </>
  );
}
