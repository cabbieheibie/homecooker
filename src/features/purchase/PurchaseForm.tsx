import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePurchaseForm } from './usePurchaseForm';
import { PageHeader } from '../../components/ui';
import { FieldError, inputBase, MoneyInput, NumberInput, TextInput } from '../../components/inputs';
import { UnitSelector } from '../../components/UnitSelector';
import { SegmentedControl } from '../../components/SegmentedControl';
import { IngredientPicker, type PickResult } from '../../components/IngredientPicker';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { showToast } from '../../components/Toast';
import { addIngredientQuick } from '../../db/ingredientRepo';
import {
  changeRowUnit,
  rowToItem,
  rowDerivedQuantity,
  stallBackCalc,
  backCalcBlocker,
  defaultQuantity,
  type BackCalc,
  emptyStall,
  formTotal,
  rowFromCustom,
  rowFromIngredient,
  rowSubtotal,
  stallFormTotals,
} from '../../domain/formMapping';
import { formatMoney } from '../../domain/money';
import { computeItemPrices, priceSummary } from '../../domain/pricing';
import { formatNumber, unitKind, unitLabel } from '../../domain/units';
import { routes } from '../../app/routes';
import type { Ingredient, ItemFormRow, PurchaseSource, StallFormBlock } from '../../domain/types';

type Errors = Record<string, string>;
/** 正在幫哪一列選食材；rowKey null＝新增一列 */
type PickTarget = { stallKey: string | null; rowKey: string | null };

export function PurchaseForm({ source, purchaseId }: { source: PurchaseSource; purchaseId: string | null }) {
  const nav = useNavigate();
  const pf = usePurchaseForm(source, purchaseId);
  const { form, update, errors } = pf;
  const [pick, setPick] = useState<PickTarget | null>(null);
  const [confirmDelStall, setConfirmDelStall] = useState<string | null>(null);

  const isMarket = source === 'market';
  const title = purchaseId ? `編輯${isMarket ? '菜市場' : '好市多'}採買` : isMarket ? '🥬 菜市場' : '🛒 好市多';
  const back = purchaseId ? routes.purchase(purchaseId) : routes.newPurchase;

  if (pf.notFound) {
    return (
      <>
        <PageHeader title="找不到紀錄" back={routes.history} />
        <p className="px-5 text-sm text-muted">這筆採買紀錄已被刪除。</p>
      </>
    );
  }
  if (!form) return <PageHeader title={title} back={back} />;

  // ── 列的增刪改 ──
  const mapRows = (stallKey: string | null, fn: (rows: ItemFormRow[]) => ItemFormRow[]) =>
    update((f) =>
      stallKey === null
        ? { ...f, items: fn(f.items) }
        : { ...f, stalls: f.stalls.map((s) => (s.key === stallKey ? { ...s, items: fn(s.items) } : s)) },
    );
  const setRow = (stallKey: string | null, row: ItemFormRow) =>
    mapRows(stallKey, (rows) => rows.map((r) => (r.key === row.key ? row : r)));
  const removeRow = (stallKey: string | null, key: string) => mapRows(stallKey, (rows) => rows.filter((r) => r.key !== key));
  const setStall = (s: StallFormBlock) => update((f) => ({ ...f, stalls: f.stalls.map((x) => (x.key === s.key ? s : x)) }));

  const onPicked = async (r: PickResult) => {
    if (!pick) return;
    const target = pick;
    setPick(null);
    const rows = target.stallKey === null ? form.items : (form.stalls.find((s) => s.key === target.stallKey)?.items ?? []);
    const base = target.rowKey ? rows.find((x) => x.key === target.rowKey) : undefined;
    let row: ItemFormRow;
    if (r.kind === 'ingredient') row = rowFromIngredient(r.ingredient, source, base);
    else if (r.addToDb) row = rowFromIngredient(await addIngredientQuick(r.name, r.category), source, base);
    else row = rowFromCustom(r.name, r.category, source, pf.defaultWeightUnit, base);
    if (base) setRow(target.stallKey, row);
    else mapRows(target.stallKey, (list) => [...list, row]);
  };

  const onSave = async () => {
    const id = await pf.save();
    if (id) {
      showToast(purchaseId ? '已更新' : '已儲存');
      nav(routes.purchase(id), { replace: true });
    } else {
      showToast('有欄位需要修正', 'error');
    }
  };

  const total = formTotal(form);

  return (
    <>
      <PageHeader title={title} back={back} />

      {pf.pendingDraft && (
        <div className="mx-4 mb-3 rounded-2xl border border-leaf/40 bg-leaf-soft p-3 text-sm">
          <p>有上次未完成的紀錄（{pf.pendingDraft.payload.date}，{formatMoney(formTotal(pf.pendingDraft.payload))}）</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="h-9 flex-1 rounded-lg bg-leaf text-white" onClick={pf.resumeDraft}>
              繼續填寫
            </button>
            <button type="button" className="h-9 flex-1 rounded-lg bg-paper" onClick={() => void pf.discardDraft()}>
              捨棄
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3 pb-24">
        <section className="mx-4 grid grid-cols-[auto_1fr] items-start gap-2">
          <label className="block">
            <span className="mb-1 block text-xs text-muted">日期</span>
            <input
              type="date"
              className={`${inputBase} ${errors.date ? 'border-tomato' : 'border-line'} w-[9.5rem]`}
              value={form.date}
              onChange={(e) => update((f) => ({ ...f, date: e.target.value }))}
            />
            <FieldError message={errors.date} />
          </label>
          <TextInput label="備註" placeholder="選填" value={form.note} onChange={(v) => update((f) => ({ ...f, note: v }))} />
        </section>

        {isMarket ? (
          <>
            {form.stalls.map((s, si) => (
              <StallCard
                key={s.key}
                stall={s}
                index={si}
                errors={errors}
                canDelete={form.stalls.length > 1}
                ingredientById={pf.ingredientById}
                onChange={setStall}
                onRowChange={(row) => setRow(s.key, row)}
                onRowRemove={(k) => removeRow(s.key, k)}
                onPick={(rowKey) => setPick({ stallKey: s.key, rowKey })}
                onDelete={() => setConfirmDelStall(s.key)}
              />
            ))}
            <FieldError message={errors.stalls} />
            <button
              type="button"
              className="mx-4 flex h-12 w-[calc(100%-2rem)] items-center justify-center rounded-2xl border border-dashed border-leaf/60 text-sm text-leaf-dark active:bg-leaf-soft"
              onClick={() => update((f) => ({ ...f, stalls: [...f.stalls, emptyStall()] }))}
            >
              ＋ 新增攤位
            </button>
          </>
        ) : (
          <section className="mx-4 rounded-2xl border border-line bg-paper p-3">
            <div className="space-y-3">
              {form.items.map((r, ri) => (
                <ItemRow
                  key={r.key}
                  source="costco"
                  row={r}
                  path={`items.${ri}`}
                  errors={errors}
                  ingredient={r.ingredientId ? pf.ingredientById.get(r.ingredientId) : undefined}
                  onChange={(row) => setRow(null, row)}
                  onRemove={() => removeRow(null, r.key)}
                  onPick={() => setPick({ stallKey: null, rowKey: r.key })}
                />
              ))}
            </div>
            <FieldError message={errors.items} />
            <AddItemButton label="＋ 新增商品" onClick={() => setPick({ stallKey: null, rowKey: null })} />
          </section>
        )}
      </div>

      {/* 底部：本次總金額＋儲存 */}
      <div className="pb-safe fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom))] z-10 border-t border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <p className="text-xs text-muted">本次總金額</p>
            <p className="tabular text-xl font-bold" data-testid="form-total">
              {formatMoney(total)}
            </p>
            {pf.saveError && <p className="text-xs text-tomato">{pf.saveError}</p>}
            {pf.errorCount > 0 && <p className="text-xs text-tomato">有 {pf.errorCount} 個欄位需要修正</p>}
          </div>
          <button
            type="button"
            disabled={pf.saving}
            onClick={() => void onSave()}
            className="h-11 shrink-0 rounded-xl bg-leaf px-7 font-medium text-white active:bg-leaf-dark disabled:opacity-50"
          >
            {pf.saving ? '儲存中…' : '儲存'}
          </button>
        </div>
      </div>

      <IngredientPicker open={pick !== null} onPick={(r) => void onPicked(r)} onClose={() => setPick(null)} />
      <ConfirmDialog
        open={confirmDelStall !== null}
        title="刪除這個攤位？"
        message="攤位裡的食材也會一起移除。"
        confirmText="刪除"
        danger
        onCancel={() => setConfirmDelStall(null)}
        onConfirm={() => {
          const k = confirmDelStall;
          setConfirmDelStall(null);
          update((f) => ({ ...f, stalls: f.stalls.filter((s) => s.key !== k) }));
        }}
      />
    </>
  );
}

// ───────────── 菜市場攤位卡 ─────────────

function StallCard({
  stall,
  index,
  errors,
  canDelete,
  ingredientById,
  onChange,
  onRowChange,
  onRowRemove,
  onPick,
  onDelete,
}: {
  stall: StallFormBlock;
  index: number;
  errors: Errors;
  canDelete: boolean;
  ingredientById: Map<string, Ingredient>;
  onChange: (s: StallFormBlock) => void;
  onRowChange: (r: ItemFormRow) => void;
  onRowRemove: (key: string) => void;
  onPick: (rowKey: string | null) => void;
  onDelete: () => void;
}) {
  const t = stallFormTotals(stall);
  const bc = stallBackCalc(stall);
  const path = `stalls.${index}`;
  return (
    <section className="mx-4 rounded-2xl border border-line bg-paper p-3" aria-label={`攤位 ${index + 1}`}>
      <div className="flex items-center gap-2">
        <span className="shrink-0 rounded-full bg-leaf-soft px-2 py-0.5 text-xs text-leaf-dark">攤位 {index + 1}</span>
        <input
          className="h-9 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-base font-medium outline-none placeholder:font-normal placeholder:text-muted/70 focus:bg-white"
          placeholder="攤位名稱（選填）"
          value={stall.name}
          onChange={(e) => onChange({ ...stall, name: e.target.value })}
        />
        {canDelete && (
          <button type="button" aria-label="刪除攤位" className="px-2 text-lg text-muted" onClick={onDelete}>
            ×
          </button>
        )}
      </div>

      <div className="mt-2 space-y-3">
        {stall.items.map((r, ri) => (
          <ItemRow
            key={r.key}
            source="market"
            row={r}
            path={`${path}.items.${ri}`}
            errors={errors}
            ingredient={r.ingredientId ? ingredientById.get(r.ingredientId) : undefined}
            backCalc={bc && bc.rowKey === r.key ? bc : null}
            qtyHint={bc && bc.rowKey === r.key ? null : backCalcBlocker(stall, r.key)}
            onChange={onRowChange}
            onRemove={() => onRowRemove(r.key)}
            onPick={() => onPick(r.key)}
          />
        ))}
      </div>
      <AddItemButton label="＋ 新增食材" onClick={() => onPick(null)} />

      <div className="mt-3 border-t border-line pt-3">
        <MoneyInput
          label="這攤實付金額（選填，沒填就用明細加總）"
          placeholder={t.knownSum ? String(t.knownSum) : '例如 300'}
          value={stall.paidAmount}
          error={errors[`${path}.paidAmount`]}
          onChange={(v) => onChange({ ...stall, paidAmount: v })}
        />
        <StallStatus totals={t} />
      </div>
    </section>
  );
}

function StallStatus({ totals: t }: { totals: ReturnType<typeof stallFormTotals> }) {
  if (t.mode === 'empty') return null;
  return (
    <div className="mt-2 rounded-xl bg-cream px-3 py-2 text-xs leading-relaxed" data-testid="stall-status">
      <div className="flex justify-between">
        <span className="text-muted">
          明細 {t.pricedCount}/{t.itemCount} 項有價格
        </span>
        <span className="tabular">{formatMoney(t.knownSum)}</span>
      </div>
      {t.difference > 0 && (
        <p className="mt-0.5 text-leaf-dark">有 {formatMoney(t.difference)} 未拆分，只列入總額</p>
      )}
      {t.difference < 0 && (
        <p className="mt-0.5 text-tomato">明細比實付多 {formatMoney(-t.difference)}，請確認（以實付為準）</p>
      )}
      <div className="mt-1 flex justify-between font-medium">
        <span>這攤金額</span>
        <span className="tabular">{formatMoney(t.effectiveTotal)}</span>
      </div>
    </div>
  );
}

function AddItemButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="mt-2 h-10 w-full rounded-xl bg-leaf-soft text-sm font-medium text-leaf-dark active:bg-leaf/20"
      onClick={onClick}
    >
      {label}
    </button>
  );
}

// ───────────── 食材／商品列 ─────────────

/** 即時單價：「215 元／公斤・21.5 元／100g」 */
function UnitPriceHint({ row, source }: { row: ItemFormRow; source: PurchaseSource }) {
  // 菜市場填「每台斤單價」時，單價就是自己輸入的數字，不再重複顯示
  if (source === 'market' && row.priceMode === 'perUnit' && unitKind(row.unit) !== 'count') return null;
  const parts = priceSummary(computeItemPrices(rowToItem(row, '', null, 0)), source);
  // 只有「元／把」這種跟輸入一模一樣的資訊就不重複顯示
  if (parts.length === 0 || (parts.length === 1 && row.priceMode === 'perUnit')) return null;
  return (
    <p className="mt-1.5 text-right text-[11px] text-muted" data-testid="unit-price">
      {parts.join('・')}
    </p>
  );
}

function ItemRow({
  source,
  row,
  path,
  errors,
  ingredient,
  backCalc = null,
  qtyHint = null,
  onChange,
  onRemove,
  onPick,
}: {
  source: PurchaseSource;
  row: ItemFormRow;
  path: string;
  errors: Errors;
  ingredient: Ingredient | undefined;
  backCalc?: BackCalc | null;
  /** 沒有回推時的說明（例如「這攤還有 1 項沒有金額…」） */
  qtyHint?: string | null;
  onChange: (r: ItemFormRow) => void;
  onRemove: () => void;
  onPick: () => void;
}) {
  const [showNote, setShowNote] = useState(row.note !== '');
  const [showPackManual, setShowPack] = useState(false);
  // 有填過規格、或食材有預設規格（金針菇 200 g）時直接顯示
  const showPack = showPackManual || row.weightValue !== '';
  // 好市多以重量／容量計價：單價＋總價（肉品標籤只看得到每公斤價格和總價）
  const withTotal = source === 'costco' && row.priceMode === 'perUnit' && unitKind(row.unit) !== 'count';
  const derivedQty = rowDerivedQuantity(row);
  const isCount = unitKind(row.unit) === 'count';
  const sub = rowSubtotal(row);
  const perUnit = row.priceMode === 'perUnit';
  const qtyOptional = source === 'market' && perUnit;
  const err = (f: string) => errors[`${path}.${f}`];

  return (
    <div className="rounded-xl border border-line/70 bg-white/60 p-2.5" data-testid="item-row">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPick}
          className={`h-10 min-w-0 flex-1 truncate rounded-lg px-2 text-left text-base ${row.name ? 'font-medium' : 'text-muted'} ${
            err('name') ? 'ring-1 ring-tomato' : ''
          }`}
        >
          {row.name || '選擇食材'}
          <span className="ml-1 text-xs text-muted">›</span>
        </button>
        {!showNote && (
          <button type="button" className="text-xs text-muted" onClick={() => setShowNote(true)}>
            ＋備註
          </button>
        )}
        <button type="button" aria-label={`移除${row.name}`} className="px-2 text-lg text-muted" onClick={onRemove}>
          ×
        </button>
      </div>
      <FieldError message={err('name')} />

      {/* 數量＋單位 */}
      <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
        <NumberInput
          aria-label="數量"
          placeholder={qtyOptional ? (unitKind(row.unit) === 'count' ? '數量（可空白）' : '重量（可空白）') : withTotal ? '重量（有總價可空白）' : '數量'}
          value={row.quantity}
          error={err('quantity')}
          onChange={(v) => onChange({ ...row, quantity: v })}
        />
        <UnitSelector
          value={row.unit}
          className="w-[5.5rem]"
          onChange={(u) => onChange(changeRowUnit(row, u, ingredient, source))}
        />
      </div>

      {/* 包裝規格（購買單位是包、盒、把…時；選填，預設收起來） */}
      {isCount && !showPack && (
        <button type="button" className="mt-1.5 text-xs text-muted" onClick={() => setShowPack(true)} data-testid="show-pack">
          ＋ 填每{unitLabel(row.unit)}重量（選填，用來比較每 100g 價格）
        </button>
      )}
      {isCount && showPack && (
        <div className="mt-2 grid grid-cols-[auto_1fr_auto] items-center gap-2">
          <span className="text-xs whitespace-nowrap text-muted">每{unitLabel(row.unit)}（選填）</span>
          <NumberInput
            aria-label="包裝規格"
            placeholder="重量"
            value={row.weightValue}
            error={err('weightValue')}
            onChange={(v) => onChange({ ...row, weightValue: v, weightFromDefault: false })}
          />
          <UnitSelector
            kind="pack"
            ariaLabel="規格單位"
            value={row.weightUnit}
            className="w-[5.5rem]"
            onChange={(u) => onChange({ ...row, weightUnit: u, weightFromDefault: false })}
          />
        </div>
      )}

      {/* 價格 */}
      <div className="mt-2 space-y-2">
        {source === 'market' && (
          <SegmentedControl
            size="sm"
            ariaLabel="價格填法"
            value={row.priceMode}
            onChange={(m) =>
              onChange({ ...row, priceMode: m, price: '', total: '', quantity: row.quantity === '' || row.quantity === '1' ? defaultQuantity(source, m) : row.quantity })
            }
            options={[
              { value: 'lineTotal', label: '這項金額' },
              { value: 'perUnit', label: `每${unitLabel(row.unit)}單價` },
            ]}
          />
        )}
        {withTotal ? (
          <div className="grid grid-cols-2 items-start gap-2">
            <NumberInput
              aria-label="單價"
              placeholder="單價"
              suffix={`元／${unitLabel(row.unit)}`}
              value={row.price}
              error={err('price')}
              onChange={(v) => onChange({ ...row, price: v })}
            />
            <MoneyInput aria-label="總價" placeholder="總價" value={row.total ?? ''} error={err('total')} onChange={(v) => onChange({ ...row, total: v })} />
          </div>
        ) : (
        <div className="grid grid-cols-[1fr_auto] items-start gap-2">
          {perUnit ? (
            <NumberInput
              aria-label="單價"
              placeholder={source === 'costco' ? '單價' : '單價（選填）'}
              suffix={`元／${unitLabel(row.unit)}`}
              value={row.price}
              error={err('price')}
              onChange={(v) => onChange({ ...row, price: v })}
            />
          ) : (
            <MoneyInput
              aria-label="金額"
              placeholder="不知道可以空白"
              value={row.price}
              error={err('price')}
              onChange={(v) => onChange({ ...row, price: v })}
            />
          )}
          <div className="flex h-11 min-w-[4.5rem] flex-col items-end justify-center">
            {backCalc ? (
              <>
                <span className="text-[10px] text-muted">小計</span>
                <span className="tabular text-sm font-semibold">{formatMoney(backCalc.subtotal)}</span>
              </>
            ) : perUnit && sub !== null ? (
              <>
                <span className="text-[10px] text-muted">小計</span>
                <span className="tabular text-sm font-semibold" data-testid="row-subtotal">
                  {formatMoney(sub)}
                </span>
              </>
            ) : !perUnit && sub === null ? (
              <span className="text-xs text-muted">價格未知</span>
            ) : null}
          </div>
        </div>
        )}
      </div>

      {withTotal && derivedQty !== null && (
        <p className="mt-1.5 rounded-lg bg-leaf-soft px-2.5 py-1.5 text-xs text-leaf-dark" data-testid="total-calc">
          ⚖️ 約 <b>{derivedQty.toFixed(2)}</b> {unitLabel(row.unit)}
          <span className="text-leaf-dark/80">
            （總價 {formatMoney(Number(row.total))} ÷ {formatNumber(Number(row.price))}）
          </span>
        </p>
      )}
      {withTotal && derivedQty === null && sub !== null && (
        <p className="mt-1.5 text-right text-xs" data-testid="row-subtotal">
          <span className="text-muted">小計 </span>
          <span className="tabular font-semibold">{formatMoney(sub)}</span>
        </p>
      )}

      {backCalc && (
        <p className="mt-1.5 rounded-lg bg-leaf-soft px-2.5 py-1.5 text-xs text-leaf-dark" data-testid="back-calc">
          ⚖️ 由實付回推：約 <b>{backCalc.quantity.toFixed(2)}</b> {unitLabel(row.unit)}
          <span className="text-leaf-dark/80">
            （
            {backCalc.othersSum > 0
              ? `實付 ${formatMoney(backCalc.subtotal + backCalc.othersSum)} − 其他 ${formatMoney(backCalc.othersSum)} ＝ ${formatMoney(backCalc.subtotal)}，`
              : `${formatMoney(backCalc.subtotal)} `}
            ÷ {formatNumber(Number(row.price))}）
          </span>
        </p>
      )}
      {qtyOptional && !backCalc && qtyHint && (
        <p className="mt-1.5 text-[11px] text-muted" data-testid="qty-hint">
          {qtyHint}
        </p>
      )}
      <UnitPriceHint row={row} source={source} />

      {showNote && (
        <input
          className={`${inputBase} mt-2 h-9 border-line text-sm`}
          placeholder="備註"
          value={row.note}
          onChange={(e) => onChange({ ...row, note: e.target.value })}
        />
      )}
    </div>
  );
}
