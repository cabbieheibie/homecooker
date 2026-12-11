import { useSyncExternalStore } from 'react';

/** 短暫提示：「已儲存」「已刪除」、錯誤訊息（繁體中文） */
export interface ToastProps {
  message: string;
  tone: 'success' | 'error';
}

let current: (ToastProps & { id: number }) | null = null;
const listeners = new Set<() => void>();
let seq = 0;

export function showToast(message: string, tone: ToastProps['tone'] = 'success') {
  const id = ++seq;
  current = { message, tone, id };
  listeners.forEach((l) => l());
  setTimeout(() => {
    if (current?.id === id) {
      current = null;
      listeners.forEach((l) => l());
    }
  }, tone === 'error' ? 4000 : 2200);
}

export function ToastHost() {
  const t = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  if (!t) return null;
  return (
    <div className="pt-safe pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
      <div
        role="status"
        className={`mt-2 rounded-full px-4 py-2 text-sm text-white shadow-lg ${t.tone === 'error' ? 'bg-tomato' : 'bg-ink/90'}`}
      >
        {t.message}
      </div>
    </div>
  );
}

export function Toast(_props: ToastProps): null {
  return null;
}
