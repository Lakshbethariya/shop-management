'use client';

import * as React from 'react';
import { Plus, Minus, PackageX, PackagePlus, History } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, Field, ErrorBox, Badge, EmptyState } from '@/components/ui';
import { formatINR, formatNumber, formatDate, formatDateTime, todayISO } from '@/lib/format';
import { dayRow, MOVEMENT_LABEL, MOVEMENT_TONE, SIGN } from '@/lib/stock';
import type { MovementType } from '@/lib/types';

type Action = 'ADD' | 'SALE' | 'DAMAGE';

const ACTIONS: { key: Action; label: string; icon: typeof Plus }[] = [
  { key: 'ADD', label: 'Add stock', icon: PackagePlus },
  { key: 'SALE', label: 'Record sale', icon: Plus },
  { key: 'DAMAGE', label: 'Record damage', icon: PackageX },
];

export default function StockPage() {
  const { data, stockOf, addStock, recordSale, recordDamage, shopById, productById, notify } = useStore();
  const [shopId, setShopId] = React.useState(data.shops[0]?.id ?? '');
  const [productId, setProductId] = React.useState(data.products[0]?.id ?? '');
  const [action, setAction] = React.useState<Action>('ADD');
  const [qty, setQty] = React.useState('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  const shop = shopById.get(shopId);
  const product = productById.get(productId);

  if (!shop || !product) {
    return (
      <>
        <PageHeader title="Stock Management" />
        <EmptyState icon={History} title="Nothing to manage yet" description="Add a shop and a product first." />
      </>
    );
  }

  const today = todayISO();
  const current = stockOf(shop.id, product.id);
  const row = dayRow(data, shop.id, product.id, today);
  const quantity = Number(qty);
  const validQty = Number.isInteger(quantity) && quantity > 0;

  const history = data.movements
    .filter(m => m.shopId === shop.id && m.productId === product.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const run = action === 'ADD' ? addStock : action === 'SALE' ? recordSale : recordDamage;
    const err = run(shop.id, product.id, quantity, note);
    if (err) {
      setError(err);
      return;
    }
    const verb = action === 'ADD' ? 'Stock added' : action === 'SALE' ? 'Sale recorded' : 'Damage recorded';
    notify('success', `${verb}: ${quantity} ${product.unit} of ${product.name} at ${shop.name}.`);
    setError(null);
    setQty('');
    setNote('');
  };

  const low = current <= product.minStock;

  return (
    <>
      <PageHeader
        title="Stock Management"
        description="Add stock, record sales and damages for each shop. Stock never goes below zero."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-5">
            <div className="grid gap-4">
              <Field label="Shop">
                <select className="input" value={shopId} onChange={e => { setShopId(e.target.value); setError(null); }}>
                  {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Product">
                <select className="input" value={productId} onChange={e => { setProductId(e.target.value); setError(null); }}>
                  {data.products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            </div>

            <div className="mt-5 rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Current stock</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {formatNumber(current)} <span className="text-base font-medium text-slate-500">{product.unit}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Minimum: {formatNumber(product.minStock)}</span>
                {low ? <Badge tone="red">Low stock</Badge> : <Badge tone="green">In stock</Badge>}
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-slate-500">Opening (today)</dt>
              <dd className="text-right font-medium">{formatNumber(row.opening)}</dd>
              <dt className="text-slate-500">Added today</dt>
              <dd className="text-right font-medium text-emerald-600">+{formatNumber(row.added + row.transferIn)}</dd>
              <dt className="text-slate-500">Sold today</dt>
              <dd className="text-right font-medium text-indigo-600">−{formatNumber(row.sold)}</dd>
              <dt className="text-slate-500">Damaged today</dt>
              <dd className="text-right font-medium text-red-600">−{formatNumber(row.damaged + row.transferOut)}</dd>
              <dt className="border-t border-slate-200 pt-2 font-semibold text-slate-900">Closing stock</dt>
              <dd className="border-t border-slate-200 pt-2 text-right font-semibold text-slate-900">{formatNumber(row.closing)}</dd>
            </dl>
            <p className="mt-3 text-xs text-slate-500">
              Closing = Opening + Added − Sold − Damaged (transfers are included in Added and Damaged).
            </p>
          </div>

          <form onSubmit={submit} className="card space-y-4 p-5" noValidate>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
              {ACTIONS.map(a => (
                <button
                  key={a.key}
                  type="button"
                  role="tab"
                  aria-selected={action === a.key}
                  onClick={() => { setAction(a.key); setError(null); }}
                  className={`rounded-md px-2 py-2 text-xs font-medium transition sm:text-sm ${
                    action === a.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>

            <ErrorBox message={error} />

            <Field
              label={`Quantity (${product.unit})`}
              hint={action === 'ADD' ? 'Stock is added to this shop.' : `Available now: ${formatNumber(current)} ${product.unit}`}
            >
              <input
                className="input"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={qty}
                onChange={e => setQty(e.target.value)}
                placeholder="0"
              />
            </Field>

            {action === 'SALE' && validQty && (
              <p className="text-sm text-slate-600">
                Sale value: <span className="font-semibold">{formatINR(quantity * product.sellingPrice)}</span>
              </p>
            )}

            <Field label="Note (optional)">
              <input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. supplier invoice no." />
            </Field>

            <button type="submit" className="btn-primary w-full" disabled={!validQty}>
              {action === 'ADD' && <><Plus className="h-4 w-4" /> Add stock</>}
              {action === 'SALE' && <><Minus className="h-4 w-4" /> Record sale</>}
              {action === 'DAMAGE' && <><PackageX className="h-4 w-4" /> Record damage</>}
            </button>
          </form>
        </div>

        <section className="card overflow-hidden lg:col-span-3">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Stock history</h2>
            <p className="text-sm text-slate-500">{product.name} · {shop.name}</p>
          </div>
          {history.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={History} title="No history yet" description="Stock movements for this product will appear here." />
            </div>
          ) : (
            <div className="max-h-[560px] overflow-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="sticky top-0 bg-slate-50">
                  <tr>
                    <th className="th">Date</th>
                    <th className="th">Type</th>
                    <th className="th text-right">Qty</th>
                    <th className="th">Note</th>
                    <th className="th">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map(m => {
                    const delta = SIGN[m.type as MovementType] * m.quantity;
                    return (
                      <tr key={m.id}>
                        <td className="td">{formatDate(m.date)}</td>
                        <td className="td"><Badge tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Badge></td>
                        <td className={`td text-right font-medium ${delta > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {delta > 0 ? '+' : '−'}{formatNumber(Math.abs(delta))}
                        </td>
                        <td className="td whitespace-normal text-slate-600">{m.note || '—'}</td>
                        <td className="td text-slate-500">{formatDateTime(m.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
