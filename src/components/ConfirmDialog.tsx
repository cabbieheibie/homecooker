/** 確認對話框（刪除、捨棄草稿）；不用瀏覽器 confirm()，避免 iOS PWA 樣式與阻塞問題 */
export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, message, confirmText, danger, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-6" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-xs rounded-2xl bg-paper p-5 text-center shadow-xl">
        <h2 className="text-base font-bold">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" className="h-11 rounded-xl bg-line text-sm" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className={`h-11 rounded-xl text-sm font-medium text-white ${danger ? 'bg-tomato' : 'bg-leaf'}`}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
