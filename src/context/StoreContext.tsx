'use client';

import * as React from 'react';
import type { AppData, ConfigItem, Employee, Movement, MovementType, Product, SectionKey, Shop, SystemConfig, User } from '@/lib/types';
import { buildStockMap, stockKey } from '@/lib/stock';
import { createSampleData, DEMO_PASSWORD } from '@/lib/mockData';
import {
  loadAppData,
  saveAppData,
  loadLang,
  saveLang,
  loadSession,
  saveSession,
  type LoadStatus,
} from '@/lib/storage';
import { translate, type Lang, type MsgKey } from '@/lib/i18n';
import { hasPerm, scopeShopIds, type Perm } from '@/lib/permissions';
import { todayISO, uid } from '@/lib/format';

export type ToastType = 'success' | 'error' | 'info';
export type Toast = { id: string; type: ToastType; message: string };
type Vars = Record<string, string | number>;
type TFn = (key: MsgKey, vars?: Vars) => string;

export type ShopInput = { id?: string; name: string; managerName: string; address: string };
export type ProductInput = {
  id?: string;
  name: string;
  sku: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  unit: string;
  minStock: number;
};
export type EmployeeInput = {
  id?: string;
  name: string;
  shopId: string;
  phone: string;
  monthlySalary: number;
  status: Employee['status'];
  grade?: string;
};
export type UserInput = {
  id?: string;
  name: string;
  email: string;
  role: 'admin' | 'manager';
  shopId: string | null;
  active: boolean;
};
export type ConfigKind = 'category' | 'unit';
export type SalaryInput = { defaultSalary: number; adminCanEdit: boolean; managerCanView: boolean };
export type GradeInput = { id?: string; name: string; min: number; max: number };

type StoreValue = {
  data: AppData;
  config: SystemConfig;
  stockMap: Record<string, number>;
  shopById: Map<string, Shop>;
  productById: Map<string, Product>;
  stockOf: (shopId: string, productId: string) => number;
  storageStatus: LoadStatus;
  toasts: Toast[];
  dismissToast: (id: string) => void;
  notify: (type: ToastType, message: string) => void;
  // language
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: TFn;
  // session and permissions
  currentUser: User | null;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  can: (perm: Perm) => boolean;
  sectionOn: (key: SectionKey) => boolean;
  /** Shops the logged-in user may see (managers: only their shop) */
  shopsInScope: Shop[];
  // stock
  addStock: (shopId: string, productId: string, qty: number, note: string) => string | null;
  recordSale: (shopId: string, productId: string, qty: number, note: string) => string | null;
  recordDamage: (shopId: string, productId: string, qty: number, note: string) => string | null;
  transferStock: (fromId: string, toId: string, productId: string, qty: number, note: string) => string | null;
  // master data
  saveShop: (input: ShopInput) => string | null;
  saveProduct: (input: ProductInput) => string | null;
  deleteProduct: (id: string) => void;
  saveEmployee: (input: EmployeeInput) => string | null;
  deleteEmployee: (id: string) => void;
  // system configuration (Super Admin)
  saveConfigItem: (kind: ConfigKind, id: string | undefined, name: string) => string | null;
  toggleConfigItem: (kind: ConfigKind, id: string, enabled: boolean) => void;
  removeConfigItem: (kind: ConfigKind, id: string) => string | null;
  saveSalaryConfig: (input: SalaryInput) => string | null;
  saveGrade: (input: GradeInput) => string | null;
  removeGrade: (id: string) => void;
  setSection: (key: SectionKey, enabled: boolean) => void;
  // users (Super Admin)
  saveUser: (input: UserInput) => string | null;
  resetUserPassword: (id: string) => string | null;
  resetDemoData: () => void;
};

const StoreContext = React.createContext<StoreValue | null>(null);

const isWholeQty = (qty: number) => Number.isInteger(qty) && qty > 0;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<AppData | null>(null);
  const [ready, setReady] = React.useState(false);
  const [storageStatus, setStorageStatus] = React.useState<LoadStatus>('sample');
  const [lang, setLangState] = React.useState<Lang>('en');
  const [sessionId, setSessionId] = React.useState<string | null>(null);
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const dismissToast = React.useCallback((id: string) => {
    setToasts(list => list.filter(t => t.id !== id));
  }, []);

  const notify = React.useCallback(
    (type: ToastType, message: string) => {
      const id = uid();
      setToasts(list => [...list.slice(-3), { id, type, message }]);
      window.setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast],
  );

  // Load saved data, language and session once on the client.
  React.useEffect(() => {
    const result = loadAppData(createSampleData);
    const savedLang = loadLang();
    setData(result.data);
    setStorageStatus(result.status);
    setLangState(savedLang);
    setSessionId(loadSession());
    setReady(true);
    if (result.status === 'invalid') notify('error', translate(savedLang, 'toast.dataInvalid'));
  }, [notify]);

  // Persist every change, but only after the initial load so saved values are never overwritten early.
  React.useEffect(() => {
    if (!ready || !data) return;
    if (!saveAppData(data)) notify('error', translate(lang, 'toast.saveFailed'));
  }, [data, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (ready) saveLang(lang);
    document.documentElement.lang = lang;
  }, [lang, ready]);

  React.useEffect(() => {
    if (ready) saveSession(sessionId);
  }, [sessionId, ready]);

  // A session pointing at a deleted or deactivated user is cleared.
  React.useEffect(() => {
    if (!ready || !data || !sessionId) return;
    const u = data.users.find(x => x.id === sessionId);
    if (!u || !u.active) setSessionId(null);
  }, [ready, data, sessionId]);

  const stockMap = React.useMemo(() => (data ? buildStockMap(data) : {}), [data]);
  const shopById = React.useMemo(
    () => new Map<string, Shop>((data?.shops ?? []).map(s => [s.id, s] as const)),
    [data],
  );
  const productById = React.useMemo(
    () => new Map<string, Product>((data?.products ?? []).map(p => [p.id, p] as const)),
    [data],
  );
  const currentUser = React.useMemo(
    () => (data && sessionId ? data.users.find(u => u.id === sessionId && u.active) ?? null : null),
    [data, sessionId],
  );

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        {translate(lang, 'common.loading')}
      </div>
    );
  }

  // ---- helpers (data is loaded from here on) ----
  const t: TFn = (key, vars) => translate(lang, key, vars);
  const config = data.config;
  const can = (perm: Perm) => hasPerm(currentUser, perm, config);
  const sectionOn = (key: SectionKey) => currentUser?.role === 'super_admin' || config.sections[key];
  const scopedIds = scopeShopIds(currentUser, data.shops.map(s => s.id));
  const shopsInScope = data.shops.filter(s => scopedIds.includes(s.id));
  const available = (shopId: string, productId: string) => stockMap[stockKey(shopId, productId)] ?? 0;

  const commit = (fn: (prev: AppData) => AppData) => setData(prev => (prev ? fn(prev) : prev));

  const addMovements = (items: Omit<Movement, 'id' | 'createdAt'>[]) => {
    const createdAt = new Date().toISOString();
    commit(prev => ({
      ...prev,
      movements: [...prev.movements, ...items.map(m => ({ ...m, id: uid(), createdAt }))],
    }));
  };

  // ---- session ----
  const login = (email: string, password: string): string | null => {
    const e = email.trim().toLowerCase();
    if (!e || !password) return t('login.errRequired');
    const user = data.users.find(u => u.email.toLowerCase() === e);
    if (!user || user.password !== password) return t('login.errInvalid');
    if (!user.active) return t('login.errDisabled');
    setSessionId(user.id);
    return null;
  };

  const logout = () => setSessionId(null);

  // ---- stock ----
  const recordSimple = (
    type: Extract<MovementType, 'ADD' | 'SALE' | 'DAMAGE'>,
    shopId: string,
    productId: string,
    qty: number,
    note: string,
  ): string | null => {
    if (!can('stock.record')) return t('val.noPermission');
    if (!scopedIds.includes(shopId)) return t('val.outOfScope');
    if (!data.shops.some(s => s.id === shopId)) return t('val.selectShop');
    if (!productById.has(productId)) return t('val.selectProduct');
    if (!isWholeQty(qty)) return t('val.qty');
    if (type !== 'ADD') {
      const avail = available(shopId, productId);
      if (qty > avail) return t('val.stockLimit', { n: avail });
    }
    addMovements([{ shopId, productId, type, quantity: qty, date: todayISO(), note: note.trim() }]);
    return null;
  };

  const addStock = (shopId: string, productId: string, qty: number, note: string) =>
    recordSimple('ADD', shopId, productId, qty, note);
  const recordSale = (shopId: string, productId: string, qty: number, note: string) =>
    recordSimple('SALE', shopId, productId, qty, note);
  const recordDamage = (shopId: string, productId: string, qty: number, note: string) =>
    recordSimple('DAMAGE', shopId, productId, qty, note);

  const transferStock = (fromId: string, toId: string, productId: string, qty: number, note: string) => {
    if (!can('transfers.use')) return t('val.transfersOff');
    if (currentUser?.role === 'manager' && fromId !== currentUser.shopId) return t('val.managerOwnShop');
    if (fromId === toId) return t('val.sameShop');
    if (!shopById.has(fromId) || !shopById.has(toId)) return t('val.selectShops');
    if (!productById.has(productId)) return t('val.selectProduct');
    if (!isWholeQty(qty)) return t('val.qty');
    const avail = available(fromId, productId);
    if (qty > avail) return t('val.transferStockLimit', { n: avail });

    const transferId = uid();
    const date = todayISO();
    const reason = note.trim();
    addMovements([
      {
        shopId: fromId,
        productId,
        type: 'TRANSFER_OUT',
        quantity: qty,
        date,
        note: reason || `Transferred to ${shopById.get(toId)?.name}`,
        transferId,
      },
      {
        shopId: toId,
        productId,
        type: 'TRANSFER_IN',
        quantity: qty,
        date,
        note: reason || `Received from ${shopById.get(fromId)?.name}`,
        transferId,
      },
    ]);
    return null;
  };

  // ---- shops ----
  const saveShop = (input: ShopInput): string | null => {
    if (!can('shops.manage')) return t('val.noPermission');
    const name = input.name.trim();
    const managerName = input.managerName.trim();
    const address = input.address.trim();
    if (!name) return t('val.shopNameRequired');
    if (!managerName) return t('val.managerRequired');
    if (!address) return t('val.addressRequired');

    if (input.id) {
      if (!shopById.has(input.id)) return t('val.shopMissing');
      commit(prev => ({
        ...prev,
        shops: prev.shops.map(s => (s.id === input.id ? { ...s, name, managerName, address } : s)),
      }));
    } else {
      const id = uid();
      commit(prev => {
        const openingStock = { ...prev.openingStock, [id]: {} as Record<string, number> };
        for (const p of prev.products) openingStock[id][p.id] = 0;
        return { ...prev, shops: [...prev.shops, { id, name, managerName, address }], openingStock };
      });
    }
    return null;
  };

  // ---- products ----
  const saveProduct = (input: ProductInput): string | null => {
    if (!can('products.manage')) return t('val.noPermission');
    const existing = input.id ? data.products.find(p => p.id === input.id) : undefined;
    const name = input.name.trim();
    const sku = input.sku.trim().toUpperCase();
    const category = input.category.trim();
    const unit = input.unit.trim();
    if (!name) return t('val.productNameRequired');
    if (!sku) return t('val.skuRequired');
    if (data.products.some(p => p.sku.toUpperCase() === sku && p.id !== input.id)) return t('val.skuUsed', { sku });
    if (!category) return t('val.categoryRequired');
    if (!unit) return t('val.unitRequired');
    // Only enabled categories and units can be chosen, unless the product already uses that value.
    const categoryOk = config.categories.some(c => c.enabled && c.name === category) || existing?.category === category;
    if (!categoryOk) return t('val.categoryInvalid');
    const unitOk = config.units.some(u => u.enabled && u.name === unit) || existing?.unit === unit;
    if (!unitOk) return t('val.unitInvalid');
    if (!Number.isFinite(input.purchasePrice) || input.purchasePrice < 0) return t('val.purchase');
    if (!Number.isFinite(input.sellingPrice) || input.sellingPrice < 0) return t('val.selling');
    if (!Number.isInteger(input.minStock) || input.minStock < 0) return t('val.minStock');

    const values = {
      name,
      sku,
      category,
      unit,
      purchasePrice: input.purchasePrice,
      sellingPrice: input.sellingPrice,
      minStock: input.minStock,
    };

    if (existing) {
      commit(prev => ({
        ...prev,
        products: prev.products.map(p => (p.id === existing.id ? { ...p, ...values } : p)),
      }));
    } else {
      const id = uid();
      commit(prev => {
        const openingStock: AppData['openingStock'] = {};
        for (const shop of prev.shops) {
          openingStock[shop.id] = { ...(prev.openingStock[shop.id] ?? {}), [id]: 0 };
        }
        return { ...prev, products: [...prev.products, { id, ...values }], openingStock };
      });
    }
    return null;
  };

  const deleteProduct = (id: string) => {
    if (!can('products.manage')) return;
    commit(prev => {
      const openingStock: AppData['openingStock'] = {};
      for (const [shopId, products] of Object.entries(prev.openingStock)) {
        const copy = { ...products };
        delete copy[id];
        openingStock[shopId] = copy;
      }
      return {
        ...prev,
        products: prev.products.filter(p => p.id !== id),
        openingStock,
        movements: prev.movements.filter(m => m.productId !== id),
      };
    });
  };

  // ---- employees ----
  const saveEmployee = (input: EmployeeInput): string | null => {
    if (!can('employees.manage')) return t('val.noPermission');
    if (!scopedIds.includes(input.shopId) || !shopById.has(input.shopId)) return t('val.shopInvalid');
    const existing = input.id ? data.employees.find(e => e.id === input.id) : undefined;
    const name = input.name.trim();
    const phone = input.phone.trim();
    if (!name) return t('val.empNameRequired');
    if (phone.replace(/\D/g, '').length < 10) return t('val.phone');

    const canEditSalary = can('salary.edit');
    let salary: number;
    if (canEditSalary) {
      if (!Number.isFinite(input.monthlySalary) || input.monthlySalary < 0) return t('val.salary');
      salary = input.monthlySalary;
    } else {
      // Admin without salary-edit permission keeps the old salary, or gets the default for new staff.
      salary = existing ? existing.monthlySalary : config.salary.defaultSalary;
    }

    let grade: string | undefined;
    if (input.grade) {
      const g = config.salary.grades.find(x => x.id === input.grade);
      if (!g) return t('val.configMissing');
      if (canEditSalary && (salary < g.min || salary > g.max)) {
        return t('val.salaryGrade', { min: g.min, max: g.max });
      }
      grade = g.id;
    }

    const values = { name, shopId: input.shopId, phone, monthlySalary: salary, status: input.status, grade };
    if (existing) {
      commit(prev => ({
        ...prev,
        employees: prev.employees.map(e => (e.id === existing.id ? { ...e, ...values } : e)),
      }));
    } else {
      const id = uid();
      commit(prev => ({ ...prev, employees: [...prev.employees, { id, ...values }] }));
    }
    return null;
  };

  const deleteEmployee = (id: string) => {
    if (!can('employees.manage')) return;
    commit(prev => ({ ...prev, employees: prev.employees.filter(e => e.id !== id) }));
  };

  // ---- system configuration (Super Admin only) ----
  const saveConfigItem = (kind: ConfigKind, id: string | undefined, rawName: string): string | null => {
    if (currentUser?.role !== 'super_admin') return t('val.noPermission');
    const name = rawName.trim();
    if (!name) return t('val.configNameRequired');
    const list = kind === 'category' ? config.categories : config.units;
    if (list.some(i => i.name.toLowerCase() === name.toLowerCase() && i.id !== id)) {
      return t('val.configDuplicate', { name });
    }
    if (id) {
      const old = list.find(i => i.id === id);
      if (!old) return t('val.configMissing');
      commit(prev => {
        const key = kind === 'category' ? 'categories' : 'units';
        const items = prev.config[key].map(i => (i.id === id ? { ...i, name } : i));
        // Renaming is an explicit action, so products using the old name are updated to the new name.
        const products = prev.products.map(p =>
          kind === 'category'
            ? p.category === old.name ? { ...p, category: name } : p
            : p.unit === old.name ? { ...p, unit: name } : p,
        );
        return { ...prev, products, config: { ...prev.config, [key]: items } };
      });
    } else {
      const item: ConfigItem = { id: uid(), name, enabled: true };
      commit(prev => {
        const key = kind === 'category' ? 'categories' : 'units';
        return { ...prev, config: { ...prev.config, [key]: [...prev.config[key], item] } };
      });
    }
    return null;
  };

  const toggleConfigItem = (kind: ConfigKind, id: string, enabled: boolean) => {
    if (currentUser?.role !== 'super_admin') return;
    commit(prev => {
      const key = kind === 'category' ? 'categories' : 'units';
      return {
        ...prev,
        config: { ...prev.config, [key]: prev.config[key].map(i => (i.id === id ? { ...i, enabled } : i)) },
      };
    });
  };

  const removeConfigItem = (kind: ConfigKind, id: string): string | null => {
    if (currentUser?.role !== 'super_admin') return t('val.noPermission');
    const list = kind === 'category' ? config.categories : config.units;
    const item = list.find(i => i.id === id);
    if (!item) return t('val.configMissing');
    const used = data.products.filter(p => (kind === 'category' ? p.category : p.unit) === item.name).length;
    if (used > 0) return t('val.configInUse', { name: item.name, n: used });
    commit(prev => {
      const key = kind === 'category' ? 'categories' : 'units';
      return { ...prev, config: { ...prev.config, [key]: prev.config[key].filter(i => i.id !== id) } };
    });
    return null;
  };

  const saveSalaryConfig = (input: SalaryInput): string | null => {
    if (currentUser?.role !== 'super_admin') return t('val.noPermission');
    if (!Number.isFinite(input.defaultSalary) || input.defaultSalary < 0) return t('val.defaultSalary');
    commit(prev => ({
      ...prev,
      config: {
        ...prev.config,
        salary: { ...prev.config.salary, defaultSalary: input.defaultSalary, adminCanEdit: input.adminCanEdit, managerCanView: input.managerCanView },
      },
    }));
    return null;
  };

  const saveGrade = (input: GradeInput): string | null => {
    if (currentUser?.role !== 'super_admin') return t('val.noPermission');
    const name = input.name.trim();
    if (!name) return t('val.configNameRequired');
    if (!Number.isFinite(input.min) || !Number.isFinite(input.max) || input.min < 0 || input.max < input.min) {
      return t('val.gradeRange');
    }
    commit(prev => {
      const grades = input.id
        ? prev.config.salary.grades.map(g => (g.id === input.id ? { ...g, name, min: input.min, max: input.max } : g))
        : [...prev.config.salary.grades, { id: uid(), name, min: input.min, max: input.max }];
      return { ...prev, config: { ...prev.config, salary: { ...prev.config.salary, grades } } };
    });
    return null;
  };

  const removeGrade = (id: string) => {
    if (currentUser?.role !== 'super_admin') return;
    // Employees keep their salary; they simply lose the grade label.
    commit(prev => ({
      ...prev,
      config: { ...prev.config, salary: { ...prev.config.salary, grades: prev.config.salary.grades.filter(g => g.id !== id) } },
      employees: prev.employees.map(e => (e.grade === id ? { ...e, grade: undefined } : e)),
    }));
  };

  const setSection = (key: SectionKey, enabled: boolean) => {
    if (currentUser?.role !== 'super_admin') return;
    commit(prev => ({ ...prev, config: { ...prev.config, sections: { ...prev.config.sections, [key]: enabled } } }));
  };

  // ---- users (Super Admin only) ----
  const saveUser = (input: UserInput): string | null => {
    if (!can('users.manage')) return t('val.noPermission');
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (!name) return t('val.userNameRequired');
    if (!EMAIL_RE.test(email)) return t('val.emailRequired');
    if (data.users.some(u => u.email.toLowerCase() === email && u.id !== input.id)) return t('val.emailUsed');
    if (input.role === 'manager' && (!input.shopId || !shopById.has(input.shopId))) return t('val.managerNeedsShop');
    const shopId = input.role === 'manager' ? input.shopId : null;

    if (input.id) {
      const existing = data.users.find(u => u.id === input.id);
      if (!existing) return t('val.userMissing');
      if (existing.protected) return t('val.protected');
      commit(prev => ({
        ...prev,
        users: prev.users.map(u => (u.id === existing.id ? { ...u, name, email, role: input.role, shopId, active: input.active } : u)),
      }));
    } else {
      const user: User = {
        id: uid(),
        name,
        email,
        password: DEMO_PASSWORD,
        role: input.role,
        shopId,
        active: input.active,
      };
      commit(prev => ({ ...prev, users: [...prev.users, user] }));
    }
    return null;
  };

  const resetUserPassword = (id: string): string | null => {
    if (!can('users.manage')) return t('val.noPermission');
    const existing = data.users.find(u => u.id === id);
    if (!existing) return t('val.userMissing');
    if (existing.protected) return t('val.protected');
    commit(prev => ({ ...prev, users: prev.users.map(u => (u.id === id ? { ...u, password: DEMO_PASSWORD } : u)) }));
    return null;
  };

  const resetDemoData = () => {
    if (!can('settings.reset')) return;
    setData(createSampleData());
    notify('success', t('set.resetDone'));
  };

  const value: StoreValue = {
    data,
    config,
    stockMap,
    shopById,
    productById,
    stockOf: (shopId, productId) => stockMap[stockKey(shopId, productId)] ?? 0,
    storageStatus,
    toasts,
    dismissToast,
    notify,
    lang,
    setLang: setLangState,
    t,
    currentUser,
    login,
    logout,
    can,
    sectionOn,
    shopsInScope,
    addStock,
    recordSale,
    recordDamage,
    transferStock,
    saveShop,
    saveProduct,
    deleteProduct,
    saveEmployee,
    deleteEmployee,
    saveConfigItem,
    toggleConfigItem,
    removeConfigItem,
    saveSalaryConfig,
    saveGrade,
    removeGrade,
    setSection,
    saveUser,
    resetUserPassword,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}


export function useStore(): StoreValue {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

