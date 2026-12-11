/** 確認對話框（刪除、覆蓋匯入）；不使用瀏覽器 confirm()，避免 iOS PWA 樣式問題 */
export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 框架：介面已定案，Phase 2 實作 */
export function ConfirmDialog(_props: ConfirmDialogProps): null {
  return null;
}
