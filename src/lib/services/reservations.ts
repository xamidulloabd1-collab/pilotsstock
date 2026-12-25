import { db, uid } from "@/lib/db";
import { StockReservation } from "@/types";
import { stockLedgerService } from "./ledger";
import { logActivity } from "./activity";

export const reservationService = {
  async list() { return db.reservations.orderBy("createdAt").reverse().toArray(); },

  async create(input: { productId: string; variantId?: string; warehouseId: string; quantity: number; reference?: string; reason?: string; expiresAt?: number }) {
    const r: StockReservation = {
      id: uid("rsv"), ...input, status: "active",
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    const bal = await stockLedgerService.getBalance(input.productId, input.warehouseId, input.variantId);
    if (!bal) throw new Error("No stock balance");
    if (bal.physicalQty - bal.reservedQty < input.quantity) throw new Error("Insufficient available stock");
    await stockLedgerService.post({
      productId: input.productId, variantId: input.variantId, warehouseId: input.warehouseId,
      quantity: 0, movementType: "reservation", reservationDelta: input.quantity,
      referenceDoc: input.reference, reason: input.reason,
    });
    await db.reservations.add(r);
    await logActivity("reservation", r.id, "create", `Reserved ${input.quantity}`);
    return r;
  },

  async release(id: string) {
    const r = await db.reservations.get(id);
    if (!r || r.status !== "active") throw new Error("Not active");
    await stockLedgerService.post({
      productId: r.productId, variantId: r.variantId, warehouseId: r.warehouseId,
      quantity: 0, movementType: "reservation_release", reservationDelta: -r.quantity,
      referenceDoc: r.reference,
    });
    await db.reservations.update(id, { status: "released", updatedAt: Date.now() });
  },

  async fulfill(id: string, operator = "system") {
    const r = await db.reservations.get(id);
    if (!r || r.status !== "active") throw new Error("Not active"); // idempotency
    await stockLedgerService.post({
      productId: r.productId, variantId: r.variantId, warehouseId: r.warehouseId,
      quantity: -r.quantity, movementType: "reservation_fulfill",
      reservationDelta: -r.quantity, referenceDoc: r.reference, operatorLabel: operator,
    });
    await db.reservations.update(id, { status: "fulfilled", updatedAt: Date.now() });
  },
};
