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

export type AppData = {
  baselineDate: string;
  shops: Shop[];
  products: Product[];
  employees: Employee[];
  openingStock: OpeningStock;
  movements: Movement[];
};
