import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getPurchaseBundle, savePurchase } from '../../db/purchaseRepo';
import { deleteDraft, draftId, getDraft, saveDraft } from '../../db/draftRepo';
import { listIngredients } from '../../db/ingredientRepo';
import { getSetting, SETTING_KEYS } from '../../db/db';
import { bundleToForm, emptyForm } from '../../domain/formMapping';
import { todayTW } from '../../domain/date';
import { FormValidationError, validatePurchaseForm } from '../../domain/validation';
import type { Draft, Ingredient, PurchaseFormState, PurchaseSource, WeightUnit } from '../../domain/types';

/**
 * 採買表單狀態：載入（新增／編輯）、草稿自動儲存與續寫、驗證、存檔。
 * 表單資料每次修改 0.5 秒後寫入 IndexedDB 草稿，不只存在 React state。
 */
export function usePurchaseForm(source: PurchaseSource, purchaseId: string | null) {
  const [form, setForm] = useState<PurchaseFormState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<Draft | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dirty = useRef(false);

  const ingredients = useLiveQuery(() => listIngredients({ includeInactive: true }), []);
  const ingredientById = useMemo(() => new Map((ingredients ?? []).map((i) => [i.id, i])), [ingredients]);
  const defaultWeightUnit = useLiveQuery(() => getSetting<WeightUnit>(SETTING_KEYS.defaultWeightUnit, 'jin'), []) ?? 'jin';

  // 載入
  useEffect(() => {
    let alive = true;
    (async () => {
      let base: PurchaseFormState;
      if (purchaseId) {
        const b = await getPurchaseBundle(purchaseId);
        if (!b) {
          if (alive) setNotFound(true);
          return;
        }
        base = bundleToForm(b);
      } else {
        base = emptyForm(source, todayTW());
      }
      const draft = await getDraft(draftId(source, purchaseId));
      if (!alive) return;
      setForm(base);
      if (draft) setPendingDraft(draft);
    })();
    return () => {
      alive = false;
    };
  }, [source, purchaseId]);

  // 草稿自動儲存（使用者有修改才存）
  useEffect(() => {
    if (!form || !dirty.current) return;
    const t = setTimeout(() => void saveDraft(form, purchaseId), 500);
    return () => clearTimeout(t);
  }, [form, purchaseId]);

  const update = useCallback((fn: (f: PurchaseFormState) => PurchaseFormState) => {
    dirty.current = true;
    setForm((f) => (f ? fn(f) : f));
  }, []);

  const resumeDraft = useCallback(() => {
    if (pendingDraft) setForm(pendingDraft.payload);
    setPendingDraft(null);
  }, [pendingDraft]);

  const discardDraft = useCallback(async () => {
    await deleteDraft(draftId(source, purchaseId));
    setPendingDraft(null);
  }, [source, purchaseId]);

  const validation = useMemo(() => (form ? validatePurchaseForm(form) : null), [form]);
  const errors = useMemo(() => {
    const m: Record<string, string> = {};
    if (showErrors && validation) for (const e of validation.errors) m[e.path] ??= e.message;
    return m;
  }, [showErrors, validation]);

  /** 存檔成功回傳 purchaseId；失敗回傳 null（錯誤已顯示在欄位旁） */
  const save = useCallback(async (): Promise<string | null> => {
    if (!form) return null;
    setShowErrors(true);
    setSaveError(null);
    if (validation && !validation.ok) return null;
    setSaving(true);
    try {
      dirty.current = false;
      return await savePurchase(form, purchaseId);
    } catch (e) {
      if (!(e instanceof FormValidationError)) setSaveError(e instanceof Error ? e.message : '儲存失敗，請再試一次');
      return null;
    } finally {
      setSaving(false);
    }
  }, [form, purchaseId, validation]);

  return {
    form,
    update,
    notFound,
    pendingDraft,
    resumeDraft,
    discardDraft,
    errors,
    errorCount: showErrors ? (validation?.errors.length ?? 0) : 0,
    save,
    saving,
    saveError,
    ingredientById: ingredientById as Map<string, Ingredient>,
    defaultWeightUnit,
  };
}
