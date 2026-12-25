import { db, uid } from "@/lib/db";
import { logActivity } from "./activity";

export const demoService = {
  async hasData(): Promise<boolean> {
    const count = await db.products.count();
    return count > 0;
  },
  async reset(): Promise<void> {
    await db.transaction("rw", db.tables, async () => {
      for (const t of db.tables) await t.clear();
    });
  },
  async seed(): Promise<void> {
    await this.reset();
    const now = Date.now();

    // Warehouses
    const wh1 = { id: uid("wh"), code: "WH-TAS", name: "Toshkent Main", address: "Toshkent, Uzbekistan", status: "active" as const, createdAt: now, updatedAt: now, isDemo: true, capacity: 10000 };
    const wh2 = { id: uid("wh"), code: "WH-SAM", name: "Samarqand Hub", address: "Samarqand, Uzbekistan", status: "active" as const, createdAt: now, updatedAt: now, isDemo: true, capacity: 5000 };
    const wh3 = { id: uid("wh"), code: "WH-BUX", name: "Buxoro Depot", address: "Buxoro, Uzbekistan", status: "active" as const, createdAt: now, updatedAt: now, isDemo: true, capacity: 3000 };
    await db.warehouses.bulkAdd([wh1, wh2, wh3]);

    // Zones
    await db.zones.bulkAdd([
      { id: uid("zn"), warehouseId: wh1.id, code: "A", name: "Zone A - Electronics", createdAt: now },
      { id: uid("zn"), warehouseId: wh1.id, code: "B", name: "Zone B - Apparel", createdAt: now },
      { id: uid("zn"), warehouseId: wh2.id, code: "A", name: "Zone A", createdAt: now },
    ]);

    // Suppliers
    const sup1 = { id: uid("sup"), code: "SUP-001", name: "TechSource Ltd", contactPerson: "Ali Karimov", phone: "+998901234567", email: "sales@techsource.uz", status: "active" as const, createdAt: now, updatedAt: now, isDemo: true, leadTimeDays: 7, categories: ["Electronics"] };
    const sup2 = { id: uid("sup"), code: "SUP-002", name: "StyleImports", contactPerson: "Dilnoza Yusupova", phone: "+998901112233", email: "orders@styleimports.uz", status: "active" as const, createdAt: now, updatedAt: now, isDemo: true, leadTimeDays: 14, categories: ["Apparel"] };
    await db.suppliers.bulkAdd([sup1, sup2]);

    // Products
    const products = [
      { sku: "PRD-1001", name: "Wireless Mouse", category: "Electronics", brand: "Logi", costPrice: 8, sellingPrice: 15, minStock: 50, reorderQty: 200 },
      { sku: "PRD-1002", name: "Mechanical Keyboard", category: "Electronics", brand: "KeyChron", costPrice: 45, sellingPrice: 89, minStock: 20, reorderQty: 80 },
      { sku: "PRD-1003", name: "USB-C Cable 2m", category: "Electronics", brand: "Anker", costPrice: 3, sellingPrice: 8, minStock: 100, reorderQty: 500 },
      { sku: "PRD-1004", name: "Cotton T-Shirt", category: "Apparel", brand: "StyleCo", costPrice: 6, sellingPrice: 18, minStock: 40, reorderQty: 150 },
      { sku: "PRD-1005", name: "Denim Jeans", category: "Apparel", brand: "StyleCo", costPrice: 20, sellingPrice: 59, minStock: 25, reorderQty: 100 },
      { sku: "PRD-1006", name: "Running Shoes", category: "Apparel", brand: "SportX", costPrice: 35, sellingPrice: 85, minStock: 30, reorderQty: 100 },
      { sku: "PRD-1007", name: "Bluetooth Speaker", category: "Electronics", brand: "JBL", costPrice: 25, sellingPrice: 59, minStock: 15, reorderQty: 60 },
      { sku: "PRD-1008", name: "Power Bank 20k", category: "Electronics", brand: "Anker", costPrice: 18, sellingPrice: 42, minStock: 30, reorderQty: 100 },
    ].map((p) => ({ ...p, id: uid("prd"), uom: "pcs", status: "active" as const, createdAt: now, updatedAt: now, isDemo: true, description: `${p.name} (demo product)` }));

    await db.products.bulkAdd(products);

    // Opening balances
    for (const p of products) {
      const qty = 40 + Math.floor(Math.random() * 120);
      const tx = {
        id: uid("tx"), productId: p.id, warehouseId: wh1.id,
        quantity: qty, movementType: "opening_balance" as const, dateTime: now - 30 * 86400000,
        reason: "Demo opening stock", operatorLabel: "demo", isDemo: true,
      };
      await db.transactions.add(tx);
      await db.balances.add({
        id: [p.id, wh1.id, "-", "-"].join("::"), productId: p.id, warehouseId: wh1.id,
        physicalQty: qty, reservedQty: 0, incomingQty: 0, updatedAt: now,
      });
    }

    // Some stock in second warehouse
    for (const p of products.slice(0, 4)) {
      const qty = 20 + Math.floor(Math.random() * 40);
      await db.transactions.add({
        id: uid("tx"), productId: p.id, warehouseId: wh2.id,
        quantity: qty, movementType: "opening_balance", dateTime: now - 20 * 86400000,
        reason: "Demo opening stock", operatorLabel: "demo", isDemo: true,
      });
      await db.balances.add({
        id: [p.id, wh2.id, "-", "-"].join("::"), productId: p.id, warehouseId: wh2.id,
        physicalQty: qty, reservedQty: 0, incomingQty: 0, updatedAt: now,
      });
    }

    // Purchase order demo
    const po = {
      id: uid("po"), number: `PO-${now.toString().slice(-6)}`, supplierId: sup1.id,
      destinationWarehouseId: wh1.id, orderDate: now, expectedDate: now + 7 * 86400000,
      status: "confirmed" as const, createdAt: now, updatedAt: now, isDemo: true,
      notes: "Demo purchase order",
    };
    await db.purchaseOrders.add(po);
    await db.poLines.add({
      id: uid("pol"), poId: po.id, productId: products[0].id, quantity: 100, unitCost: 8, receivedQty: 0,
    });
    await db.poLines.add({
      id: uid("pol"), poId: po.id, productId: products[1].id, quantity: 30, unitCost: 45, receivedQty: 0,
    });

    // Reservation demo
    const bal = await db.balances.get([products[0].id, wh1.id, "-", "-"].join("::"));
    if (bal && bal.physicalQty > 20) {
      await db.reservations.add({
        id: uid("rsv"), productId: products[0].id, warehouseId: wh1.id, quantity: 10,
        reference: "DEMO-RSV-1", reason: "Customer order", status: "active",
        createdAt: now, updatedAt: now,
      });
      await db.balances.update(bal.id, { reservedQty: 10 });
    }

    await logActivity("system", "demo", "seed", "Demo data generated");
  },
};
