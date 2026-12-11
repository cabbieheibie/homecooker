import { Link, Outlet, useLocation } from 'react-router-dom';
import { ChartIcon, GearIcon, HomeIcon, ListIcon, PlusIcon } from '../components/icons';
import { UpdatePrompt } from '../components/UpdatePrompt';
import { OfflineBanner } from '../components/OfflineBanner';
import { ToastHost } from '../components/Toast';

/** match：屬於這個分頁的路徑開頭（子頁面也亮起對應分頁） */
const tabs = [
  { to: '/', label: '首頁', Icon: HomeIcon, match: ['/reports'], exact: true },
  { to: '/new', label: '新增採買', Icon: PlusIcon, match: ['/new'], primary: true },
  { to: '/prices', label: '價格追蹤', Icon: ChartIcon, match: ['/prices'] },
  { to: '/history', label: '採買紀錄', Icon: ListIcon, match: ['/history', '/purchases'] },
  { to: '/settings', label: '設定', Icon: GearIcon, match: ['/settings'] },
];

export function Layout() {
  const { pathname } = useLocation();
  const isActive = (t: (typeof tabs)[number]) =>
    (t.exact && pathname === t.to) || t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col">
      <OfflineBanner />
      <main className="pt-safe flex-1 overflow-y-auto pb-28">
        <Outlet />
      </main>
      <UpdatePrompt />
      <ToastHost />
      <nav
        aria-label="主要導覽"
        className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-5">
          {tabs.map((t) => {
            const active = isActive(t);
            const { Icon } = t;
            return (
              <li key={t.to}>
                <Link
                  to={t.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] ${
                    active ? 'text-leaf-dark' : 'text-muted'
                  }`}
                >
                  {t.primary ? (
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-white shadow-sm ${
                        active ? 'bg-leaf-dark' : 'bg-leaf'
                      }`}
                    >
                      <Icon width={22} height={22} strokeWidth={2.4} />
                    </span>
                  ) : (
                    <Icon strokeWidth={active ? 2.2 : 1.8} />
                  )}
                  <span>{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
