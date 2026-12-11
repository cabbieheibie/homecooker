import type { CategoryId, Ingredient } from '../domain/types';

/** 食材選擇器：搜尋、常買、最近購買、分類瀏覽、直接輸入新名稱 */
export interface IngredientPickerProps {
  value: { ingredientId: string | null; name: string; category: CategoryId };
  onChange: (next: { ingredientId: string | null; name: string; category: CategoryId; ingredient?: Ingredient }) => void;
  /** 新名稱是否同時加入食材資料庫 */
  onRequestAddToDb?: (name: string, category: CategoryId) => void;
  autoFocus?: boolean;
}

/** 框架：介面已定案，Phase 3 實作 */
export function IngredientPicker(_props: IngredientPickerProps): null {
  return null;
}
