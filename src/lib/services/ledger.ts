import { db, uid } from "@/lib/db";
import { StockTransaction, MovementType, StockBalance } from "@/types";
import { logActivity } from "./activity";

export interface PostTxInput {
  productId: string;
  variantId?: string;
  warehouseId: string;
  locationId?: string;
  quantity: number; // signed
  movementType: MovementType;
  referenceDoc?: string;
  reason?: string;
  operatorLabel?: string;
  relatedTxId?: string;
  reservationDelta?: number; // +/- reserved
  incomingDelta?: number;   // +/- incoming
}

export const stockLedgerService = {
  balanceId(productId: string, warehouseId: string, variantId?: string, locationId?: string) {
    return [productId, warehouseId, variantId || "-", locationId || "-"].join("::");
  },

  async getBalance(productId: string, warehouseId: string, variantId?: string, locationId?: string) {
    const id = this.balanceId(productId, warehouseId, variantId, locationId);
    return db.balances.get(id);
  },

  /**
   * Yagona ledger yozuvi + balance yangilanishi.
   * physicalQty manfiy bo'lishi mumkin emas (bundan mustasno adjustment).
   */
  async post(input: PostTxInput): Promise<StockTransaction> {
    const tx: StockTransaction = {
      id: uid("tx"),
      productId: input.productId,
      variantId: input.variantId,
      warehouseId: input.warehouseId,
      locationId: input.locationId,
      quantity: input.quantity,
      movementType: input.movementType,
      dateTime: Date.now(),
      referenceDoc: input.referenceDoc,
      reason: input.reason,
      operatorLabel: input.operatorLabel || "system",
      relatedTxId: input.relatedTxId,
    };
    await db.transaction("rw", [db.balances, db.transactions, db.activity], async () => {
      await db.transactions.add(tx);
      const balId = this.balanceId(input.productId, input.warehouseId, input.variantId, input.locationId);
      const existing = await db.balances.get(balId);
      const cur: StockBalance = existing || {
        id: balId,
        productId: input.productId,
        variantId: input.variantId,
        warehouseId: input.warehouseId,
        locationId: input.locationId,
        physicalQty: 0,
        reservedQty: 0,
        incomingQty: 0,
        updatedAt: Date.now(),
      };
      const newPhysical = cur.physicalQty + input.quantity;
      if (newPhysical < 0) {
        throw new Error("Insufficient physical stock");
      }
      const newReserved = Math.max(0, cur.reservedQty + (input.reservationDelta || 0));
      if (newReserved > newPhysical) {
        throw new Error("Reserved quantity exceeds physical");
      }
      cur.physicalQty = newPhysical;
      cur.reservedQty = newReserved;
      cur.incomingQty = Math.max(0, cur.incomingQty + (input.incomingDelta || 0));
      cur.updatedAt = Date.now();
      await db.balances.put(cur);
    });
    return tx;
  },

  async list(filter?: { productId?: string; warehouseId?: string; movementType?: string; from?: number; to?: number }) {
    let q = db.transactions.orderBy("dateTime").reverse();
    const all = await q.toArray();
    return all.filter((t) => {
      if (filter?.productId && t.productId !== filter.productId) return false;
      if (filter?.warehouseId && t.warehouseId !== filter.warehouseId) return false;
      if (filter?.movementType && t.movementType !== filter.movementType) return false;
      if (filter?.from && t.dateTime < filter.from) return false;
      if (filter?.to && t.dateTime > filter.to) return false;
      return true;
    });
  },

  async reconcile(): Promise<{ ok: boolean; issues: string[] }> {
    const issues: string[] = [];
    const balances = await db.balances.toArray();
    for (const b of balances) {
      const txs = await db.transactions
        .where("productId").equals(b.productId)
        .filter((t) => t.warehouseId === b.warehouseId && (t.variantId || undefined) === (b.variantId || undefined))
        .toArray();
      const sum = txs.reduce((a, t) => a + t.quantity, 0);
      if (Math.abs(sum - b.physicalQty) > 0.0001) {
        issues.push(`Balance mismatch ${b.id}: ledger ${sum} vs balance ${b.physicalQty}`);
      }
    }
    return { ok: issues.length === 0, issues };
  },
};
