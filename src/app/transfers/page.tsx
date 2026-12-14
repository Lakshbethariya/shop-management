'use client';

import * as React from 'react';
import { ArrowRight, ArrowLeftRight, History } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, Field, ErrorBox, ConfirmDialog, EmptyState, Badge } from '@/components/ui';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';

export default function TransfersPage() {
  const { data, stockOf, transferStock, shopById, productById, notify, t, shopsInScope, currentUser } = useStore();
  const isManager = currentUser?.role === 'manager';
  const [fromId, setFromId] = React.useState(shopsInScope[0]?.id ?? '');
  const [toId, setToId] = React.useState(data.shops.find(s => s.id !== shopsInScope[0]?.id)?.id ?? '');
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
    .filter(m => m.type === 'TRANSFER_OUT' && (!isManager || m.shopId === currentUser?.shopId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to || !product) return setError(t('val.selectAll'));
    if (from.id === to.id) return setError(t('val.sameShop'));
    if (!Number.isInteger(quantity) || quantity <= 0) return setError(t('val.qty'));
    if (quantity > available) return setError(t('val.transferStockLimit', { n: formatNumber(available) }));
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
    notify('success', t('tr.done', { qty: quantity, unit: product.unit, product: product.name, from: from.name, to: to.name }));
    setQty('');
    setNote('');
  };

  const destinationFor = (transferId?: string) =>
    data.movements.find(m => m.type === 'TRANSFER_IN' && m.transferId === transferId);

  return (
    <>
      <PageHeader title={t('tr.title')} description={t('tr.desc')} />

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={review} className="card space-y-4 p-5 lg:col-span-2" noValidate>
          <ErrorBox message={error} />

          <Field label={t('tr.from')}>
            <select className="input" value={fromId} disabled={isManager} onChange={e => { setFromId(e.target.value); setError(null); }}>
              {(isManager ? shopsInScope : data.shops).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label={t('tr.to')}>
            <select className="input" value={toId} onChange={e => { setToId(e.target.value); setError(null); }}>
              {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label={t('tr.product')}>
            <select className="input" value={productId} onChange={e => { setProductId(e.target.value); setError(null); }}>
              {data.products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field
            label={`${t('tr.qty')}${product ? ` (${product.unit})` : ''}`}
            hint={from && product ? t('tr.availableAt', { shop: from.name, n: formatNumber(available) }) : undefined}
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
          <Field label={t('tr.note')}>
            <input className="input" value={note} onChange={e => setNote(e.target.value)} />
          </Field>

          <button type="submit" className="btn-primary w-full">
            <ArrowLeftRight className="h-4 w-4" /> {t('tr.review')}
          </button>
        </form>

        <section className="card overflow-hidden lg:col-span-3">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">{t('tr.history')}</h2>
          </div>
          {transfers.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={History} title={t('tr.noTransfers')} description={t('tr.noTransfersText')} />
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
                    <p className="mt-1 text-sm text-slate-700">{p?.name ?? t('tr.deletedProduct')}</p>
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
          title={t('tr.confirmTitle')}
          confirmLabel={t('tr.confirmBtn')}
          message={t('tr.confirmMsg', { qty: formatNumber(quantity), unit: product.unit, product: product.name, from: from.name, to: to.name })}
          onCancel={() => setConfirming(false)}
          onConfirm={confirm}
        />
      )}
    </>
  );
}
