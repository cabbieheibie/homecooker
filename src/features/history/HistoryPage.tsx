import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';

export function HistoryPage() {
  return (
    <>
      <PageHeader title="採買紀錄" />
      <Stack>
        <Slot title="篩選列" phase="Phase 2">
          <Bullets items={['月份（或日期區間）', '通路：全部／菜市場／好市多', '食材分類', '食材名稱關鍵字']} />
        </Slot>
        <Slot title="紀錄清單（依日期新到舊）" phase="Phase 2">
          <Bullets items={['每筆：日期、通路標籤、攤位數或商品數、總金額', '點一下展開明細摘要；「查看完整」→ 明細頁', '篩選結果的合計金額']} />
        </Slot>
        <Slot title="沒有紀錄時" phase="Phase 2">
          <Bullets items={['「還沒有採買紀錄」＋ 新增採買按鈕']} />
        </Slot>
      </Stack>
    </>
  );
}
