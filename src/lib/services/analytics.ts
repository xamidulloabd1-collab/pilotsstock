import { db } from "@/lib/db";
import { subDays } from "date-fns";

export const analyticsService = {
  async movementsInOut(days = 14) {
    const since = subDays(new Date(), days).getTime();
    const txs = await db.transactions.where("dateTime").above(since).toArray();
    const buckets: Record<string, { inQty: number; outQty: number }> = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      buckets[d] = { inQty: 0, outQty: 0 };
    }
    for (const t of txs) {
      const d = new Date(t.dateTime).toISOString().slice(0, 10);
      if (!buckets[d]) continue;
      if (t.quantity > 0) buckets[d].inQty += t.quantity;
      else buckets[d].outQty += Math.abs(t.quantity);
    }
    return Object.entries(buckets).map(([date, v]) => ({ date, ...v }));
  },

  async stockByWarehouse() {
    const balances = await db.balances.toArray();
    const warehouses = await db.warehouses.toArray();
    const map = new Map(warehouses.map((w) => [w.id, w.name]));
    const out: Record<string, { name: string; qty: number }> = {};
    for (const b of balances) {
      const name = map.get(b.warehouseId) || b.warehouseId;
      if (!out[b.warehouseId]) out[b.warehouseId] = { name, qty: 0 };
      out[b.warehouseId].qty += b.physicalQty;
    }
    return Object.values(out);
  },

  async stockByCategory() {
    const balances = await db.balances.toArray();
    const products = await db.products.toArray();
    const map = new Map(products.map((p) => [p.id, p.category]));
    const out: Record<string, number> = {};
    for (const b of balances) {
      const c = map.get(b.productId) || "Other";
      out[c] = (out[c] || 0) + b.physicalQty;
    }
    return Object.entries(out).map(([category, qty]) => ({ category, qty }));
  },

  async fastSlowMoving(days = 30) {
    const since = subDays(new Date(), days).getTime();
    const txs = await db.transactions.where("dateTime").above(since).toArray();
    const products = await db.products.toArray();
    const usage: Record<string, number> = {};
    for (const t of txs) {
      if (t.quantity < 0) usage[t.productId] = (usage[t.productId] || 0) + Math.abs(t.quantity);
    }
    const arr = products.map((p) => ({
      productId: p.id, sku: p.sku, name: p.name, usageQty: usage[p.id] || 0,
    }));
    arr.sort((a, b) => b.usageQty - a.usageQty);
    return { fast: arr.slice(0, 5), slow: arr.slice(-5).reverse() };
  },
};
