'use client';

import * as React from 'react';
import { Plus, Pencil, Trash2, Users, Phone } from 'lucide-react';
import { useStore, type EmployeeInput } from '@/context/StoreContext';
import { PageHeader, Modal, ConfirmDialog, Field, ErrorBox, EmptyState, Badge } from '@/components/ui';
import { formatINR } from '@/lib/format';
import type { Employee } from '@/lib/types';

export default function EmployeesPage() {
  const { data, shopById, deleteEmployee, notify, t, can, shopsInScope, config } = useStore();
  const [editing, setEditing] = React.useState<Employee | 'new' | null>(null);
  const [toDelete, setToDelete] = React.useState<Employee | null>(null);
  const canManage = can('employees.manage');
  const showSalary = can('salary.view');

  const scopeIds = new Set(shopsInScope.map(s => s.id));
  const employees = data.employees.filter(e => scopeIds.has(e.shopId));
  const gradeName = (id?: string) => config.salary.grades.find(g => g.id === id)?.name ?? t('emp.noGrade');

  return (
    <>
      <PageHeader
        title={t('emp.title')}
        description={t('emp.desc')}
        actions={
          canManage ? (
            <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" /> {t('emp.add')}
            </button>
          ) : undefined
        }
      />

      {!canManage && <p className="mb-4 rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-600">{t('emp.readOnly')}</p>}
      {!showSalary && <p className="mb-4 text-xs text-slate-500">{t('emp.salaryHidden')}</p>}

      {employees.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('emp.noEmp')}
          description={t('emp.noEmpText')}
          action={canManage ? <button type="button" className="btn-primary" onClick={() => setEditing('new')}>{t('emp.add')}</button> : undefined}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">{t('emp.colName')}</th>
                <th className="th">{t('emp.colShop')}</th>
                <th className="th">{t('emp.colPhone')}</th>
                {showSalary && <th className="th text-right">{t('emp.colSalary')}</th>}
                {showSalary && <th className="th">{t('emp.colGrade')}</th>}
                <th className="th">{t('emp.colStatus')}</th>
                {canManage && <th className="th text-right">{t('common.actions')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map(e => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-900">{e.name}</td>
                  <td className="td">{shopById.get(e.shopId)?.name ?? t('common.notAssigned')}</td>
                  <td className="td">
                    <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" />{e.phone}</span>
                  </td>
                  {showSalary && <td className="td text-right">{formatINR(e.monthlySalary)}</td>}
                  {showSalary && <td className="td">{gradeName(e.grade)}</td>}
                  <td className="td">
                    <Badge tone={e.status === 'Active' ? 'green' : 'slate'}>
                      {e.status === 'Active' ? t('common.active') : t('common.inactive')}
                    </Badge>
                  </td>
                  {canManage && (
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost px-2" onClick={() => setEditing(e)} aria-label={t('emp.editAria', { name: e.name })}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" className="btn-ghost px-2 text-red-600 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label={t('emp.deleteAria', { name: e.name })}>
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

      {editing && <EmployeeForm employee={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}

      {toDelete && (
        <ConfirmDialog
          title={t('emp.deleteTitle')}
          danger
          confirmLabel={t('emp.deleteBtn')}
          message={t('emp.deleteMsg', { name: toDelete.name })}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteEmployee(toDelete.id);
            notify('success', t('emp.removed', { name: toDelete.name }));
            setToDelete(null);
          }}
        />
      )}
    </>
  );
}

function EmployeeForm({ employee, onClose }: { employee?: Employee; onClose: () => void }) {
  const { saveEmployee, notify, t, shopsInScope, can, config } = useStore();
  const canEditSalary = can('salary.edit');
  const [form, setForm] = React.useState({
    name: employee?.name ?? '',
    shopId: employee?.shopId ?? shopsInScope[0]?.id ?? '',
    phone: employee?.phone ?? '',
    monthlySalary: employee ? String(employee.monthlySalary) : String(config.salary.defaultSalary),
    grade: employee?.grade ?? '',
    status: (employee?.status ?? 'Active') as Employee['status'],
  });
  const [error, setError] = React.useState<string | null>(null);
  const selectedGrade = config.salary.grades.find(g => g.id === form.grade);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: EmployeeInput = {
      id: employee?.id,
      name: form.name,
      shopId: form.shopId,
      phone: form.phone,
      monthlySalary: form.monthlySalary.trim() === '' ? NaN : Number(form.monthlySalary),
      status: form.status,
      grade: form.grade || undefined,
    };
    const err = saveEmployee(input);
    if (err) {
      setError(err);
      return;
    }
    notify('success', employee ? t('emp.updated') : t('emp.added'));
    onClose();
  };

  return (
    <Modal
      title={employee ? t('emp.formEdit') : t('emp.formAdd')}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" form="employee-form" className="btn-primary">{employee ? t('common.save') : t('emp.formAdd')}</button>
        </>
      }
    >
      <ErrorBox message={error} />
      <form id="employee-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label={t('emp.name')}>
            <input className="input" value={form.name} onChange={set('name')} />
          </Field>
        </div>
        <Field label={t('emp.shop')}>
          <select className="input" value={form.shopId} onChange={set('shopId')}>
            {shopsInScope.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label={t('emp.phone')}>
          <input className="input" type="tel" value={form.phone} onChange={set('phone')} placeholder="+91 98xxx xxxxx" />
        </Field>
        {canEditSalary ? (
          <>
            <Field label={t('emp.grade')} hint={selectedGrade ? t('emp.gradeRange', { min: formatINR(selectedGrade.min), max: formatINR(selectedGrade.max) }) : undefined}>
              <select className="input" value={form.grade} onChange={set('grade')}>
                <option value="">{t('emp.noGrade')}</option>
                {config.salary.grades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
            <Field label={t('emp.salary')}>
              <input className="input" type="number" min="0" step="1" value={form.monthlySalary} onChange={set('monthlySalary')} />
            </Field>
          </>
        ) : (
          <p className="text-xs text-slate-500 sm:col-span-2">{t('emp.salaryHint')}</p>
        )}
        <Field label={t('emp.status')}>
          <select className="input" value={form.status} onChange={set('status')}>
            <option value="Active">{t('common.active')}</option>
            <option value="Inactive">{t('common.inactive')}</option>
          </select>
        </Field>
      </form>
    </Modal>
  );
}
