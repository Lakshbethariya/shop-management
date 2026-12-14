'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Package,
  Boxes,
  ClipboardList,
  ArrowLeftRight,
  Users,
  UserCog,
  SlidersHorizontal,
  Settings,
  Menu,
  X,
  LogOut,
  Lock,
  Languages,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Toasts, EmptyState } from '@/components/ui';
import type { Perm } from '@/lib/permissions';
import type { MsgKey } from '@/lib/i18n';
import type { Role, SectionKey } from '@/lib/types';

type NavItem = { href: string; key: MsgKey; icon: LucideIcon; perm: Perm; section?: SectionKey };

const NAV: NavItem[] = [
  { href: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard, perm: 'dashboard.view' },
  { href: '/shops', key: 'nav.shops', icon: Store, perm: 'shops.manage' },
  { href: '/products', key: 'nav.products', icon: Package, perm: 'products.view' },
  { href: '/stock', key: 'nav.stock', icon: Boxes, perm: 'stock.record' },
  { href: '/daily-register', key: 'nav.register', icon: ClipboardList, perm: 'register.view', section: 'dailyRegister' },
  { href: '/transfers', key: 'nav.transfers', icon: ArrowLeftRight, perm: 'transfers.use', section: 'transfers' },
  { href: '/employees', key: 'nav.employees', icon: Users, perm: 'employees.view', section: 'employees' },
  { href: '/users', key: 'nav.users', icon: UserCog, perm: 'users.manage' },
  { href: '/system', key: 'nav.system', icon: SlidersHorizontal, perm: 'system.config' },
  { href: '/settings', key: 'nav.settings', icon: Settings, perm: 'settings.view' },
];

const ROLE_KEY: Record<Role, MsgKey> = {
  super_admin: 'role.super_admin',
  admin: 'role.admin',
  manager: 'role.manager',
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, can, sectionOn, t, lang, setLang, logout, notify } = useStore();
  const [open, setOpen] = React.useState(false);

  // Close the mobile menu whenever the page changes.
  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isLogin = pathname === '/login';

  // Not logged in: send the user to the login page.
  React.useEffect(() => {
    if (!isLogin && !currentUser) router.replace('/login');
  }, [isLogin, currentUser, router]);

  if (isLogin) {
    return (
      <>
        {children}
        <Toasts />
      </>
    );
  }

  if (!currentUser) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">{t('common.loading')}</div>;
  }

  const route = NAV.find(n => pathname === n.href || pathname.startsWith(n.href + '/'));
  const allowed = !route || can(route.perm);
  const visibleNav = NAV.filter(n => can(n.perm) || (currentUser.role === 'super_admin' && n.section));

  const handleLogout = () => {
    logout();
    notify('info', t('toast.loggedOut'));
    router.replace('/login');
  };

  return (
    <div className="min-h-screen lg:flex">
      {/* Mobile top bar */}
      <header className="no-print fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label={t('common.openMenu')} className="btn-ghost px-2">
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-semibold text-slate-900">{t('app.name')}</span>
        <button
          type="button"
          onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
          className="btn-ghost px-2 text-xs"
          aria-label={t('app.language')}
        >
          {lang === 'en' ? 'हिन्दी' : 'English'}
        </button>
      </header>

      {/* Mobile overlay */}
      {open && (
        <div className="no-print fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar: drawer on mobile, fixed column on desktop */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div>
            <p className="font-bold text-slate-900">{t('app.name')}</p>
            <p className="text-xs text-slate-500">{t('app.tagline')}</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label={t('common.closeMenu')} className="btn-ghost px-2 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNav.map(item => {
            const active = pathname === item.href;
            const Icon = item.icon;
            const sectionOff = item.section && !sectionOn(item.section);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="flex-1">{t(item.key)}</span>
                {sectionOff && <span className="rounded bg-amber-100 px-1.5 text-[10px] text-amber-800">{t('common.off')}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-3 border-t border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Languages className="h-4 w-4 text-slate-400" />
            <select
              aria-label={t('app.language')}
              className="input py-1.5"
              value={lang}
              onChange={e => setLang(e.target.value as 'en' | 'hi')}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
          <div className="text-xs text-slate-500">
            <p className="font-medium text-slate-800">{currentUser.name}</p>
            <p>{t(ROLE_KEY[currentUser.role])}</p>
          </div>
          <button type="button" onClick={handleLogout} className="btn-secondary w-full">
            <LogOut className="h-4 w-4" /> {t('auth.logout')}
          </button>
          <p className="text-[11px] leading-snug text-slate-400">{t('app.note')}</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-10 pt-20 sm:px-6 lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-7xl">
          {allowed ? (
            children
          ) : (
            <EmptyState
              icon={Lock}
              title={t('auth.accessDenied')}
              description={t('auth.accessDeniedText')}
              action={
                <button type="button" className="btn-primary" onClick={() => router.replace('/dashboard')}>
                  {t('auth.goDashboard')}
                </button>
              }
            />
          )}
        </div>
      </main>

      <Toasts />
    </div>
  );
}
