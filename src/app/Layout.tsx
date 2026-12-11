import { NavLink, Outlet } from 'react-router-dom';
import { ChartIcon, GearIcon, HomeIcon, ListIcon, PlusIcon } from '../components/icons';
import { UpdatePrompt } from '../components/UpdatePrompt';
import { OfflineBanner } from '../components/OfflineBanner';

const tabs = [
  { to: '/', label: '首頁', Icon: HomeIcon, end: true },
  { to: '/new', label: '新增採買', Icon: PlusIcon, primary: true },
  { to: '/prices', label: '價格追蹤', Icon: ChartIcon },
  { to: '/history', label: '採買紀錄', Icon: ListIcon },
  { to: '/settings', label: '設定', Icon: GearIcon },
] as const;

export function Layout() {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col">
      <OfflineBanner />
      <main className="pt-safe flex-1 overflow-y-auto pb-28">
        <Outlet />
      </main>
      <UpdatePrompt />
      <nav
        aria-label="主要導覽"
        className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-5">
          {tabs.map(({ to, label, Icon, ...rest }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={'end' in rest}
                className={({ isActive }) =>
                  `flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] ${
                    isActive ? 'text-leaf-dark' : 'text-muted'
                  }`
                }
              >
                {({ isActive }) =>
                  'primary' in rest ? (
                    <>
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-white shadow-sm ${
                          isActive ? 'bg-leaf-dark' : 'bg-leaf'
                        }`}
                      >
                        <Icon width={22} height={22} strokeWidth={2.4} />
                      </span>
                      <span>{label}</span>
                    </>
                  ) : (
                    <>
                      <Icon strokeWidth={isActive ? 2.2 : 1.8} />
                      <span>{label}</span>
                    </>
                  )
                }
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
