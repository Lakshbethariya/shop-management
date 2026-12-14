'use client';

import * as React from 'react';
import { Plus, Pencil, Trash2, Users, Phone } from 'lucide-react';
import { useStore, type EmployeeInput } from '@/context/StoreContext';
import { PageHeader, Modal, ConfirmDialog, Field, ErrorBox, EmptyState, Badge } from '@/components/ui';
import { formatINR } from '@/lib/format';
import type { Employee } from '@/lib/types';

export default function EmployeesPage() {
  const { data, shopById, deleteEmployee, notify } = useStore();
  const [editing, setEditing] = React.useState<Employee | 'new' | null>(null);
  const [toDelete, setToDelete] = React.useState<Employee | null>(null);

  return (
    <>
      <PageHeader
        title="Employees"
        description="Basic staff records. Payroll is not calculated in this prototype."
        actions={
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" /> Add employee
          </button>
        }
      />

      {data.employees.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No employees yet"
          description="Add employees and assign them to a shop."
          action={<button type="button" className="btn-primary" onClick={() => setEditing('new')}>Add employee</button>}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Name</th>
                <th className="th">Assigned shop</th>
                <th className="th">Phone</th>
                <th className="th text-right">Monthly salary</th>
                <th className="th">Status</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.employees.map(e => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-900">{e.name}</td>
                  <td className="td">{shopById.get(e.shopId)?.name ?? 'Unassigned'}</td>
                  <td className="td">
                    <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" />{e.phone}</span>
                  </td>
                  <td className="td text-right">{formatINR(e.monthlySalary)}</td>
                  <td className="td">
                    <Badge tone={e.status === 'Active' ? 'green' : 'slate'}>{e.status}</Badge>
                  </td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <button type="button" className="btn-ghost px-2" onClick={() => setEditing(e)} aria-label={`Edit ${e.name}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" className="btn-ghost px-2 text-red-600 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label={`Delete ${e.name}`}>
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

      {editing && <EmployeeForm employee={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}

      {toDelete && (
        <ConfirmDialog
          title="Delete employee?"
          danger
          confirmLabel="Delete employee"
          message={`Remove ${toDelete.name} from the employee list? This cannot be undone.`}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteEmployee(toDelete.id);
            notify('success', `${toDelete.name} removed.`);
            setToDelete(null);
          }}
        />
      )}
    </>
  );
}

function EmployeeForm({ employee, onClose }: { employee?: Employee; onClose: () => void }) {
  const { data, saveEmployee, notify } = useStore();
  const [form, setForm] = React.useState({
    name: employee?.name ?? '',
    shopId: employee?.shopId ?? data.shops[0]?.id ?? '',
    phone: employee?.phone ?? '',
    monthlySalary: employee ? String(employee.monthlySalary) : '',
    status: (employee?.status ?? 'Active') as Employee['status'],
  });
  const [error, setError] = React.useState<string | null>(null);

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
    };
    const err = saveEmployee(input);
    if (err) {
      setError(err);
      return;
    }
    notify('success', employee ? 'Employee updated.' : 'Employee added.');
    onClose();
  };

  return (
    <Modal
      title={employee ? 'Edit employee' : 'Add employee'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="employee-form" className="btn-primary">{employee ? 'Save changes' : 'Add employee'}</button>
        </>
      }
    >
      <ErrorBox message={error} />
      <form id="employee-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Employee name">
            <input className="input" value={form.name} onChange={set('name')} />
          </Field>
        </div>
        <Field label="Assigned shop">
          <select className="input" value={form.shopId} onChange={set('shopId')}>
            {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Phone number">
          <input className="input" type="tel" value={form.phone} onChange={set('phone')} placeholder="+91 98xxx xxxxx" />
        </Field>
        <Field label="Monthly salary (₹)">
          <input className="input" type="number" min="0" step="1" value={form.monthlySalary} onChange={set('monthlySalary')} />
        </Field>
        <Field label="Status">
          <select className="input" value={form.status} onChange={set('status')}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </Field>
      </form>
    </Modal>
  );
}
