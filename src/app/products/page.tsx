'use client';

import * as React from 'react';
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react';
import { useStore, type ProductInput } from '@/context/StoreContext';
import { PageHeader, Modal, ConfirmDialog, Field, ErrorBox, EmptyState } from '@/components/ui';
import { formatINR, formatNumber } from '@/lib/format';
import type { Product } from '@/lib/types';

export default function ProductsPage() {
  const { data, deleteProduct, notify, t, can } = useStore();
  const canManage = can('products.manage');
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [editing, setEditing] = React.useState<Product | 'new' | null>(null);
  const [toDelete, setToDelete] = React.useState<Product | null>(null);

  const categories = React.useMemo(
    () => Array.from(new Set(data.products.map(p => p.category))).sort(),
    [data.products],
  );

  const q = query.trim().toLowerCase();
  const filtered = data.products.filter(
    p =>
      (category === 'all' || p.category === category) &&
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
  );

  return (
    <>
      <PageHeader
        title={t('prod.title')}
        description={t('prod.desc')}
        actions={
          canManage ? (
            <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" /> {t('prod.add')}
            </button>
          ) : undefined
        }
      />

      {!canManage && <p className="mb-4 rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-600">{t('prod.readOnly')}</p>}

      <div className="card mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder={t('prod.searchPlaceholder')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label={t('prod.searchLabel')}
          />
        </div>
        <select
          className="input sm:w-56"
          value={category}
          onChange={e => setCategory(e.target.value)}
          aria-label={t('prod.filterCategory')}
        >
          <option value="all">{t('prod.allCategories')}</option>
          {categories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {data.products.length === 0 ? (
        <EmptyState icon={Package} title={t('prod.noProducts')} description={t('prod.noProductsText')} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title={t('prod.noMatch')} description={t('prod.noMatchText')} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">{t('prod.colName')}</th>
                <th className="th">{t('prod.colSku')}</th>
                <th className="th">{t('prod.colCategory')}</th>
                <th className="th text-right">{t('prod.colPurchase')}</th>
                <th className="th text-right">{t('prod.colSelling')}</th>
                <th className="th">{t('prod.colUnit')}</th>
                <th className="th text-right">{t('prod.colMin')}</th>
                {canManage && <th className="th text-right">{t('common.actions')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-900">{p.name}</td>
                  <td className="td">{p.sku}</td>
                  <td className="td">{p.category}</td>
                  <td className="td text-right">{formatINR(p.purchasePrice)}</td>
                  <td className="td text-right">{formatINR(p.sellingPrice)}</td>
                  <td className="td">{p.unit}</td>
                  <td className="td text-right">{formatNumber(p.minStock)}</td>
                  {canManage && (
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost px-2" onClick={() => setEditing(p)} aria-label={t('prod.editAria', { name: p.name })}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost px-2 text-red-600 hover:bg-red-50"
                          onClick={() => setToDelete(p)}
                          aria-label={t('prod.deleteAria', { name: p.name })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm product={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      )}

      {toDelete && (
        <ConfirmDialog
          title={t('prod.deleteTitle')}
          danger
          confirmLabel={t('prod.deleteBtn')}
          message={t('prod.deleteMsg', { name: toDelete.name })}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteProduct(toDelete.id);
            notify('success', t('prod.deleted', { name: toDelete.name }));
            setToDelete(null);
          }}
        />
      )}
    </>
  );
}

function ProductForm({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { saveProduct, notify, t, config } = useStore();
  // Only enabled values are offered. A product keeps its current value even if that value is disabled.
  const categoryOptions = config.categories
    .filter(c => c.enabled || c.name === product?.category)
    .map(c => ({ name: c.name, disabled: !c.enabled }));
  const unitOptions = config.units
    .filter(u => u.enabled || u.name === product?.unit)
    .map(u => ({ name: u.name, disabled: !u.enabled }));

  const [form, setForm] = React.useState({
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    category: product?.category ?? categoryOptions[0]?.name ?? '',
    unit: product?.unit ?? unitOptions[0]?.name ?? '',
    purchasePrice: product ? String(product.purchasePrice) : '',
    sellingPrice: product ? String(product.sellingPrice) : '',
    minStock: product ? String(product.minStock) : '10',
  });
  const [error, setError] = React.useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  const num = (v: string) => (v.trim() === '' ? NaN : Number(v));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: ProductInput = {
      id: product?.id,
      name: form.name,
      sku: form.sku,
      category: form.category,
      unit: form.unit,
      purchasePrice: num(form.purchasePrice),
      sellingPrice: num(form.sellingPrice),
      minStock: num(form.minStock),
    };
    const err = saveProduct(input);
    if (err) {
      setError(err);
      return;
    }
    notify('success', product ? t('prod.updated') : t('prod.added'));
    onClose();
  };

  return (
    <Modal
      title={product ? t('prod.formEdit') : t('prod.formAdd')}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" form="product-form" className="btn-primary">{product ? t('common.save') : t('prod.formAdd')}</button>
        </>
      }
    >
      <ErrorBox message={error} />
      <form id="product-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label={t('prod.name')}>
            <input className="input" value={form.name} onChange={set('name')} />
          </Field>
        </div>
        <Field label={t('prod.sku')}>
          <input className="input" value={form.sku} onChange={set('sku')} />
        </Field>
        <Field label={t('prod.category')}>
          <select className="input" value={form.category} onChange={set('category')}>
            {categoryOptions.map(c => (
              <option key={c.name} value={c.name}>{c.disabled ? t('prod.inactiveOption', { name: c.name }) : c.name}</option>
            ))}
          </select>
        </Field>
        <Field label={t('prod.purchase')}>
          <input className="input" type="number" min="0" step="0.01" value={form.purchasePrice} onChange={set('purchasePrice')} />
        </Field>
        <Field label={t('prod.selling')}>
          <input className="input" type="number" min="0" step="0.01" value={form.sellingPrice} onChange={set('sellingPrice')} />
        </Field>
        <Field label={t('prod.unit')}>
          <select className="input" value={form.unit} onChange={set('unit')}>
            {unitOptions.map(u => (
              <option key={u.name} value={u.name}>{u.disabled ? t('prod.inactiveOption', { name: u.name }) : u.name}</option>
            ))}
          </select>
        </Field>
        <Field label={t('prod.minStock')} hint={t('prod.minHint')}>
          <input className="input" type="number" min="0" step="1" value={form.minStock} onChange={set('minStock')} />
        </Field>
      </form>
    </Modal>
  );
}
