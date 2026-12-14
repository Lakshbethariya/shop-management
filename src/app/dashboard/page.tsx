'use client';

import Link from 'next/link';
import { Store, Package, Boxes, PackagePlus, ShoppingCart, AlertTriangle, ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, StatCard, EmptyState, Badge } from '@/components/ui';
import { formatINR, formatNumber, formatDateTime, todayISO } from '@/lib/format';
import { MOVEMENT_LABEL, MOVEMENT_TONE } from '@/lib/stock';

export default function DashboardPage() {
  const { data, stockOf, productById, shopById } = useStore();
  const today = todayISO();

  const stockRows = data.shops.flatMap(shop =>
    data.products.map(product => ({ shop, product, stock: stockOf(shop.id, product.id) })),
  );
  const totalUnits = stockRows.reduce((sum, r) => sum + r.stock, 0);
  const lowStock = stockRows
    .filter(r => r.stock <= r.product.minStock)
    .sort((a, b) => a.stock - b.stock);

  const todayMovements = data.movements.filter(m => m.date === today);
  const todayAdded = todayMovements
    .filter(m => m.type === 'ADD')
    .reduce((sum, m) => sum + m.quantity, 0);
  const todaySales = todayMovements.filter(m => m.type === 'SALE');
  const todayUnitsSold = todaySales.reduce((sum, m) => sum + m.quantity, 0);
  const todaySalesValue = todaySales.reduce(
    (sum, m) => sum + m.quantity * (productById.get(m.productId)?.sellingPrice ?? 0),
    0,
  );

  const shopSummary = data.shops.map(shop => {
    const rows = stockRows.filter(r => r.shop.id === shop.id);
    return {
      shop,
      units: rows.reduce((sum, r) => sum + r.stock, 0),
      value: rows.reduce((sum, r) => sum + r.stock * r.product.purchasePrice, 0),
      low: rows.filter(r => r.stock <= r.product.minStock).length,
    };
  });

  const recent = [...data.movements]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);

  return (
    <>
      <PageHeader title="Dashboard" description={`Overview for ${shopById.size} shops`} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        <StatCard label="Total shops" value={formatNumber(data.shops.length)} icon={Store} />
        <StatCard label="Total products" value={formatNumber(data.products.length)} icon={Package} />
        <StatCard
          label="Total stock quantity"
          value={formatNumber(totalUnits)}
          hint="Units across all shops"
          icon={Boxes}
        />
        <StatCard
          label="Today's stock additions"
          value={formatNumber(todayAdded)}
          hint="Units added today"
          icon={PackagePlus}
          tone="green"
        />
        <StatCard
          label="Today's sales"
          value={formatINR(todaySalesValue)}
          hint={`${formatNumber(todayUnitsSold)} units sold today`}
          icon={ShoppingCart}
          tone="amber"
        />
        <StatCard
          label="Low-stock products"
          value={formatNumber(lowStock.length)}
          hint="Shop and product pairs at or below minimum"
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Shop-wise stock summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Shop</th>
                  <th className="th">Manager</th>
                  <th className="th text-right">Units</th>
                  <th className="th text-right">Stock value</th>
                  <th className="th text-right">Low stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shopSummary.map(s => (
                  <tr key={s.shop.id}>
                    <td className="td font-medium text-slate-900">{s.shop.name}</td>
                    <td className="td">{s.shop.managerName}</td>
                    <td className="td text-right">{formatNumber(s.units)}</td>
                    <td className="td text-right">{formatINR(s.value)}</td>
                    <td className="td text-right">
                      {s.low > 0 ? <Badge tone="red">{s.low}</Badge> : <Badge tone="green">0</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-xs text-slate-500">Stock value is calculated at purchase price.</p>
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Low-stock products</h2>
            <Link href="/stock" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
              Manage stock <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={Boxes} title="Stock levels look good" description="No product is at or below its minimum stock level." />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.map(r => (
                <li key={`${r.shop.id}-${r.product.id}`} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{r.product.name}</p>
                    <p className="text-xs text-slate-500">{r.shop.name}</p>
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <span className="font-semibold text-red-600">
                      {formatNumber(r.stock)} {r.product.unit}
                    </span>
                    <p className="text-xs text-slate-500">min {formatNumber(r.product.minStock)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Recent stock activity</h2>
        </div>
        {recent.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Boxes} title="No activity yet" description="Stock additions, sales, damages and transfers will appear here." />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map(m => {
              const product = productById.get(m.productId);
              const shop = shopById.get(m.shopId);
              return (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <Badge tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Badge>
                    <span className="text-slate-900">
                      {product?.name ?? 'Deleted product'} <span className="text-slate-500">at {shop?.name}</span>
                    </span>
                  </div>
                  <div className="text-right text-slate-500">
                    <span className="font-medium text-slate-900">{formatNumber(m.quantity)}</span> {product?.unit} ·{' '}
                    {formatDateTime(m.createdAt)}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
