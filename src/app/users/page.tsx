'use client';

import * as React from 'react';
import { Plus, Pencil, KeyRound, ShieldCheck } from 'lucide-react';
import { useStore, type UserInput } from '@/context/StoreContext';
import { PageHeader, Modal, ConfirmDialog, Field, ErrorBox, Badge } from '@/components/ui';
import type { Role, User } from '@/lib/types';
import type { MsgKey } from '@/lib/i18n';

const ROLE_KEY: Record<Role, MsgKey> = {
  super_admin: 'role.super_admin',
  admin: 'role.admin',
  manager: 'role.manager',
};

export default function UsersPage() {
  const { data, shopById, t, notify, resetUserPassword } = useStore();
  const [editing, setEditing] = React.useState<User | 'new' | null>(null);
  const [toReset, setToReset] = React.useState<User | null>(null);

  return (
    <>
      <PageHeader
        title={t('users.title')}
        description={t('users.desc')}
        actions={
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" /> {t('users.add')}
          </button>
        }
      />

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">{t('users.colName')}</th>
              <th className="th">{t('users.colEmail')}</th>
              <th className="th">{t('users.colRole')}</th>
              <th className="th">{t('users.colShop')}</th>
              <th className="th">{t('users.colStatus')}</th>
              <th className="th text-right">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.users.map(u => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-900">
                  <span className="inline-flex items-center gap-2">
                    {u.name}
                    {u.protected && <ShieldCheck className="h-4 w-4 text-indigo-600" aria-label={t('common.protected')} />}
                  </span>
                </td>
                <td className="td">{u.email}</td>
                <td className="td">{t(ROLE_KEY[u.role])}</td>
                <td className="td">{u.shopId ? shopById.get(u.shopId)?.name : '—'}</td>
                <td className="td">
                  <Badge tone={u.active ? 'green' : 'slate'}>{u.active ? t('common.active') : t('common.inactive')}</Badge>
                </td>
                <td className="td">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      className="btn-ghost px-2 disabled:opacity-40"
                      disabled={!!u.protected}
                      onClick={() => setEditing(u)}
                      aria-label={t('users.edit')}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost px-2 disabled:opacity-40"
                      disabled={!!u.protected}
                      onClick={() => setToReset(u)}
                      aria-label={t('users.resetPw')}
                    >
                      <KeyRound className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">{t('users.protectedNote')}</p>

      {editing && <UserForm user={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}

      {toReset && (
        <ConfirmDialog
          title={t('users.resetTitle')}
          confirmLabel={t('users.resetBtn')}
          message={t('users.resetMsg', { name: toReset.name })}
          onCancel={() => setToReset(null)}
          onConfirm={() => {
            const err = resetUserPassword(toReset.id);
            if (err) notify('error', err);
            else notify('success', t('toast.passwordReset', { name: toReset.name }));
            setToReset(null);
          }}
        />
      )}
    </>
  );
}

function UserForm({ user, onClose }: { user?: User; onClose: () => void }) {
  const { data, saveUser, notify, t } = useStore();
  const [form, setForm] = React.useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    role: (user?.role === 'manager' ? 'manager' : 'admin') as 'admin' | 'manager',
    shopId: user?.shopId ?? data.shops[0]?.id ?? '',
    active: user?.active ?? true,
  });
  const [error, setError] = React.useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: UserInput = {
      id: user?.id,
      name: form.name,
      email: form.email,
      role: form.role,
      shopId: form.role === 'manager' ? form.shopId : null,
      active: form.active,
    };
    const err = saveUser(input);
    if (err) {
      setError(err);
      return;
    }
    notify('success', t('users.saved'));
    onClose();
  };

  return (
    <Modal
      title={user ? t('users.formEdit') : t('users.formAdd')}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" form="user-form" className="btn-primary">{user ? t('common.save') : t('users.formAdd')}</button>
        </>
      }
    >
      <ErrorBox message={error} />
      <form id="user-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label={t('users.fullName')}>
            <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label={t('login.username')}>
            <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </Field>
        </div>
        <Field label={t('users.role')}>
          <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as 'admin' | 'manager' }))}>
            <option value="admin">{t('users.roleAdmin')}</option>
            <option value="manager">{t('users.roleManager')}</option>
          </select>
        </Field>
        <Field label={t('users.assignedShop')}>
          <select
            className="input"
            value={form.shopId}
            disabled={form.role !== 'manager'}
            onChange={e => setForm(f => ({ ...f, shopId: e.target.value }))}
          >
            {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
          <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
          {t('users.active')}
        </label>
        {!user && <p className="text-xs text-slate-500 sm:col-span-2">{t('users.passwordNote')}</p>}
      </form>
    </Modal>
  );
}
