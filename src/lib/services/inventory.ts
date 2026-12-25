import { db } from "@/lib/db";
import { StockBalance, Product, Warehouse } from "@/types";

export type StockStatus = "healthy" | "low" | "critical" | "out" | "incoming" | "reserved";

export const inventoryService = {
  available(b: StockBalance) {
    return Math.max(0, b.physicalQty - b.reservedQty);
  },
  async allBalances() {
    return db.balances.toArray();
  },
  async balancesByWarehouse(warehouseId?: string) {
    if (!warehouseId) return db.balances.toArray();
    return db.balances.where("warehouseId").equals(warehouseId).toArray();
  },
  statusFor(b: StockBalance, minStock: number): StockStatus {
    const avail = b.physicalQty - b.reservedQty;
    if (b.physicalQty <= 0) return b.incomingQty > 0 ? "incoming" : "out";
    if (avail <= 0 && b.reservedQty > 0) return "reserved";
    if (avail <= 0) return "out";
    if (avail <= minStock * 0.5) return "critical";
    if (avail <= minStock) return "low";
    return "healthy";
  },
  async summary() {
    const [products, warehouses, balances, pos, transfers] = await Promise.all([
      db.products.where("status").equals("active").toArray(),
      db.warehouses.where("status").equals("active").toArray(),
      db.balances.toArray(),
      db.purchaseOrders.toArray(),
      db.transfers.toArray(),
    ]);
    const productMap = new Map(products.map((p) => [p.id, p]));
    const totalStockUnits = balances.reduce((s, b) => s + b.physicalQty, 0);
    let valuation = 0;
    for (const b of balances) {
      const p = productMap.get(b.productId);
      if (p) valuation += b.physicalQty * p.costPrice;
    }
    let lowStock = 0, outOfStock = 0;
    for (const b of balances) {
      const p = productMap.get(b.productId);
      if (!p) continue;
      const st = this.statusFor(b, p.minStock);
      if (st === "low" || st === "critical") lowStock++;
      if (st === "out") outOfStock++;
    }
    return {
      totalProducts: products.length,
      totalStockUnits,
      valuation,
      activeWarehouses: warehouses.length,
      pendingPOs: pos.filter((x) => ["draft", "submitted", "confirmed", "partially_received"].includes(x.status)).length,
      pendingTransfers: transfers.filter((x) => !["completed", "cancelled"].includes(x.status)).length,
      lowStock,
      outOfStock,
    };
  },
};
