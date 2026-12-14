'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Package,
  Boxes,
  ClipboardList,
  ArrowLeftRight,
  Users,
  Settings,
  Menu,
  X,
} from 'lucide-react';
import { Toasts } from '@/components/ui';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/shops', label: 'Shops', icon: Store },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/stock', label: 'Stock Management', icon: Boxes },
  { href: '/daily-register', label: 'Daily Stock Register', icon: ClipboardList },
  { href: '/transfers', label: 'Stock Transfer', icon: ArrowLeftRight },
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  // Close the mobile menu whenever the page changes.
  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen lg:flex">
      {/* Mobile top bar */}
      <header className="no-print fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="btn-ghost px-2">
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-semibold text-slate-900">ShopFlow</span>
        <span className="w-9" />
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
            <p className="font-bold text-slate-900">ShopFlow</p>
            <p className="text-xs text-slate-500">Multi-shop stock</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="btn-ghost px-2 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map(item => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          Prototype · data is saved in this browser only
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-10 pt-20 sm:px-6 lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>

      <Toasts />
    </div>
  );
}
