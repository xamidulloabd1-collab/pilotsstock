import { db, uid } from "@/lib/db";
import { PurchaseOrder } from "@/types";
import { logActivity } from "./activity";

export const procurementService = {
  async list() { return db.purchaseOrders.orderBy("createdAt").reverse().toArray(); },
  async get(id: string) { return db.purchaseOrders.get(id); },
  async lines(id: string) { return db.poLines.where("poId").equals(id).toArray(); },

  async create(input: { number: string; supplierId: string; destinationWarehouseId: string; expectedDate?: number; notes?: string; lines: { productId: string; variantId?: string; quantity: number; unitCost: number }[] }) {
    const now = Date.now();
    const po: PurchaseOrder = {
      id: uid("po"), number: input.number, supplierId: input.supplierId,
      destinationWarehouseId: input.destinationWarehouseId, orderDate: now,
      expectedDate: input.expectedDate, notes: input.notes,
      status: "draft", createdAt: now, updatedAt: now,
    };
    await db.transaction("rw", [db.purchaseOrders, db.poLines], async () => {
      await db.purchaseOrders.add(po);
      for (const l of input.lines) {
        await db.poLines.add({
          id: uid("pol"), poId: po.id, productId: l.productId, variantId: l.variantId,
          quantity: l.quantity, unitCost: l.unitCost, receivedQty: 0,
        });
      }
    });
    await logActivity("purchase_order", po.id, "create", `PO ${po.number} created`);
    return po;
  },

  async submit(id: string) {
    const po = await db.purchaseOrders.get(id);
    if (!po || po.status !== "draft") throw new Error("Only draft PO can be submitted");
    await db.purchaseOrders.update(id, { status: "submitted", updatedAt: Date.now() });
  },

  async confirm(id: string) {
    const po = await db.purchaseOrders.get(id);
    if (!po || po.status !== "submitted") throw new Error("Only submitted PO can be confirmed");
    await db.purchaseOrders.update(id, { status: "confirmed", updatedAt: Date.now() });
  },

  async cancel(id: string) {
    await db.purchaseOrders.update(id, { status: "cancelled", updatedAt: Date.now() });
  },

  async duplicate(id: string) {
    const po = await db.purchaseOrders.get(id);
    if (!po) throw new Error("Not found");
    const lines = await db.poLines.where("poId").equals(id).toArray();
    return this.create({
      number: `${po.number}-COPY`, supplierId: po.supplierId,
      destinationWarehouseId: po.destinationWarehouseId, notes: po.notes,
      lines: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity, unitCost: l.unitCost })),
    });
  },
};
