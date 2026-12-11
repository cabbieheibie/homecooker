import { ComingSoon, PageHeader } from '../../components/ui';

export function HistoryPage() {
  return (
    <>
      <PageHeader title="採買紀錄" />
      <ComingSoon phase="Phase 2" items={['依日期、月份、通路、食材、分類查詢', '展開查看明細', '編輯與刪除（刪除前確認）']} />
    </>
  );
}
