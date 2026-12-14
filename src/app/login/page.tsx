'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, Languages } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { ErrorBox, Field } from '@/components/ui';
import type { Role } from '@/lib/types';
import type { MsgKey } from '@/lib/i18n';

const DEMO_ACCOUNTS: { email: string; role: Role; shop?: string }[] = [
  { email: 'developer@shopflow.demo', role: 'super_admin' },
  { email: 'owner@shopflow.demo', role: 'admin' },
  { email: 'manager1@shopflow.demo', role: 'manager', shop: 'Shop 1' },
  { email: 'manager2@shopflow.demo', role: 'manager', shop: 'Shop 2' },
  { email: 'manager3@shopflow.demo', role: 'manager', shop: 'Shop 3' },
];

const ROLE_KEY: Record<Role, MsgKey> = {
  super_admin: 'role.super_admin',
  admin: 'role.admin',
  manager: 'role.manager',
};

export default function LoginPage() {
  const router = useRouter();
  const { login, currentUser, notify, t, lang, setLang } = useStore();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (currentUser) router.replace('/dashboard');
  }, [currentUser, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = login(email, password);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setPassword('');
    notify('success', t('toast.loggedIn', { name: email.trim() }));
    router.replace('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 lg:flex-row">
        <div className="card w-full p-6 sm:p-8 lg:max-w-sm">
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{t('login.title')}</h1>
              <p className="mt-1 text-sm text-slate-500">{t('login.subtitle')}</p>
            </div>
            <div className="flex items-center gap-1">
              <Languages className="h-4 w-4 text-slate-400" />
              <select
                aria-label={t('app.language')}
                className="input w-auto py-1 text-xs"
                value={lang}
                onChange={e => setLang(e.target.value as 'en' | 'hi')}
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            <ErrorBox message={error} />
            <Field label={t('login.username')}>
              <input
                className="input"
                type="text"
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </Field>
            <Field label={t('login.password')}>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </Field>
            <button type="submit" className="btn-primary w-full">
              <LogIn className="h-4 w-4" /> {t('login.submit')}
            </button>
          </form>
        </div>

        <div className="card w-full flex-1 overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">{t('login.demoTitle')}</h2>
            <p className="mt-1 text-xs text-amber-700">{t('login.demoNote')}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">{t('login.colAccount')}</th>
                  <th className="th">{t('login.colRole')}</th>
                  <th className="th">{t('login.colShop')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DEMO_ACCOUNTS.map(a => (
                  <tr key={a.email}>
                    <td className="td">
                      <button type="button" className="text-indigo-600 hover:underline" onClick={() => setEmail(a.email)}>
                        {a.email}
                      </button>
                    </td>
                    <td className="td">{t(ROLE_KEY[a.role])}</td>
                    <td className="td">{a.shop ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
