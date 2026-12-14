'use client';

import * as React from 'react';
import { RotateCcw, Database, Info } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, ConfirmDialog, Badge } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { STORAGE_KEY } from '@/lib/storage';

export default function SettingsPage() {
  const { data, storageStatus, resetDemoData, t, can } = useStore();
  const [confirmReset, setConfirmReset] = React.useState(false);

  const counts = [
    { label: t('set.countShops'), value: data.shops.length },
    { label: t('set.countProducts'), value: data.products.length },
    { label: t('set.countEmployees'), value: data.employees.length },
    { label: t('set.countTransactions'), value: data.movements.length },
    { label: t('set.countUsers'), value: data.users.length },
  ];

  return (
    <>
      <PageHeader title={t('set.title')} description={t('set.desc')} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Database className="h-5 w-5" /></div>
            <h2 className="font-semibold text-slate-900">{t('set.savedData')}</h2>
          </div>
          <p className="mt-3 text-sm text-slate-600">{t('set.savedDataText')}</p>
          <p className="mt-3 text-sm text-slate-600">
            {t('set.key')}: <code className="rounded bg-slate-100 px-1 text-xs">{STORAGE_KEY}</code>
          </p>
          <p className="mt-3 text-sm text-slate-600">
            {t('set.status')}:{' '}
            {storageStatus === 'saved' && <Badge tone="green">{t('set.statusSaved')}</Badge>}
            {storageStatus === 'sample' && <Badge tone="indigo">{t('set.statusSample')}</Badge>}
            {storageStatus === 'invalid' && <Badge tone="red">{t('set.statusInvalid')}</Badge>}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {counts.map(c => (
              <div key={c.label} className="rounded-lg bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">{c.label}</dt>
                <dd className="text-lg font-semibold text-slate-900">{formatNumber(c.value)}</dd>
              </div>
            ))}
          </dl>
        </section>

        {can('settings.reset') && (
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-50 p-2 text-amber-600"><RotateCcw className="h-5 w-5" /></div>
              <h2 className="font-semibold text-slate-900">{t('set.resetTitle')}</h2>
            </div>
            <p className="mt-3 text-sm text-slate-600">{t('set.resetText')}</p>
            <button type="button" className="btn-danger mt-5" onClick={() => setConfirmReset(true)}>
              <RotateCcw className="h-4 w-4" /> {t('set.resetBtn')}
            </button>
          </section>
        )}

        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600"><Info className="h-5 w-5" /></div>
            <h2 className="font-semibold text-slate-900">{t('set.about')}</h2>
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>{t('set.aboutMock')}</li>
            <li>{t('set.aboutCurrency')}</li>
            <li>{t('set.aboutClosing')}</li>
            <li>{t('set.aboutNegative')}</li>
            <li>{t('set.aboutAuth')}</li>
          </ul>
        </section>
      </div>

      {confirmReset && (
        <ConfirmDialog
          title={t('set.resetConfirmTitle')}
          danger
          confirmLabel={t('set.resetConfirmBtn')}
          message={t('set.resetConfirmMsg')}
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            resetDemoData();
            setConfirmReset(false);
          }}
        />
      )}
    </>
  );
}
