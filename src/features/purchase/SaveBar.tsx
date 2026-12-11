/** 表單底部固定列：本次總金額＋儲存（框架：按鈕停用） */
export function SaveBar() {
  return (
    <div className="pb-safe fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom))] z-10 border-t border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <div>
          <p className="text-xs text-muted">本次總金額</p>
          <p className="text-sm text-muted">（Phase 2 即時加總）</p>
        </div>
        <button disabled className="h-11 rounded-xl bg-leaf px-6 font-medium text-white opacity-40">
          儲存
        </button>
      </div>
    </div>
  );
}
