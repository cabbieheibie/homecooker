import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { installUpdate, setApplyUpdate, setRegistration, setUpdatePending } from '../app/pwaUpdate';

/** 有新版本時提示更新；第一次快取完成時告知可離線使用 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      setRegistration(r);
    },
  });

  // 讓設定頁的「檢查更新」可以知道狀態、直接套用更新
  useEffect(() => {
    setApplyUpdate(() => updateServiceWorker(true));
  }, [updateServiceWorker]);
  useEffect(() => {
    setUpdatePending(needRefresh);
  }, [needRefresh]);

  // 「已可離線使用」只是通知，4 秒後自動消失，避免擋住表單的儲存列
  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const t = setTimeout(() => setOfflineReady(false), 4000);
    return () => clearTimeout(t);
  }, [offlineReady, needRefresh, setOfflineReady]);

  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-2xl border border-line bg-paper p-4 shadow-lg">
      <p className="text-sm">
        {needRefresh ? '有新版本可以更新。你的資料存在手機裡，更新不會影響。' : '已可離線使用 🎉'}
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          className="rounded-full px-4 py-2 text-sm text-muted"
          onClick={() => {
            setNeedRefresh(false);
            setOfflineReady(false);
          }}
        >
          {needRefresh ? '稍後' : '知道了'}
        </button>
        {needRefresh && (
          <button
            className="rounded-full bg-leaf px-4 py-2 text-sm text-white"
            onClick={() => void installUpdate()}
          >
            立即更新
          </button>
        )}
      </div>
    </div>
  );
}
