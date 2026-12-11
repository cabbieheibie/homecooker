import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';
import { routes } from '../../app/routes';

export function BackupPage() {
  return (
    <>
      <PageHeader title="備份與還原" back={routes.settings} />
      <Stack>
        <Slot title="最後備份日期" phase="Phase 5">
          <Bullets items={['超過 7 天未備份時，首頁顯示提醒']} />
        </Slot>
        <Slot title="匯出完整備份（JSON）" phase="Phase 5">
          <Bullets items={['包含採買、攤位、明細、食材、設定', '檔名：家庭煮婦備份_日期.json', 'iPhone：儲存到「檔案」App 或 iCloud Drive']} />
        </Slot>
        <Slot title="匯入備份" phase="Phase 5">
          <Bullets
            items={[
              '① 選擇檔案',
              '② 檢查格式與版本：錯誤時顯示原因，現有資料完全不動',
              '③ 顯示內容摘要：幾筆採買、幾項食材、備份日期',
              '④ 選擇：完整覆蓋／合併',
              '⑤ 再次確認後寫入',
            ]}
          />
        </Slot>
      </Stack>
    </>
  );
}
