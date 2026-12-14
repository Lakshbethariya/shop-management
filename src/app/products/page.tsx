'use client';

import * as React from 'react';
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react';
import { useStore, type ProductInput } from '@/context/StoreContext';
import { PageHeader, Modal, ConfirmDialog, Field, ErrorBox, EmptyState } from '@/components/ui';
import { formatINR, formatNumber } from '@/lib/format';
import type { Product } from '@/lib/types';
import { UNITS } from '@/lib/constants';


export default function ProductsPage() {
  const { data, deleteProduct, notify } = useStore();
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
        title="Products"
        description="Products are shared across all shops. Stock quantities are kept separately per shop."
        actions={
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" /> Add product
          </button>
        }
      />

      <div className="card mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search by name or SKU"
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search products"
          />
        </div>
        <select
          className="input sm:w-56"
          value={category}
          onChange={e => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {categories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {data.products.length === 0 ? (
        <EmptyState icon={Package} title="No products yet" description="Add products to start managing stock." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No matching products" description="Try a different search or category." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Product</th>
                <th className="th">SKU</th>
                <th className="th">Category</th>
                <th className="th text-right">Purchase</th>
                <th className="th text-right">Selling</th>
                <th className="th">Unit</th>
                <th className="th text-right">Min stock</th>
                <th className="th text-right">Actions</th>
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
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <button type="button" className="btn-ghost px-2" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" className="btn-ghost px-2 text-red-600 hover:bg-red-50" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing === 'new' ? undefined : editing}
          categories={categories}
          onClose={() => setEditing(null)}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete product?"
          danger
          confirmLabel="Delete product"
          message={`"${toDelete.name}" will be removed from all shops, along with its stock history and transfers. This cannot be undone.`}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteProduct(toDelete.id);
            notify('success', `${toDelete.name} deleted.`);
            setToDelete(null);
          }}
        />
      )}
    </>
  );
}

function ProductForm({
  product,
  categories,
  onClose,
}: {
  product?: Product;
  categories: string[];
  onClose: () => void;
}) {
  const { saveProduct, notify } = useStore();
  const [form, setForm] = React.useState({
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    category: product?.category ?? categories[0] ?? '',
    unit: product?.unit ?? 'pcs',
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
    notify('success', product ? 'Product updated.' : 'Product added to all shops.');
    onClose();
  };

  return (
    <Modal
      title={product ? 'Edit product' : 'Add product'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="product-form" className="btn-primary">{product ? 'Save changes' : 'Add product'}</button>
        </>
      }
    >
      <ErrorBox message={error} />
      <form id="product-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Product name">
            <input className="input" value={form.name} onChange={set('name')} />
          </Field>
        </div>
        <Field label="SKU / product code">
          <input className="input" value={form.sku} onChange={set('sku')} />
        </Field>
        <Field label="Category">
          <input className="input" list="category-options" value={form.category} onChange={set('category')} />
          <datalist id="category-options">
            {categories.map(c => <option key={c} value={c} />)}
          </datalist>
        </Field>
        <Field label="Purchase price (₹)">
          <input className="input" type="number" min="0" step="0.01" value={form.purchasePrice} onChange={set('purchasePrice')} />
        </Field>
        <Field label="Selling price (₹)">
          <input className="input" type="number" min="0" step="0.01" value={form.sellingPrice} onChange={set('sellingPrice')} />
        </Field>
        <Field label="Unit">
          <select className="input" value={form.unit} onChange={set('unit')}>
            {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </Field>
        <Field label="Minimum stock level" hint="Alerts show when stock falls to this level or below.">
          <input className="input" type="number" min="0" step="1" value={form.minStock} onChange={set('minStock')} />
        </Field>
      </form>
    </Modal>
  );
}
