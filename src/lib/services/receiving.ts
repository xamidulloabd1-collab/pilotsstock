import { db, uid } from "@/lib/db";
import { GoodsReceipt, GoodsReceiptLine } from "@/types";
import { stockLedgerService } from "./ledger";
import { logActivity } from "./activity";

export const receivingService = {
  async list() { return db.receipts.orderBy("receivedAt").reverse().toArray(); },
  async byPO(poId: string) { return db.receipts.where("poId").equals(poId).toArray(); },
  async linesByReceipt(id: string) { return db.receiptLines.where("receiptId").equals(id).toArray(); },

  async receive(input: {
    poId: string; warehouseId: string; notes?: string;
    lines: { poLineId: string; productId: string; variantId?: string; receivedQty: number; damagedQty: number; rejectedQty: number; unitCost: number; locationId?: string }[];
    operatorLabel?: string;
  }) {
    const po = await db.purchaseOrders.get(input.poId);
    if (!po) throw new Error("PO not found");
    if (!["confirmed", "partially_received"].includes(po.status)) throw new Error("PO not receivable");
    const receipt: GoodsReceipt = {
      id: uid("gr"), poId: input.poId, warehouseId: input.warehouseId,
      receivedAt: Date.now(), notes: input.notes, createdAt: Date.now(),
    };
    await db.transaction("rw", [db.receipts, db.receiptLines, db.poLines, db.purchaseOrders, db.transactions, db.balances], async () => {
      await db.receipts.add(receipt);
      for (const l of input.lines) {
        const good = Math.max(0, l.receivedQty - l.damagedQty - l.rejectedQty);
        const line: GoodsReceiptLine = {
          id: uid("grl"), receiptId: receipt.id, poLineId: l.poLineId,
          productId: l.productId, variantId: l.variantId,
          receivedQty: l.receivedQty, damagedQty: l.damagedQty, rejectedQty: l.rejectedQty,
          locationId: l.locationId, unitCost: l.unitCost,
        };
        await db.receiptLines.add(line);
        if (good > 0) {
          await stockLedgerService.post({
            productId: l.productId, variantId: l.variantId, warehouseId: input.warehouseId,
            locationId: l.locationId, quantity: good, movementType: "goods_received",
            referenceDoc: `GR-${receipt.id.slice(-6)}`, operatorLabel: input.operatorLabel || "receiver",
          });
        }
        const poLine = await db.poLines.get(l.poLineId);
        if (poLine) {
          await db.poLines.update(l.poLineId, { receivedQty: (poLine.receivedQty || 0) + good });
        }
      }
    });
    // PO status
    const poLines = await db.poLines.where("poId").equals(input.poId).toArray();
    const allDone = poLines.every((l) => l.receivedQty >= l.quantity);
    await db.purchaseOrders.update(input.poId, {
      status: allDone ? "received" : "partially_received", updatedAt: Date.now(),
    });
    await logActivity("goods_receipt", receipt.id, "create", `Receipt for PO ${po.number}`);
    return receipt;
  },
};
