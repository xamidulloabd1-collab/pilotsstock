import { db } from "@/lib/db";
import { inventoryService } from "./inventory";

export interface ReorderItem {
  productId: string; sku: string; name: string;
  warehouseId: string; availableQty: number; minStock: number;
  targetStock: number; incomingQty: number; suggestedQty: number;
  preferredSupplierId?: string; lastCost: number;
}

export const reorderService = {
  async suggest(): Promise<ReorderItem[]> {
    const products = await db.products.where("status").equals("active").toArray();
    const balances = await db.balances.toArray();
    const pos = await db.purchaseOrders.toArray();
    const poLines = await db.poLines.toArray();
    const receipts = await db.receipts.toArray();
    const receiptLines = await db.receiptLines.toArray();

    const pendingPoLineIds = new Set(
      poLines.filter((l) => {
        const po = pos.find((p) => p.id === l.poId);
        return po && ["draft", "submitted", "confirmed", "partially_received"].includes(po.status);
      }).map((l) => l.id)
    );
    const out: ReorderItem[] = [];
    for (const p of products) {
      const pBalances = balances.filter((b) => b.productId === p.id);
      const totalAvail = pBalances.reduce((s, b) => s + (b.physicalQty - b.reservedQty), 0);
      const totalIncoming = pBalances.reduce((s, b) => s + b.incomingQty, 0);
      if (totalAvail > p.minStock) continue;
      const target = Math.max(p.minStock * 2, p.minStock + p.reorderQty);
      const suggested = Math.max(0, target - totalAvail - totalIncoming);
      if (suggested <= 0) continue;
      // last cost
      let lastCost = p.costPrice;
      const lastReceiptLine = receiptLines
        .filter((l) => l.productId === p.id)
        .sort((a, b) => (receipts.find((r) => r.id === b.receiptId)?.receivedAt || 0) - (receipts.find((r) => r.id === a.receiptId)?.receivedAt || 0))[0];
      if (lastReceiptLine) lastCost = lastReceiptLine.unitCost;
      out.push({
        productId: p.id, sku: p.sku, name: p.name,
        warehouseId: pBalances[0]?.warehouseId || "",
        availableQty: totalAvail, minStock: p.minStock, targetStock: target,
        incomingQty: totalIncoming, suggestedQty: suggested,
        lastCost,
      });
    }
    return out;
  },
};
