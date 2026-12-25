import { db, uid } from "@/lib/db";
import { WarehouseTransfer, TransferLine } from "@/types";
import { stockLedgerService } from "./ledger";
import { logActivity } from "./activity";

export const transferService = {
  async list() { return db.transfers.orderBy("createdAt").reverse().toArray(); },
  async get(id: string) { return db.transfers.get(id); },
  async lines(id: string) { return db.transferLines.where("transferId").equals(id).toArray(); },

  async create(input: { reference: string; sourceWarehouseId: string; destWarehouseId: string; notes?: string; lines: { productId: string; variantId?: string; qty: number }[] }) {
    if (input.sourceWarehouseId === input.destWarehouseId) throw new Error("Source and destination must differ");
    if (!input.lines.length) throw new Error("Add at least one line");
    const now = Date.now();
    const t: WarehouseTransfer = {
      id: uid("trf"), reference: input.reference, sourceWarehouseId: input.sourceWarehouseId,
      destWarehouseId: input.destWarehouseId, status: "requested", notes: input.notes,
      requestedDate: now, createdAt: now, updatedAt: now,
    };
    await db.transaction("rw", [db.transfers, db.transferLines], async () => {
      await db.transfers.add(t);
      for (const l of input.lines) {
        await db.transferLines.add({
          id: uid("trl"), transferId: t.id, productId: l.productId, variantId: l.variantId,
          requestedQty: l.qty, approvedQty: 0, dispatchedQty: 0, receivedQty: 0,
        });
      }
    });
    await logActivity("transfer", t.id, "create", `Transfer ${t.reference} requested`);
    return t;
  },

  async approve(id: string, lines: { lineId: string; approvedQty: number }[]) {
    const t = await db.transfers.get(id);
    if (!t || t.status !== "requested") throw new Error("Transfer not in requested state");
    await db.transaction("rw", [db.transfers, db.transferLines, db.reservations], async () => {
      for (const l of lines) {
        await db.transferLines.update(l.lineId, { approvedQty: l.approvedQty });
      }
      await db.transfers.update(id, { status: "approved", updatedAt: Date.now() });
    });
    await logActivity("transfer", id, "approve", `Transfer approved`);
  },

  async dispatch(id: string, operator = "system") {
    const t = await db.transfers.get(id);
    if (!t) throw new Error("Not found");
    if (!["approved"].includes(t.status)) throw new Error("Only approved transfers can be dispatched");
    const lines = await db.transferLines.where("transferId").equals(id).toArray();
    for (const l of lines) {
      if (l.approvedQty <= 0) continue;
      await stockLedgerService.post({
        productId: l.productId, variantId: l.variantId, warehouseId: t.sourceWarehouseId,
        quantity: -l.approvedQty, movementType: "transfer_out",
        referenceDoc: t.reference, operatorLabel: operator,
      });
      await db.transferLines.update(l.id, { dispatchedQty: l.approvedQty });
    }
    await db.transfers.update(id, { status: "in_transit", updatedAt: Date.now() });
    await logActivity("transfer", id, "dispatch", `Transfer dispatched`);
  },

  async receive(id: string, receipts: { lineId: string; qty: number }[], operator = "system") {
    const t = await db.transfers.get(id);
    if (!t) throw new Error("Not found");
    if (!["in_transit", "partially_received"].includes(t.status)) throw new Error("Transfer not receivable");
    const lines = await db.transferLines.where("transferId").equals(id).toArray();
    for (const r of receipts) {
      const line = lines.find((x) => x.id === r.lineId);
      if (!line) continue;
      const remaining = line.dispatchedQty - line.receivedQty;
      const take = Math.min(r.qty, remaining);
      if (take <= 0) continue;
      await stockLedgerService.post({
        productId: line.productId, variantId: line.variantId, warehouseId: t.destWarehouseId,
        quantity: take, movementType: "transfer_in",
        referenceDoc: t.reference, operatorLabel: operator,
      });
      await db.transferLines.update(line.id, { receivedQty: line.receivedQty + take });
    }
    const updated = await db.transferLines.where("transferId").equals(id).toArray();
    const allDone = updated.every((l) => l.receivedQty >= l.dispatchedQty);
    await db.transfers.update(id, { status: allDone ? "completed" : "partially_received", updatedAt: Date.now() });
    await logActivity("transfer", id, "receive", `Transfer received`);
  },

  async cancel(id: string) {
    await db.transfers.update(id, { status: "cancelled", updatedAt: Date.now() });
  },
};
