import type { AppData, MovementType } from './types';
import type { MsgKey } from './i18n';

/** +1 increases stock, -1 decreases it */
export const SIGN: Record<MovementType, number> = {
  ADD: 1,
  TRANSFER_IN: 1,
  SALE: -1,
  DAMAGE: -1,
  TRANSFER_OUT: -1,
};

export const MOVEMENT_KEY: Record<MovementType, MsgKey> = {
  ADD: 'mv.ADD',
  SALE: 'mv.SALE',
  DAMAGE: 'mv.DAMAGE',
  TRANSFER_OUT: 'mv.TRANSFER_OUT',
  TRANSFER_IN: 'mv.TRANSFER_IN',
};

export const MOVEMENT_TONE: Record<MovementType, 'green' | 'red' | 'amber' | 'indigo' | 'slate'> = {
  ADD: 'green',
  SALE: 'indigo',
  DAMAGE: 'red',
  TRANSFER_OUT: 'amber',
  TRANSFER_IN: 'slate',
};

export const stockKey = (shopId: string, productId: string) => `${shopId}|${productId}`;

/** Current stock for every shop/product pair (opening + all movements). */
export function buildStockMap(data: AppData): Record<string, number> {
  const map: Record<string, number> = {};
  for (const [shopId, products] of Object.entries(data.openingStock)) {
    for (const [productId, qty] of Object.entries(products)) {
      map[stockKey(shopId, productId)] = qty;
    }
  }
  for (const m of data.movements) {
    const key = stockKey(m.shopId, m.productId);
    map[key] = (map[key] ?? 0) + SIGN[m.type] * m.quantity;
  }
  return map;
}

export type DayRow = {
  opening: number;
  added: number;
  transferIn: number;
  sold: number;
  damaged: number;
  transferOut: number;
  closing: number;
};

/**
 * Opening stock = stock before `date`.
 * Closing stock = Opening + Added + Transfer In - Sold - Damaged - Transfer Out.
 */
export function dayRow(data: AppData, shopId: string, productId: string, date: string): DayRow {
  let opening = data.openingStock[shopId]?.[productId] ?? 0;
  const row = { added: 0, transferIn: 0, sold: 0, damaged: 0, transferOut: 0 };

  for (const m of data.movements) {
    if (m.shopId !== shopId || m.productId !== productId) continue;
    if (m.date < date) {
      opening += SIGN[m.type] * m.quantity;
    } else if (m.date === date) {
      switch (m.type) {
        case 'ADD':
          row.added += m.quantity;
          break;
        case 'TRANSFER_IN':
          row.transferIn += m.quantity;
          break;
        case 'SALE':
          row.sold += m.quantity;
          break;
        case 'DAMAGE':
          row.damaged += m.quantity;
          break;
        case 'TRANSFER_OUT':
          row.transferOut += m.quantity;
          break;
      }
    }
  }

  const closing = opening + row.added + row.transferIn - row.sold - row.damaged - row.transferOut;
  return { opening, ...row, closing };
}
