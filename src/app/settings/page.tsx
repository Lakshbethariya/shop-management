'use client';

import * as React from 'react';
import { RotateCcw, Database, Info } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, ConfirmDialog, Badge } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { STORAGE_KEY } from '@/lib/storage';

export default function SettingsPage() {
  const { data, storageStatus, resetDemoData } = useStore();
  const [confirmReset, setConfirmReset] = React.useState(false);

  const counts = [
    { label: 'Shops', value: data.shops.length },
    { label: 'Products', value: data.products.length },
    { label: 'Employees', value: data.employees.length },
    { label: 'Stock transactions', value: data.movements.length },
  ];

  return (
    <>
      <PageHeader title="Settings" description="Prototype data and options." />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Database className="h-5 w-5" /></div>
            <h2 className="font-semibold text-slate-900">Saved data</h2>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Shops, products, shop-wise stock, stock transactions and employees are saved in this browser
            (localStorage key <code className="rounded bg-slate-100 px-1 text-xs">{STORAGE_KEY}</code>) and remain after refresh.
          </p>
          <p className="mt-3 text-sm text-slate-600">
            Status:{' '}
            {storageStatus === 'saved' && <Badge tone="green">Loaded from saved data</Badge>}
            {storageStatus === 'sample' && <Badge tone="indigo">Sample data loaded</Badge>}
            {storageStatus === 'invalid' && <Badge tone="red">Saved data was invalid, sample loaded</Badge>}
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

        <section className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600"><RotateCcw className="h-5 w-5" /></div>
            <h2 className="font-semibold text-slate-900">Reset demo data</h2>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Restores the original 3 shops, 14 products, stock levels, sample transactions and employees.
            All changes you have made will be lost.
          </p>
          <button type="button" className="btn-danger mt-5" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="h-4 w-4" /> Reset Demo Data
          </button>
        </section>

        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600"><Info className="h-5 w-5" /></div>
            <h2 className="font-semibold text-slate-900">About this prototype</h2>
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Mock data only. No database, backend or real login.</li>
            <li>Currency is shown in Indian Rupees (₹).</li>
            <li>Closing stock = Opening + Added − Sold − Damaged. Transfers are counted as transfer in and transfer out.</li>
            <li>Stock can never go below zero.</li>
          </ul>
        </section>
      </div>

      {confirmReset && (
        <ConfirmDialog
          title="Reset demo data?"
          danger
          confirmLabel="Yes, reset data"
          message="This replaces all current shops, products, stock, transactions and employees with the original sample data."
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
