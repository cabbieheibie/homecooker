/**
 * PWA 更新：保存 Service Worker 註冊資訊，讓「設定 → 檢查更新」可以手動檢查。
 *
 * 流程：向伺服器要最新的 sw.js → 有新版就在背景下載 → 下載完成後處於「等待」狀態
 * → 使用者按「立即更新」才切換並重新載入（不會在記帳中途突然重整）。
 */

let registration: ServiceWorkerRegistration | undefined;
let applyUpdate: (() => Promise<void>) | undefined;
let pending = false;

export function setRegistration(r: ServiceWorkerRegistration | undefined) {
  registration = r;
}

export function setApplyUpdate(fn: () => Promise<void>) {
  applyUpdate = fn;
}

export function setUpdatePending(v: boolean) {
  pending = v;
}

export type UpdateCheckResult = 'update-ready' | 'latest' | 'offline' | 'unsupported' | 'error';

/** 等新版 Service Worker 下載安裝完成（最多 30 秒） */
function waitInstalled(sw: ServiceWorker): Promise<void> {
  return new Promise((resolve) => {
    if (sw.state === 'installed' || sw.state === 'activated' || sw.state === 'redundant') return resolve();
    const timer = setTimeout(resolve, 30_000);
    sw.addEventListener('statechange', () => {
      if (sw.state !== 'installing') {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

export async function checkForUpdate(): Promise<UpdateCheckResult> {
  if (!('serviceWorker' in navigator) || !registration) return 'unsupported';
  if (!navigator.onLine) return 'offline';
  if (pending || registration.waiting) return 'update-ready';
  try {
    await registration.update();
    if (registration.installing) await waitInstalled(registration.installing);
    return registration.waiting ? 'update-ready' : 'latest';
  } catch {
    return navigator.onLine ? 'error' : 'offline';
  }
}

/**
 * 切換到新版並重新載入；資料存在 IndexedDB，不受影響。
 * 直接通知等待中的新版 Service Worker 接手（SKIP_WAITING），接手後重新載入；
 * 4 秒內沒有反應也會重新載入，確保一定會換成新版。
 */
export async function installUpdate(): Promise<void> {
  const waiting = registration?.waiting;
  let done = false;
  const reload = () => {
    if (done) return;
    done = true;
    window.location.reload();
  };
  if (!waiting || !('serviceWorker' in navigator)) {
    if (applyUpdate) await applyUpdate().catch(() => undefined);
    reload();
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
  waiting.postMessage({ type: 'SKIP_WAITING' });
  setTimeout(reload, 4000);
}
