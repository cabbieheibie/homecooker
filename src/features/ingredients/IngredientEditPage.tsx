import { useParams } from 'react-router-dom';
import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';
import { routes } from '../../app/routes';

export function IngredientEditPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title={id ? '編輯食材' : '新增食材'} back={routes.ingredients} />
      <Stack>
        <Slot title="欄位" phase="Phase 3">
          <Bullets
            items={[
              '名稱（必填，同分類不可重複）',
              '分類（11 類點選）',
              '預設購買單位（台斤／公克／公斤／顆／把…／自訂）',
              '主要比較基準（依單位自動建議，可改）',
              '常買食材 ☆',
              '備註',
            ]}
          />
        </Slot>
        {id && (
          <Slot title="停用此食材" phase="Phase 3">
            <Bullets items={['停用後不出現在選單，歷史紀錄與價格追蹤保留']} />
          </Slot>
        )}
      </Stack>
    </>
  );
}
