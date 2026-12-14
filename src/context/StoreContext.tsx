'use client';

import * as React from 'react';
import type { AppData, Employee, Movement, MovementType, Product, Shop } from '@/lib/types';
import { buildStockMap, stockKey } from '@/lib/stock';
import { createSampleData } from '@/lib/mockData';
import { loadAppData, saveAppData, type LoadStatus } from '@/lib/storage';
import { todayISO, uid } from '@/lib/format';

export type ToastType = 'success' | 'error' | 'info';
export type Toast = { id: string; type: ToastType; message: string };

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
};

type StoreValue = {
  data: AppData;
  stockMap: Record<string, number>;
  shopById: Map<string, Shop>;
  productById: Map<string, Product>;
  stockOf: (shopId: string, productId: string) => number;
  storageStatus: LoadStatus;
  toasts: Toast[];
  dismissToast: (id: string) => void;
  notify: (type: ToastType, message: string) => void;
  /** Each action returns an error message, or null on success. */
  addStock: (shopId: string, productId: string, qty: number, note: string) => string | null;
  recordSale: (shopId: string, productId: string, qty: number, note: string) => string | null;
  recordDamage: (shopId: string, productId: string, qty: number, note: string) => string | null;
  transferStock: (fromId: string, toId: string, productId: string, qty: number, note: string) => string | null;
  saveShop: (input: ShopInput) => string | null;
  saveProduct: (input: ProductInput) => string | null;
  deleteProduct: (id: string) => void;
  saveEmployee: (input: EmployeeInput) => string | null;
  deleteEmployee: (id: string) => void;
  resetDemoData: () => void;
};

const StoreContext = React.createContext<StoreValue | null>(null);

const isWholeQty = (qty: number) => Number.isInteger(qty) && qty > 0;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<AppData | null>(null);
  const [storageStatus, setStorageStatus] = React.useState<LoadStatus>('sample');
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

  // Load saved data once on the client.
  React.useEffect(() => {
    const result = loadAppData(createSampleData);
    setData(result.data);
    setStorageStatus(result.status);
    if (result.status === 'invalid') {
      notify('error', 'Saved data was unreadable, so the sample data was loaded.');
    }
  }, [notify]);

  // Persist every change.
  React.useEffect(() => {
    if (!data) return;
    if (!saveAppData(data)) {
      notify('error', 'Could not save to this browser. Storage may be full or disabled.');
    }
  }, [data, notify]);

  const stockMap = React.useMemo(() => (data ? buildStockMap(data) : {}), [data]);
  const shopById = React.useMemo(
    () => new Map<string, Shop>((data?.shops ?? []).map(s => [s.id, s] as const)),
    [data],
  );
  const productById = React.useMemo(
    () => new Map<string, Product>((data?.products ?? []).map(p => [p.id, p] as const)),
    [data],
  );

  const commit = (fn: (prev: AppData) => AppData) => setData(prev => (prev ? fn(prev) : prev));

  const available = (shopId: string, productId: string) => stockMap[stockKey(shopId, productId)] ?? 0;

  const addMovements = (items: Omit<Movement, 'id' | 'createdAt'>[]) => {
    const createdAt = new Date().toISOString();
    commit(prev => ({
      ...prev,
      movements: [...prev.movements, ...items.map(m => ({ ...m, id: uid(), createdAt }))],
    }));
  };

  const recordSimple = (
    type: Extract<MovementType, 'ADD' | 'SALE' | 'DAMAGE'>,
    shopId: string,
    productId: string,
    qty: number,
    note: string,
  ): string | null => {
    if (!data) return 'Data is still loading.';
    if (!shopById.has(shopId)) return 'Please select a valid shop.';
    if (!productById.has(productId)) return 'Please select a valid product.';
    if (!isWholeQty(qty)) return 'Quantity must be a whole number greater than zero.';
    if (type !== 'ADD') {
      const avail = available(shopId, productId);
      if (qty > avail) return `Only ${avail} in stock. You cannot record more than the available quantity.`;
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
    if (!data) return 'Data is still loading.';
    if (fromId === toId) return 'Source and destination shops must be different.';
    if (!shopById.has(fromId) || !shopById.has(toId)) return 'Please select valid shops.';
    if (!productById.has(productId)) return 'Please select a valid product.';
    if (!isWholeQty(qty)) return 'Quantity must be a whole number greater than zero.';
    const avail = available(fromId, productId);
    if (qty > avail) return `Transfer blocked. Only ${avail} in stock at the source shop.`;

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

  const saveShop = (input: ShopInput): string | null => {
    if (!data) return 'Data is still loading.';
    const name = input.name.trim();
    const managerName = input.managerName.trim();
    const address = input.address.trim();
    if (!name) return 'Shop name is required.';
    if (!managerName) return 'Manager name is required.';
    if (!address) return 'Address is required.';

    if (input.id) {
      if (!shopById.has(input.id)) return 'This shop no longer exists.';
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

  const saveProduct = (input: ProductInput): string | null => {
    if (!data) return 'Data is still loading.';
    const name = input.name.trim();
    const sku = input.sku.trim().toUpperCase();
    const category = input.category.trim();
    const unit = input.unit.trim();
    if (!name) return 'Product name is required.';
    if (!sku) return 'SKU / product code is required.';
    if (data.products.some(p => p.sku.toUpperCase() === sku && p.id !== input.id)) {
      return `SKU ${sku} is already used by another product.`;
    }
    if (!category) return 'Category is required.';
    if (!unit) return 'Unit is required.';
    if (!Number.isFinite(input.purchasePrice) || input.purchasePrice < 0) return 'Purchase price must be zero or more.';
    if (!Number.isFinite(input.sellingPrice) || input.sellingPrice < 0) return 'Selling price must be zero or more.';
    if (!Number.isInteger(input.minStock) || input.minStock < 0) return 'Minimum stock must be a whole number, zero or more.';

    const values = {
      name,
      sku,
      category,
      unit,
      purchasePrice: input.purchasePrice,
      sellingPrice: input.sellingPrice,
      minStock: input.minStock,
    };

    if (input.id) {
      commit(prev => ({
        ...prev,
        products: prev.products.map(p => (p.id === input.id ? { ...p, ...values } : p)),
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

  const saveEmployee = (input: EmployeeInput): string | null => {
    if (!data) return 'Data is still loading.';
    const name = input.name.trim();
    const phone = input.phone.trim();
    if (!name) return 'Employee name is required.';
    if (!shopById.has(input.shopId)) return 'Please assign a valid shop.';
    if (phone.replace(/\D/g, '').length < 10) return 'Enter a valid phone number with at least 10 digits.';
    if (!Number.isFinite(input.monthlySalary) || input.monthlySalary < 0) return 'Monthly salary must be zero or more.';

    const values = { name, shopId: input.shopId, phone, monthlySalary: input.monthlySalary, status: input.status };
    if (input.id) {
      commit(prev => ({
        ...prev,
        employees: prev.employees.map(e => (e.id === input.id ? { ...e, ...values } : e)),
      }));
    } else {
      const id = uid();
      commit(prev => ({ ...prev, employees: [...prev.employees, { id, ...values }] }));
    }
    return null;
  };

  const deleteEmployee = (id: string) => {
    commit(prev => ({ ...prev, employees: prev.employees.filter(e => e.id !== id) }));
  };

  const resetDemoData = () => {
    setData(createSampleData());
    notify('success', 'Demo data restored.');
  };

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading your stock data…
      </div>
    );
  }

  const value: StoreValue = {
    data,
    stockMap,
    shopById,
    productById,
    stockOf: (shopId, productId) => stockMap[stockKey(shopId, productId)] ?? 0,
    storageStatus,
    toasts,
    dismissToast,
    notify,
    addStock,
    recordSale,
    recordDamage,
    transferStock,
    saveShop,
    saveProduct,
    deleteProduct,
    saveEmployee,
    deleteEmployee,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
