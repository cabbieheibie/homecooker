import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';
import { SaveBar } from './SaveBar';

/** 菜市場：一次採買 → 多個攤位 → 每攤多項食材 */
export function MarketFormPage({ purchaseId }: { purchaseId: string | null }) {
  return (
    <>
      <PageHeader title={purchaseId ? '編輯菜市場採買' : '🥬 菜市場'} back={purchaseId ? `/purchases/${purchaseId}` : '/new'} />
      <Stack>
        <Slot title="日期＋備註" phase="Phase 2">
          <Bullets items={['日期預設今天（台灣時區）', '備註選填']} />
        </Slot>

        <Slot title="攤位卡片（可新增多個）" phase="Phase 2">
          <Bullets
            items={[
              '攤位名稱（選填，空白顯示「攤位 1」）',
              '食材列：食材選擇器 → 數量＋單位（蔬菜、肉類預設台斤，可切換顆／把／包…）→ 價格 → 備註',
              '價格兩種填法（每列可切換）：「這項金額」或「每台斤單價 → 自動算小計」；肉類預設填單價',
              '例：豬里肌 1.5 台斤 × 120 元/台斤 → 自動顯示 180 元',
              '單位是包／把／顆時可填每件規格（幾克）；金針菇自動帶入 200 g',
              '「＋ 新增食材」可連續新增',
              '實付金額（選填）',
              '攤位狀態列：明細加總／實付／差額',
              '差額 > 0：「有 N 元未拆分，只列入總額」',
              '差額 < 0：「明細比實付多 N 元，請確認」',
              '刪除攤位、刪除食材（左滑或按鈕）',
            ]}
          />
        </Slot>

        <Slot title="＋ 新增攤位" phase="Phase 2" />
        <Slot title="食材選擇器（IngredientPicker）" phase="Phase 3">
          <Bullets items={['搜尋框', '常買食材、最近購買', '分類瀏覽', '找不到 → 直接輸入新名稱，可勾選加入食材庫']} />
        </Slot>
        <Slot title="草稿自動儲存" phase="Phase 2">
          <Bullets items={['每次修改 0.5 秒後存進手機，關掉 App 也不會遺失']} />
        </Slot>
      </Stack>
      <SaveBar />
    </>
  );
}
