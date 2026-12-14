export type Shop = {
  id: string;
  name: string;
  managerName: string;
  address: string;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  unit: string;
  minStock: number;
};

export type EmployeeStatus = 'Active' | 'Inactive';

export type Employee = {
  id: string;
  name: string;
  shopId: string;
  phone: string;
  monthlySalary: number;
  status: EmployeeStatus;
  /** Optional salary grade id from SystemConfig.salary.grades */
  grade?: string;
};

export type MovementType = 'ADD' | 'SALE' | 'DAMAGE' | 'TRANSFER_OUT' | 'TRANSFER_IN';

export type Movement = {
  id: string;
  shopId: string;
  productId: string;
  type: MovementType;
  quantity: number;
  /** Business date, YYYY-MM-DD (local) */
  date: string;
  note: string;
  /** Links the OUT and IN legs of one transfer */
  transferId?: string;
  /** Full timestamp, ISO */
  createdAt: string;
};

/** openingStock[shopId][productId] = quantity at baselineDate */
export type OpeningStock = Record<string, Record<string, number>>;

export type Role = 'super_admin' | 'admin' | 'manager';

/** Demo account. Passwords are stored in plain text on purpose: this is a localStorage prototype. */
export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  /** Required for managers, null for super admin and admin */
  shopId: string | null;
  active: boolean;
  /** The primary Super Admin account cannot be edited or disabled in User Management */
  protected?: boolean;
};

export type ConfigItem = { id: string; name: string; enabled: boolean };

export type SalaryGrade = { id: string; name: string; min: number; max: number };

export type SectionKey = 'employees' | 'salaryInfo' | 'dailyRegister' | 'transfers' | 'managerTransfers';

export type SystemConfig = {
  categories: ConfigItem[];
  units: ConfigItem[];
  salary: {
    defaultSalary: number;
    adminCanEdit: boolean;
    managerCanView: boolean;
    grades: SalaryGrade[];
  };
  sections: Record<SectionKey, boolean>;
};

export type AppData = {
  baselineDate: string;
  shops: Shop[];
  products: Product[];
  employees: Employee[];
  openingStock: OpeningStock;
  movements: Movement[];
  users: User[];
  config: SystemConfig;
};
