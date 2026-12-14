import type { SystemConfig, User } from './types';

/**
 * Permission checks used by the store (actions) and the route guard.
 * Prototype only: these run in the browser, so they are not real security.
 */
export type Perm =
  | 'dashboard.view'
  | 'shops.manage'
  | 'products.view'
  | 'products.manage'
  | 'stock.record'
  | 'register.view'
  | 'transfers.use'
  | 'employees.view'
  | 'employees.manage'
  | 'salary.view'
  | 'salary.edit'
  | 'settings.view'
  | 'settings.reset'
  | 'users.manage'
  | 'system.config';

export function hasPerm(user: User | null, perm: Perm, cfg: SystemConfig): boolean {
  if (!user || !user.active) return false;
  if (user.role === 'super_admin') return true;

  const admin = user.role === 'admin';
  const manager = user.role === 'manager';
  const s = cfg.sections;

  switch (perm) {
    case 'dashboard.view':
    case 'products.view':
    case 'stock.record':
      return true;
    case 'register.view':
      return s.dailyRegister;
    case 'employees.view':
      return s.employees;
    case 'shops.manage':
    case 'products.manage':
      return admin;
    case 'employees.manage':
      return admin && s.employees;
    case 'transfers.use':
      return s.transfers && (admin || (manager && s.managerTransfers));
    case 'salary.view':
      return s.salaryInfo && (admin || (manager && cfg.salary.managerCanView));
    case 'salary.edit':
      return admin && s.salaryInfo && s.employees && cfg.salary.adminCanEdit;
    case 'settings.view':
      return admin;
    default:
      // settings.reset, users.manage, system.config: Super Admin only
      return false;
  }
}

/** Shops a user may see. Managers see only their assigned shop. */
export function scopeShopIds(user: User | null, allShopIds: string[]): string[] {
  if (!user) return [];
  if (user.role === 'manager') return user.shopId && allShopIds.includes(user.shopId) ? [user.shopId] : [];
  return allShopIds;
}
