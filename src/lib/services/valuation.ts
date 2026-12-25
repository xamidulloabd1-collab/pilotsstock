import { db } from "@/lib/db";

export const valuationService = {
  async weightedAverage() {
    const balances = await db.balances.toArray();
    const products = await db.products.toArray();
    const productMap = new Map(products.map((p) => [p.id, p]));
    let total = 0;
    const byWarehouse: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    for (const b of balances) {
      const p = productMap.get(b.productId);
      if (!p) continue;
      const value = b.physicalQty * p.costPrice;
      total += value;
      byWarehouse[b.warehouseId] = (byWarehouse[b.warehouseId] || 0) + value;
      byCategory[p.category] = (byCategory[p.category] || 0) + value;
    }
    return { total, byWarehouse, byCategory };
  },
};
