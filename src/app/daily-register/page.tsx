'use client';

import * as React from 'react';
import { Download, Printer, ClipboardList } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, EmptyState } from '@/components/ui';
import { formatDate, formatNumber, todayISO, downloadCSV } from '@/lib/format';
import { dayRow } from '@/lib/stock';

const HEADERS = [
  'Date',
  'Shop',
  'Product',
  'Opening stock',
  'Stock added',
  'Transfer in',
  'Stock sold',
  'Damaged stock',
  'Transfer out',
  'Closing stock',
];

export default function DailyRegisterPage() {
  const { data, notify } = useStore();
  const [shopFilter, setShopFilter] = React.useState('all');
  const [date, setDate] = React.useState(todayISO());

  const rows = React.useMemo(() => {
    const shops = shopFilter === 'all' ? data.shops : data.shops.filter(s => s.id === shopFilter);
    return shops.flatMap(shop =>
      data.products.map(product => ({
        shop,
        product,
        ...dayRow(data, shop.id, product.id, date),
      })),
    );
  }, [data, shopFilter, date]);

  const exportCSV = () => {
    const body = rows.map(r => [
      formatDate(date),
      r.shop.name,
      r.product.name,
      r.opening,
      r.added,
      r.transferIn,
      r.sold,
      r.damaged,
      r.transferOut,
      r.closing,
    ]);
    downloadCSV(`daily-stock-register-${date}.csv`, [HEADERS, ...body]);
    notify('success', 'CSV exported.');
  };

  return (
    <>
      <PageHeader
        title="Daily Stock Register"
        description="Opening, movements and closing stock for each shop and product on the selected date."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={exportCSV} disabled={rows.length === 0}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </button>
          </>
        }
      />

      <div className="card no-print mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="shop-filter">Shop</label>
          <select id="shop-filter" className="input" value={shopFilter} onChange={e => setShopFilter(e.target.value)}>
            <option value="all">All shops</option>
            {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="date-filter">Date</label>
          <input id="date-filter" type="date" className="input" value={date} onChange={e => e.target.value && setDate(e.target.value)} />
        </div>
        <div className="flex items-end">
          <button type="button" className="btn-ghost" onClick={() => setDate(todayISO())}>Go to today</button>
        </div>
      </div>

      <div className="mb-3 text-sm text-slate-500">
        Showing <span className="font-medium text-slate-900">{formatNumber(rows.length)}</span> rows for{' '}
        <span className="font-medium text-slate-900">{formatDate(date)}</span>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No data to show" description="Add products and shops to see the daily register." />
      ) : (
        <div className="card print-area overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                {HEADERS.map(h => (
                  <th key={h} className={`th ${h !== 'Date' && h !== 'Shop' && h !== 'Product' ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(r => (
                <tr key={`${r.shop.id}-${r.product.id}`} className="hover:bg-slate-50">
                  <td className="td">{formatDate(date)}</td>
                  <td className="td">{r.shop.name}</td>
                  <td className="td font-medium text-slate-900">{r.product.name}</td>
                  <td className="td text-right">{formatNumber(r.opening)}</td>
                  <td className="td text-right text-emerald-600">{formatNumber(r.added)}</td>
                  <td className="td text-right text-emerald-600">{formatNumber(r.transferIn)}</td>
                  <td className="td text-right text-indigo-600">{formatNumber(r.sold)}</td>
                  <td className="td text-right text-red-600">{formatNumber(r.damaged)}</td>
                  <td className="td text-right text-amber-700">{formatNumber(r.transferOut)}</td>
                  <td className="td text-right font-semibold text-slate-900">{formatNumber(r.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
