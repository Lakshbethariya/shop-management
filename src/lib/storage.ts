import type { AppData, ConfigItem, Product, Role, SectionKey, SystemConfig, User } from './types';
import type { Lang } from './i18n';
import { uid } from './format';

export const STORAGE_KEY = 'shopflow-prototype-v1';
export const LANG_KEY = 'shopflow-lang';
export const SESSION_KEY = 'shopflow-session';

export type LoadStatus = 'saved' | 'sample' | 'invalid';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const hasId = (v: unknown) => isObj(v) && typeof v.id === 'string';

/** Lightweight structural check so corrupted data never crashes the app. */
export function isAppData(value: unknown): value is AppData {
  if (!isObj(value)) return false;
  if (typeof value.baselineDate !== 'string') return false;
  if (!isObj(value.openingStock)) return false;
  if (!Array.isArray(value.shops) || !value.shops.every(s => hasId(s) && typeof (s as Record<string, unknown>).name === 'string')) return false;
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
      m => hasId(m) && typeof (m as Record<string, unknown>).quantity === 'number' && typeof (m as Record<string, unknown>).type === 'string',
    )
  ) return false;
  // users and config are optional here: older saved data does not have them and is migrated below.
  return true;
}

const ROLES: Role[] = ['super_admin', 'admin', 'manager'];

function isValidUser(u: unknown): u is User {
  return (
    isObj(u) &&
    typeof u.id === 'string' &&
    typeof u.name === 'string' &&
    typeof u.email === 'string' &&
    typeof u.password === 'string' &&
    typeof u.active === 'boolean' &&
    ROLES.includes(u.role as Role)
  );
}

function isConfigItems(v: unknown): v is ConfigItem[] {
  return (
    Array.isArray(v) &&
    v.every(x => isObj(x) && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.enabled === 'boolean')
  );
}

/** Adds any category/unit used by existing products that the config does not list yet. Never edits products. */
function ensureItems(items: ConfigItem[], used: string[]): ConfigItem[] {
  const result = [...items];
  for (const name of used) {
    if (!name) continue;
    if (!result.some(i => i.name.toLowerCase() === name.toLowerCase())) {
      result.push({ id: uid(), name, enabled: true });
    }
  }
  return result;
}

function mergeConfig(input: unknown, defaults: SystemConfig, products: Product[]): SystemConfig {
  const obj = isObj(input) ? input : {};
  const categories = ensureItems(isConfigItems(obj.categories) ? obj.categories : defaults.categories, products.map(p => p.category));
  const units = ensureItems(isConfigItems(obj.units) ? obj.units : defaults.units, products.map(p => p.unit));

  const salaryIn = isObj(obj.salary) ? obj.salary : {};
  const grades = Array.isArray(salaryIn.grades) && salaryIn.grades.every(g => isObj(g) && typeof g.id === 'string' && typeof g.min === 'number' && typeof g.max === 'number' && typeof g.name === 'string')
    ? (salaryIn.grades as SystemConfig['salary']['grades'])
    : defaults.salary.grades;

  const sectionsIn = isObj(obj.sections) ? obj.sections : {};
  const sections = { ...defaults.sections };
  (Object.keys(defaults.sections) as SectionKey[]).forEach(k => {
    if (typeof sectionsIn[k] === 'boolean') sections[k] = sectionsIn[k] as boolean;
  });

  return {
    categories,
    units,
    salary: {
      defaultSalary: typeof salaryIn.defaultSalary === 'number' ? salaryIn.defaultSalary : defaults.salary.defaultSalary,
      adminCanEdit: typeof salaryIn.adminCanEdit === 'boolean' ? salaryIn.adminCanEdit : defaults.salary.adminCanEdit,
      managerCanView: typeof salaryIn.managerCanView === 'boolean' ? salaryIn.managerCanView : defaults.salary.managerCanView,
      grades,
    },
    sections,
  };
}

/**
 * Migrates saved data to the current shape. Existing shops, products, employees and
 * stock transactions are kept exactly as they are. Only missing parts are filled in.
 */
export function normalizeAppData(raw: AppData, sample: AppData): AppData {
  const rawUsers = raw.users as unknown;
  let users: User[] =
    Array.isArray(rawUsers) && rawUsers.length > 0 && rawUsers.every(isValidUser) ? (rawUsers as User[]) : sample.users;

  // The primary Super Admin must always exist and stay protected.
  const primary = sample.users.find(u => u.protected)!;
  const existingPrimary = users.find(u => u.id === primary.id);
  if (!existingPrimary) {
    users = [primary, ...users];
  } else {
    users = users.map(u => (u.id === primary.id ? { ...u, role: 'super_admin', active: true, protected: true } : u));
  }

  return {
    ...raw,
    users,
    config: mergeConfig(raw.config, sample.config, raw.products),
  };
}

export function loadAppData(createSample: () => AppData): { data: AppData; status: LoadStatus } {
  const sample = createSample();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { data: sample, status: 'sample' };
    const parsed: unknown = JSON.parse(raw);
    if (!isAppData(parsed)) return { data: sample, status: 'invalid' };
    return { data: normalizeAppData(parsed, sample), status: 'saved' };
  } catch {
    return { data: sample, status: 'invalid' };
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

export function loadLang(): Lang {
  try {
    const v = window.localStorage.getItem(LANG_KEY);
    return v === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLang(lang: Lang) {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore: language still works for this visit */
  }
}

export function loadSession(): string | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isObj(parsed) && typeof parsed.userId === 'string' ? parsed.userId : null;
  } catch {
    return null;
  }
}

export function saveSession(userId: string | null) {
  try {
    if (userId) window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
