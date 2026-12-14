'use client';

import * as React from 'react';
import { Plus, Pencil, Store, MapPin, User } from 'lucide-react';
import { useStore, type ShopInput } from '@/context/StoreContext';
import { PageHeader, Modal, Field, ErrorBox, EmptyState } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import type { Shop } from '@/lib/types';

export default function ShopsPage() {
  const { data, stockOf, t, can } = useStore();
  const [editing, setEditing] = React.useState<Shop | 'new' | null>(null);

  return (
    <>
      <PageHeader
        title={t('shops.title')}
        description={t('shops.desc')}
        actions={
          can('shops.manage') ? (
            <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" /> {t('shops.add')}
            </button>
          ) : undefined
        }
      />

      {data.shops.length === 0 ? (
        <EmptyState
          icon={Store}
          title={t('shops.noShops')}
          description={t('shops.noShopsText')}
          action={<button type="button" className="btn-primary" onClick={() => setEditing('new')}>{t('shops.add')}</button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.shops.map(shop => {
            const units = data.products.reduce((sum, p) => sum + stockOf(shop.id, p.id), 0);
            return (
              <div key={shop.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                      <Store className="h-5 w-5" />
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900">{shop.name}</h2>
                  </div>
                  {can('shops.manage') && (
                    <button type="button" className="btn-secondary px-3 py-1.5" onClick={() => setEditing(shop)}>
                      <Pencil className="h-4 w-4" /> {t('shops.edit')}
                    </button>
                  )}
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex gap-2 text-slate-600">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shop.managerName}</span>
                  </div>
                  <div className="flex gap-2 text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shop.address}</span>
                  </div>
                </dl>
                <div className="mt-auto border-t border-slate-100 pt-4 text-sm text-slate-500">
                  {t('shops.totalStock')}: <span className="font-semibold text-slate-900">{formatNumber(units)} {t('common.units')}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && <ShopForm shop={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ShopForm({ shop, onClose }: { shop?: Shop; onClose: () => void }) {
  const { saveShop, notify, t } = useStore();
  const [form, setForm] = React.useState({
    name: shop?.name ?? '',
    managerName: shop?.managerName ?? '',
    address: shop?.address ?? '',
  });
  const [error, setError] = React.useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: ShopInput = { id: shop?.id, ...form };
    const err = saveShop(input);
    if (err) {
      setError(err);
      return;
    }
    notify('success', shop ? t('shops.updated') : t('shops.added'));
    onClose();
  };

  return (
    <Modal
      title={shop ? t('shops.formEdit') : t('shops.formAdd')}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" form="shop-form" className="btn-primary">{shop ? t('common.save') : t('shops.formAdd')}</button>
        </>
      }
    >
      <ErrorBox message={error} />
      <form id="shop-form" onSubmit={submit} className="space-y-4">
        <Field label={t('shops.name')}>
          <input className="input" value={form.name} onChange={set('name')} placeholder="e.g. Shop 1" />
        </Field>
        <Field label={t('shops.manager')}>
          <input className="input" value={form.managerName} onChange={set('managerName')} />
        </Field>
        <Field label={t('shops.address')}>
          <textarea className="input" rows={3} value={form.address} onChange={set('address')} />
        </Field>
      </form>
    </Modal>
  );
}
