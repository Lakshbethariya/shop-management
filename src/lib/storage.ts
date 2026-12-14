import type { AppData } from './types';

export const STORAGE_KEY = 'shopflow-prototype-v1';

export type LoadStatus = 'saved' | 'sample' | 'invalid';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const hasId = (v: unknown) => isObj(v) && typeof v.id === 'string';

/** Lightweight structural check so corrupted data never crashes the app. */
export function isAppData(value: unknown): value is AppData {
  if (!isObj(value)) return false;
  if (typeof value.baselineDate !== 'string') return false;
  if (!isObj(value.openingStock)) return false;
  if (
    !Array.isArray(value.shops) ||
    !value.shops.every(s => hasId(s) && typeof (s as Record<string, unknown>).name === 'string')
  ) return false;
  if (
    !Array.isArray(value.products) ||
    !value.products.every(
      p =>
        hasId(p) &&
        typeof (p as Record<string, unknown>).name === 'string' &&
        typeof (p as Record<string, unknown>).sellingPrice === 'number',
    )
  ) return false;
  if (!Array.isArray(value.employees) || !value.employees.every(hasId)) return false;
  if (
    !Array.isArray(value.movements) ||
    !value.movements.every(
      m =>
        hasId(m) &&
        typeof (m as Record<string, unknown>).quantity === 'number' &&
        typeof (m as Record<string, unknown>).type === 'string',
    )
  ) return false;
  return true;
}

export function loadAppData(createSample: () => AppData): { data: AppData; status: LoadStatus } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { data: createSample(), status: 'sample' };
    const parsed: unknown = JSON.parse(raw);
    if (isAppData(parsed)) return { data: parsed, status: 'saved' };
    return { data: createSample(), status: 'invalid' };
  } catch {
    return { data: createSample(), status: 'invalid' };
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
