'use client';

import * as React from 'react';
import { Plus, Pencil, Trash2, Check, X as XIcon } from 'lucide-react';
import { useStore, type ConfigKind } from '@/context/StoreContext';
import { PageHeader, Field, ErrorBox, Badge, ConfirmDialog } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import type { SectionKey } from '@/lib/types';
import type { MsgKey } from '@/lib/i18n';

const SECTION_ITEMS: { key: SectionKey; label: MsgKey }[] = [
  { key: 'employees', label: 'sys.sectionEmployees' },
  { key: 'salaryInfo', label: 'sys.sectionSalary' },
  { key: 'dailyRegister', label: 'sys.sectionRegister' },
  { key: 'transfers', label: 'sys.sectionTransfers' },
  { key: 'managerTransfers', label: 'sys.sectionManagerTransfers' },
];

export default function SystemPage() {
  const { t } = useStore();
  return (
    <>
      <PageHeader title={t('sys.title')} description={t('sys.desc')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ConfigListCard kind="category" title={t('sys.categories')} newLabel={t('sys.newCategory')} />
        <ConfigListCard kind="unit" title={t('sys.units')} newLabel={t('sys.newUnit')} />
        <SalaryCard />
        <SectionsCard />
      </div>
      <p className="mt-6 text-xs text-slate-500">{t('sys.essential')}</p>
    </>
  );
}

function ConfigListCard({ kind, title, newLabel }: { kind: ConfigKind; title: string; newLabel: string }) {
  const { data, saveConfigItem, toggleConfigItem, removeConfigItem, notify, t } = useStore();
  const items = kind === 'category' ? data.config.categories : data.config.units;
  const field = kind === 'category' ? 'category' : 'unit';
  const [newName, setNewName] = React.useState('');
  const [editId, setEditId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [toRemove, setToRemove] = React.useState<string | null>(null);

  const usage = (name: string) => data.products.filter(p => p[field] === name).length;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const err = saveConfigItem(kind, undefined, newName);
    if (err) return setError(err);
    setError(null);
    setNewName('');
    notify('success', t('sys.saved'));
  };

  const saveEdit = (id: string) => {
    const err = saveConfigItem(kind, id, editName);
    if (err) return setError(err);
    setError(null);
    setEditId(null);
    notify('success', t('sys.saved'));
  };

  const doRemove = (id: string) => {
    const item = items.find(i => i.id === id);
    const err = removeConfigItem(kind, id);
    setToRemove(null);
    if (err) return notify('error', err);
    if (item) notify('success', t('toast.categoryRemoved', { name: item.name }));
  };

  const removing = toRemove ? items.find(i => i.id === toRemove) : undefined;

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <form onSubmit={add} className="mt-4 flex gap-2">
        <input className="input" value={newName} onChange={e => setNewName(e.target.value)} placeholder={newLabel} aria-label={newLabel} />
        <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" /> {t('common.add')}</button>
      </form>
      <div className="mt-3"><ErrorBox message={error} /></div>

      <ul className="mt-3 divide-y divide-slate-100">
        {items.map(item => {
          const used = usage(item.name);
          return (
            <li key={item.id} className="flex flex-wrap items-center gap-2 py-3">
              {editId === item.id ? (
                <>
                  <input className="input flex-1" value={editName} onChange={e => setEditName(e.target.value)} aria-label={t('sys.rename')} />
                  <button type="button" className="btn-ghost px-2" onClick={() => saveEdit(item.id)} aria-label={t('common.save')}><Check className="h-4 w-4" /></button>
                  <button type="button" className="btn-ghost px-2" onClick={() => setEditId(null)} aria-label={t('common.cancel')}><XIcon className="h-4 w-4" /></button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium text-slate-900">{item.name}</span>
                  <Badge tone={item.enabled ? 'green' : 'slate'}>{item.enabled ? t('common.enabled') : t('common.disabled')}</Badge>
                  {used > 0 && <span className="text-xs text-slate-500">{t('sys.inUse', { n: formatNumber(used) })}</span>}
                  <button
                    type="button"
                    className="btn-secondary px-2 py-1 text-xs"
                    onClick={() => toggleConfigItem(kind, item.id, !item.enabled)}
                  >
                    {item.enabled ? t('sys.disable') : t('sys.enable')}
                  </button>
                  <button type="button" className="btn-ghost px-2" onClick={() => { setEditId(item.id); setEditName(item.name); }} aria-label={t('sys.rename')}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" className="btn-ghost px-2 text-red-600 hover:bg-red-50" onClick={() => setToRemove(item.id)} aria-label={t('sys.remove')}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {removing && (
        <ConfirmDialog
          title={t('sys.remove')}
          danger
          confirmLabel={t('sys.remove')}
          message={
            usage(removing.name) > 0
              ? t('sys.inUseWarn', { name: removing.name, n: formatNumber(usage(removing.name)) })
              : `${removing.name}?`
          }
          onCancel={() => setToRemove(null)}
          onConfirm={() => doRemove(removing.id)}
        />
      )}
    </section>
  );
}

function SalaryCard() {
  const { data, saveSalaryConfig, saveGrade, removeGrade, notify, t } = useStore();
  const cfg = data.config.salary;
  const [defaultSalary, setDefaultSalary] = React.useState(String(cfg.defaultSalary));
  const [adminCanEdit, setAdminCanEdit] = React.useState(cfg.adminCanEdit);
  const [managerCanView, setManagerCanView] = React.useState(cfg.managerCanView);
  const [error, setError] = React.useState<string | null>(null);
  const [grade, setGrade] = React.useState({ name: '', min: '', max: '' });
  const [gradeError, setGradeError] = React.useState<string | null>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const err = saveSalaryConfig({
      defaultSalary: defaultSalary.trim() === '' ? NaN : Number(defaultSalary),
      adminCanEdit,
      managerCanView,
    });
    if (err) return setError(err);
    setError(null);
    notify('success', t('sys.saved'));
  };

  const addGrade = (e: React.FormEvent) => {
    e.preventDefault();
    const err = saveGrade({ name: grade.name, min: Number(grade.min), max: Number(grade.max) });
    if (err) return setGradeError(err);
    setGradeError(null);
    setGrade({ name: '', min: '', max: '' });
    notify('success', t('sys.gradeSaved'));
  };

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">{t('sys.salary')}</h2>
      <form onSubmit={save} className="mt-4 space-y-4">
        <ErrorBox message={error} />
        <Field label={t('sys.defaultSalary')}>
          <input className="input" type="number" min="0" step="1" value={defaultSalary} onChange={e => setDefaultSalary(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={adminCanEdit} onChange={e => setAdminCanEdit(e.target.checked)} />
          {t('sys.adminCanEdit')}
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={managerCanView} onChange={e => setManagerCanView(e.target.checked)} />
          {t('sys.managerCanView')}
        </label>
        <button type="submit" className="btn-primary">{t('common.save')}</button>
      </form>

      <h3 className="mt-6 text-sm font-semibold text-slate-900">{t('sys.grades')}</h3>
      <ul className="mt-2 divide-y divide-slate-100">
        {cfg.grades.map(g => (
          <li key={g.id} className="flex items-center justify-between gap-2 py-2 text-sm">
            <span className="text-slate-900">{g.name}</span>
            <span className="text-slate-500">{formatNumber(g.min)} – {formatNumber(g.max)}</span>
            <button type="button" className="btn-ghost px-2 text-red-600 hover:bg-red-50" onClick={() => removeGrade(g.id)} aria-label={t('sys.remove')}>
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={addGrade} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
        <ErrorBox message={gradeError} />
        <input className="input sm:col-span-4" placeholder={t('sys.gradeName')} value={grade.name} onChange={e => setGrade(g => ({ ...g, name: e.target.value }))} />
        <input className="input" type="number" placeholder={t('sys.gradeMin')} value={grade.min} onChange={e => setGrade(g => ({ ...g, min: e.target.value }))} />
        <input className="input" type="number" placeholder={t('sys.gradeMax')} value={grade.max} onChange={e => setGrade(g => ({ ...g, max: e.target.value }))} />
        <button type="submit" className="btn-secondary sm:col-span-2"><Plus className="h-4 w-4" /> {t('sys.addGrade')}</button>
      </form>
    </section>
  );
}

function SectionsCard() {
  const { data, setSection, notify, t } = useStore();
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">{t('sys.sections')}</h2>
      <ul className="mt-4 divide-y divide-slate-100">
        {SECTION_ITEMS.map(s => {
          const on = data.config.sections[s.key];
          return (
            <li key={s.key} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{t(s.label)}</p>
                <p className="text-xs text-slate-500">{on ? t('sys.sectionOn') : t('sys.sectionOff')}</p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={on}
                  onChange={e => {
                    setSection(s.key, e.target.checked);
                    notify('success', t('toast.sectionUpdated', { name: t(s.label) }));
                  }}
                  aria-label={t(s.label)}
                />
                <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-indigo-600 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
