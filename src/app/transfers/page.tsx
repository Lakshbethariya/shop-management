'use client';

import * as React from 'react';
import { ArrowRight, ArrowLeftRight, History } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, Field, ErrorBox, ConfirmDialog, EmptyState, Badge } from '@/components/ui';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';

export default function TransfersPage() {
  const { data, stockOf, transferStock, shopById, productById, notify } = useStore();
  const [fromId, setFromId] = React.useState(data.shops[0]?.id ?? '');
  const [toId, setToId] = React.useState(data.shops[1]?.id ?? '');
  const [productId, setProductId] = React.useState(data.products[0]?.id ?? '');
  const [qty, setQty] = React.useState('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [confirming, setConfirming] = React.useState(false);

  const from = shopById.get(fromId);
  const to = shopById.get(toId);
  const product = productById.get(productId);
  const quantity = Number(qty);
  const available = from && product ? stockOf(from.id, product.id) : 0;

  const transfers = data.movements
    .filter(m => m.type === 'TRANSFER_OUT')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to || !product) return setError('Please select source shop, destination shop and product.');
    if (from.id === to.id) return setError('Source and destination shops must be different.');
    if (!Number.isInteger(quantity) || quantity <= 0) return setError('Quantity must be a whole number greater than zero.');
    if (quantity > available) return setError(`Transfer blocked. Only ${formatNumber(available)} ${product.unit} available at ${from.name}.`);
    setError(null);
    setConfirming(true);
  };

  const confirm = () => {
    if (!from || !to || !product) return;
    const err = transferStock(from.id, to.id, product.id, quantity, note);
    setConfirming(false);
    if (err) {
      setError(err);
      return;
    }
    notify('success', `Transferred ${quantity} ${product.unit} of ${product.name} from ${from.name} to ${to.name}.`);
    setQty('');
    setNote('');
  };

  const destinationFor = (transferId?: string) =>
    data.movements.find(m => m.type === 'TRANSFER_IN' && m.transferId === transferId);

  return (
    <>
      <PageHeader title="Stock Transfer" description="Move stock from one shop to another. Transfers cannot exceed available stock." />

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={review} className="card space-y-4 p-5 lg:col-span-2" noValidate>
          <ErrorBox message={error} />

          <Field label="From (source shop)">
            <select className="input" value={fromId} onChange={e => { setFromId(e.target.value); setError(null); }}>
              {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="To (destination shop)">
            <select className="input" value={toId} onChange={e => { setToId(e.target.value); setError(null); }}>
              {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Product">
            <select className="input" value={productId} onChange={e => { setProductId(e.target.value); setError(null); }}>
              {data.products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field
            label={`Transfer quantity${product ? ` (${product.unit})` : ''}`}
            hint={from && product ? `Available at ${from.name}: ${formatNumber(available)}` : undefined}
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
          <Field label="Note (optional)">
            <input className="input" value={note} onChange={e => setNote(e.target.value)} />
          </Field>

          <button type="submit" className="btn-primary w-full">
            <ArrowLeftRight className="h-4 w-4" /> Review transfer
          </button>
        </form>

        <section className="card overflow-hidden lg:col-span-3">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Transfer history</h2>
          </div>
          {transfers.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={History} title="No transfers yet" description="Confirmed transfers will be listed here." />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transfers.map(m => {
                const dest = destinationFor(m.transferId);
                const p = productById.get(m.productId);
                return (
                  <li key={m.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium text-slate-900">{shopById.get(m.shopId)?.name}</span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                      <span className="font-medium text-slate-900">{shopById.get(dest?.shopId ?? '')?.name ?? '—'}</span>
                      <Badge tone="amber">{formatNumber(m.quantity)} {p?.unit}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{p?.name ?? 'Deleted product'}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(m.date)} · {formatDateTime(m.createdAt)}
                      {m.note ? ` · ${m.note}` : ''}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {confirming && from && to && product && (
        <ConfirmDialog
          title="Confirm stock transfer"
          confirmLabel="Confirm transfer"
          message={`Move ${formatNumber(quantity)} ${product.unit} of ${product.name} from ${from.name} to ${to.name}? ${from.name} will lose this stock and ${to.name} will gain it.`}
          onCancel={() => setConfirming(false)}
          onConfirm={confirm}
        />
      )}
    </>
  );
}
