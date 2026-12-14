import type { AppData, Employee, Movement, MovementType, OpeningStock, Product, Shop } from './types';
import { addDays, todayISO, uid } from './format';

const SHOPS: Omit<Shop, 'id'>[] = [
  { name: 'Shop 1', managerName: 'Rajesh Kulkarni', address: '12, MG Road, Pune, Maharashtra 411001' },
  { name: 'Shop 2', managerName: 'Priya Deshmukh', address: '45, Station Road, Mumbai, Maharashtra 400001' },
  { name: 'Shop 3', managerName: 'Amit Patil', address: '7, Market Yard Lane, Nagpur, Maharashtra 440001' },
];

const PRODUCTS: Omit<Product, 'id'>[] = [
  { name: 'Basmati Rice (5 kg)', sku: 'GRO-001', category: 'Groceries', purchasePrice: 380, sellingPrice: 449, unit: 'bag', minStock: 10 },
  { name: 'Toor Dal (1 kg)', sku: 'GRO-002', category: 'Groceries', purchasePrice: 120, sellingPrice: 149, unit: 'packet', minStock: 15 },
  { name: 'Sunflower Oil (1 L)', sku: 'GRO-003', category: 'Groceries', purchasePrice: 125, sellingPrice: 159, unit: 'bottle', minStock: 12 },
  { name: 'Sugar (1 kg)', sku: 'GRO-004', category: 'Groceries', purchasePrice: 42, sellingPrice: 52, unit: 'packet', minStock: 20 },
  { name: 'Tea Powder (500 g)', sku: 'BEV-001', category: 'Beverages', purchasePrice: 160, sellingPrice: 210, unit: 'packet', minStock: 10 },
  { name: 'Cola (750 ml)', sku: 'BEV-002', category: 'Beverages', purchasePrice: 40, sellingPrice: 60, unit: 'bottle', minStock: 24 },
  { name: 'Mineral Water (1 L)', sku: 'BEV-003', category: 'Beverages', purchasePrice: 12, sellingPrice: 20, unit: 'bottle', minStock: 30 },
  { name: 'Potato Chips (Classic)', sku: 'SNK-001', category: 'Snacks', purchasePrice: 15, sellingPrice: 20, unit: 'packet', minStock: 25 },
  { name: 'Biscuits (Family Pack)', sku: 'SNK-002', category: 'Snacks', purchasePrice: 45, sellingPrice: 60, unit: 'packet', minStock: 15 },
  { name: 'Bath Soap (3-pack)', sku: 'PCR-001', category: 'Personal Care', purchasePrice: 90, sellingPrice: 120, unit: 'pack', minStock: 8 },
  { name: 'Shampoo (180 ml)', sku: 'PCR-002', category: 'Personal Care', purchasePrice: 110, sellingPrice: 145, unit: 'bottle', minStock: 8 },
  { name: 'Detergent Powder (1 kg)', sku: 'HSD-001', category: 'Household', purchasePrice: 95, sellingPrice: 125, unit: 'packet', minStock: 10 },
  { name: 'Dish Wash Bar', sku: 'HSD-002', category: 'Household', purchasePrice: 18, sellingPrice: 25, unit: 'pcs', minStock: 20 },
  { name: 'Notebook (200 pages)', sku: 'STA-001', category: 'Stationery', purchasePrice: 45, sellingPrice: 65, unit: 'pcs', minStock: 15 },
];

/** Opening quantities at the baseline date: [shop][product] */
const BASE_STOCK: number[][] = [
  [40, 25, 30, 50, 20, 48, 60, 70, 35, 16, 12, 22, 40, 30],
  [18, 12, 20, 30, 8, 24, 40, 55, 20, 6, 9, 10, 30, 22],
  [55, 30, 14, 40, 25, 60, 36, 90, 28, 12, 5, 18, 44, 60],
];

const EMPLOYEES: (Omit<Employee, "id" | "shopId"> & { shopIdx: number })[] = [
  { name: 'Sanjay Pawar', shopIdx: 0, phone: '+91 98221 11001', monthlySalary: 16500, status: 'Active' },
  { name: 'Neha Joshi', shopIdx: 0, phone: '+91 98221 11002', monthlySalary: 14000, status: 'Active' },
  { name: 'Vikram Shinde', shopIdx: 1, phone: '+91 99870 22003', monthlySalary: 15000, status: 'Active' },
  { name: 'Anita Sawant', shopIdx: 1, phone: '+91 99870 22004', monthlySalary: 13500, status: 'Inactive' },
  { name: 'Ramesh Gaikwad', shopIdx: 2, phone: '+91 90110 33005', monthlySalary: 15500, status: 'Active' },
  { name: 'Pooja More', shopIdx: 2, phone: '+91 90110 33006', monthlySalary: 12000, status: 'Active' },
];

/**
 * Builds the demo dataset. Opening stock is set on the baseline date (6 days ago),
 * and sample movements follow over the last 5 days, ending today.
 */
export function createSampleData(now: Date = new Date()): AppData {
  const today = todayISO(now);
  const baselineDate = addDays(today, -6);

  const shops: Shop[] = SHOPS.map((s, i) => ({ id: `shop-${i + 1}`, ...s }));
  const products: Product[] = PRODUCTS.map((p, i) => ({ id: `prod-${i + 1}`, ...p }));

  const openingStock: OpeningStock = {};
  shops.forEach((shop, si) => {
    openingStock[shop.id] = {};
    products.forEach((product, pi) => {
      openingStock[shop.id][product.id] = BASE_STOCK[si][pi];
    });
  });

  const movements: Movement[] = [];
  const add = (
    dayOffset: number,
    shopIdx: number,
    productIdx: number,
    type: MovementType,
    quantity: number,
    note: string,
    transferId?: string,
  ) => {
    movements.push({
      id: uid(),
      shopId: shops[shopIdx].id,
      productId: products[productIdx].id,
      type,
      quantity,
      date: addDays(today, dayOffset),
      note,
      transferId,
      createdAt: new Date(now.getTime() + dayOffset * 86400000 + movements.length * 1000).toISOString(),
    });
  };
  const transfer = (dayOffset: number, fromIdx: number, toIdx: number, productIdx: number, quantity: number, note: string) => {
    const transferId = uid();
    add(dayOffset, fromIdx, productIdx, 'TRANSFER_OUT', quantity, note, transferId);
    add(dayOffset, toIdx, productIdx, 'TRANSFER_IN', quantity, note, transferId);
  };

  // Stock additions, sales and damages (shopIdx, productIdx are 0-based)
  add(-5, 0, 0, 'ADD', 10, 'Supplier delivery - rice');
  add(-5, 1, 7, 'ADD', 20, 'Supplier delivery - chips');
  add(-4, 0, 5, 'SALE', 8, 'Counter sales');
  add(-4, 2, 9, 'DAMAGE', 2, 'Broken packs');
  add(-3, 1, 1, 'SALE', 4, 'Counter sales');
  transfer(-3, 2, 1, 2, 5, 'Stock balancing');
  add(-2, 0, 6, 'SALE', 12, 'Counter sales');
  add(-2, 1, 12, 'DAMAGE', 3, 'Breakage in storage');
  add(-2, 0, 13, 'ADD', 10, 'Stationery restock');
  add(-1, 2, 4, 'SALE', 6, 'Counter sales');
  add(-1, 1, 9, 'SALE', 2, 'Counter sales');
  transfer(-1, 0, 2, 1, 6, 'Dal shortage at Shop 3');
  add(0, 0, 7, 'SALE', 15, 'Counter sales');
  add(0, 1, 3, 'ADD', 12, 'Supplier delivery - sugar');
  add(0, 2, 10, 'DAMAGE', 1, 'Damaged bottle');
  add(0, 2, 6, 'SALE', 8, 'Counter sales');
  add(0, 0, 8, 'ADD', 10, 'Supplier delivery - biscuits');

  const employees: Employee[] = EMPLOYEES.map((e, i) => ({
    id: `emp-${i + 1}`,
    name: e.name,
    shopId: shops[e.shopIdx].id,
    phone: e.phone,
    monthlySalary: e.monthlySalary,
    status: e.status,
  }));

  return { baselineDate, shops, products, employees, openingStock, movements };
}
