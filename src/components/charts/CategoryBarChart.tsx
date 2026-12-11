import type { CategoryId } from '../../domain/types';

/** 食材分類支出長條圖（含「未拆分金額」一條） */
export interface CategoryBarChartProps {
  byCategory: Partial<Record<CategoryId, number>>;
  unallocated: number;
}

/** 框架：介面已定案，Phase 4 實作 */
export function CategoryBarChart(_props: CategoryBarChartProps): null {
  return null;
}
