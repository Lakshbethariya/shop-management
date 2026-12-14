'use client';

import * as React from 'react';
import { Download, Printer, ClipboardList } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, EmptyState } from '@/components/ui';
import { formatDate, formatNumber, todayISO, downloadCSV } from '@/lib/format';
import { dayRow } from '@/lib/stock';

export default function DailyRegisterPage() {
  const { data, notify, t, shopsInScope, currentUser } = useStore();
  const [shopFilter, setShopFilter] = React.useState('all');
  const [date, setDate] = React.useState(todayISO());
  const shopLocked = currentUser?.role === 'manager';
  const effectiveFilter = shopLocked ? shopsInScope[0]?.id ?? 'all' : shopFilter;

  const headers = [
    t('col.date'),
    t('col.shop'),
    t('col.product'),
    t('col.opening'),
    t('col.added'),
    t('col.transferIn'),
    t('col.sold'),
    t('col.damaged'),
    t('col.transferOut'),
    t('col.closing'),
  ];

  const rows = React.useMemo(() => {
    const shops = effectiveFilter === 'all' ? shopsInScope : shopsInScope.filter(s => s.id === effectiveFilter);
    return shops.flatMap(shop =>
      data.products.map(product => ({
        shop,
        product,
        ...dayRow(data, shop.id, product.id, date),
      })),
    );
  }, [data, shopsInScope, effectiveFilter, date]);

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
    downloadCSV(`daily-stock-register-${date}.csv`, [headers, ...body]);
    notify('success', t('reg.csvExported'));
  };

  return (
    <>
      <PageHeader
        title={t('reg.title')}
        description={t('reg.desc')}
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={exportCSV} disabled={rows.length === 0}>
              <Download className="h-4 w-4" /> {t('reg.exportCsv')}
            </button>
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> {t('reg.print')}
            </button>
          </>
        }
      />

      <div className="card no-print mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="shop-filter">{t('reg.shop')}</label>
          <select
            id="shop-filter"
            className="input"
            value={effectiveFilter}
            disabled={shopLocked}
            onChange={e => setShopFilter(e.target.value)}
          >
            {!shopLocked && <option value="all">{t('reg.allShops')}</option>}
            {shopsInScope.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="date-filter">{t('reg.date')}</label>
          <input id="date-filter" type="date" className="input" value={date} onChange={e => e.target.value && setDate(e.target.value)} />
        </div>
        <div className="flex items-end">
          <button type="button" className="btn-ghost" onClick={() => setDate(todayISO())}>{t('reg.today')}</button>
        </div>
      </div>

      <div className="mb-3 text-sm text-slate-500">
        {t('reg.showing', { n: formatNumber(rows.length), date: formatDate(date) })}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title={t('reg.noData')} description={t('reg.noDataText')} />
      ) : (
        <div className="card print-area overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                {headers.map((h, i) => (
                  <th key={h} className={`th ${i > 2 ? 'text-right' : ''}`}>{h}</th>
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
