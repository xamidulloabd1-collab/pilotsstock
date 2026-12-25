import { db, uid } from "@/lib/db";
import { InventoryAudit, InventoryAuditLine } from "@/types";
import { stockLedgerService } from "./ledger";
import { logActivity } from "./activity";

export const auditService = {
  async list() { return db.audits.orderBy("createdAt").reverse().toArray(); },
  async get(id: string) { return db.audits.get(id); },
  async lines(id: string) { return db.auditLines.where("auditId").equals(id).toArray(); },

  async create(warehouseId: string, notes?: string) {
    const a: InventoryAudit = {
      id: uid("aud"), warehouseId, status: "counting", notes,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    await db.audits.add(a);
    const balances = await db.balances.where("warehouseId").equals(warehouseId).toArray();
    for (const b of balances) {
      await db.auditLines.add({
        id: uid("audl"), auditId: a.id, productId: b.productId, variantId: b.variantId,
        expectedQty: b.physicalQty, countedQty: null,
      });
    }
    return a;
  },

  async setCount(lineId: string, countedQty: number, reason?: string) {
    await db.auditLines.update(lineId, { countedQty, reason });
  },

  async approve(auditId: string) {
    const a = await db.audits.get(auditId);
    if (!a) throw new Error("Not found");
    await db.audits.update(auditId, { status: "approved", updatedAt: Date.now() });
  },

  async post(auditId: string, operator = "auditor") {
    const a = await db.audits.get(auditId);
    if (!a || a.status !== "approved") throw new Error("Approve first");
    const lines = await db.auditLines.where("auditId").equals(auditId).toArray();
    for (const l of lines) {
      if (l.countedQty === null) continue;
      const diff = l.countedQty - l.expectedQty;
      if (diff === 0) continue;
      await stockLedgerService.post({
        productId: l.productId, variantId: l.variantId, warehouseId: a.warehouseId,
        quantity: diff, movementType: "adjustment",
        referenceDoc: `AUDIT-${auditId.slice(-6)}`,
        reason: l.reason || "Audit adjustment", operatorLabel: operator,
      });
      await db.auditLines.update(l.id, { postedTxId: "posted" });
    }
    await db.audits.update(auditId, { status: "posted", updatedAt: Date.now() });
    await logActivity("audit", auditId, "post", "Audit posted");
  },
};
