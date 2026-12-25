import { describe, it, expect, beforeEach } from "vitest";
import { db, uid } from "@/lib/db";
import { stockLedgerService } from "@/lib/services/ledger";
import { reservationService } from "@/lib/services/reservations";

describe("StockLedgerService", () => {
  beforeEach(async () => {
    await db.transaction("rw", db.tables, async () => {
      for (const t of db.tables) await t.clear();
    });
  });

  it("rejects negative physical stock", async () => {
    await expect(
      stockLedgerService.post({
        productId: "p1", warehouseId: "w1", quantity: -10,
        movementType: "goods_issued", operatorLabel: "test",
      })
    ).rejects.toThrow("Insufficient");
  });

  it("posting and balance reconcile", async () => {
    const p = "p1", w = "w1";
    await stockLedgerService.post({ productId: p, warehouseId: w, quantity: 100, movementType: "opening_balance" });
    await stockLedgerService.post({ productId: p, warehouseId: w, quantity: 50, movementType: "goods_received" });
    await stockLedgerService.post({ productId: p, warehouseId: w, quantity: -30, movementType: "goods_issued" });
    const bal = await stockLedgerService.getBalance(p, w);
    expect(bal?.physicalQty).toBe(120);
    const rec = await stockLedgerService.reconcile();
    expect(rec.ok).toBe(true);
  });

  it("reservation reduces available not physical", async () => {
    const p = "p2", w = "w2";
    await stockLedgerService.post({ productId: p, warehouseId: w, quantity: 50, movementType: "opening_balance" });
    await reservationService.create({ productId: p, warehouseId: w, quantity: 20 });
    const bal = await stockLedgerService.getBalance(p, w);
    expect(bal?.physicalQty).toBe(50);
    expect(bal?.reservedQty).toBe(20);
  });

  it("reservation fulfillment idempotent", async () => {
    const p = "p3", w = "w3";
    await stockLedgerService.post({ productId: p, warehouseId: w, quantity: 30, movementType: "opening_balance" });
    const r = await reservationService.create({ productId: p, warehouseId: w, quantity: 10 });
    await reservationService.fulfill(r.id);
    await expect(reservationService.fulfill(r.id)).rejects.toThrow();
    const bal = await stockLedgerService.getBalance(p, w);
    expect(bal?.physicalQty).toBe(20);
    expect(bal?.reservedQty).toBe(0);
  });
});
