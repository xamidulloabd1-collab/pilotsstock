"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reorderService, ReorderItem } from "@/lib/services/reorder";
import { procurementService } from "@/lib/services/procurement";
import { db } from "@/lib/db";
import { Supplier } from "@/types";
import { fmtMoney } from "@/lib/utils/format";

export default function ReorderPage() {
  const [items, setItems] = useState<ReorderItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [editable, setEditable] = useState<Record<string, number>>({});

  const load = async () => {
    const r = await reorderService.suggest();
    setItems(r);
    const m: Record<string, number> = {};
    r.forEach((x) => (m[x.productId] = x.suggestedQty));
    setEditable(m);
    setSuppliers(await db.suppliers.where("status").equals("active").toArray());
  };
  useEffect(() => { load(); }, []);

  const createPOForItem = async (item: ReorderItem) => {
    const qty = editable[item.productId] || item.suggestedQty;
    if (qty <= 0) return;
    if (!item.warehouseId) { alert("No warehouse linked for this product"); return; }
    const supplier = suppliers[0];
    if (!supplier) { alert("Create a supplier first"); return; }
    await procurementService.create({
      number: `PO-RL-${Date.now().toString().slice(-6)}`,
      supplierId: supplier.id,
      destinationWarehouseId: item.warehouseId,
      lines: [{ productId: item.productId, quantity: qty, unitCost: item.lastCost }],
    });
    alert(`PO created for ${item.name} (qty ${qty})`);
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Reorder Planner</h1>
          <p className="text-sm text-graphite-500">Suggested qty = Target − Available − Incoming (based on local data)</p>
        </div>

        <Card>
          <CardBody>
            {items.length === 0 && <p className="text-sm text-graphite-500 py-8 text-center">All products are adequately stocked ✓</p>}
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3 text-right">Available</th>
                    <th className="py-2 pr-3 text-right">Min</th>
                    <th className="py-2 pr-3 text-right">Incoming</th>
                    <th className="py-2 pr-3 text-right">Target</th>
                    <th className="py-2 pr-3 text-right">Suggested</th>
                    <th className="py-2 pr-3 text-right">Last Cost</th>
                    <th className="py-2 pr-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.productId} className="border-b">
                      <td className="py-2 pr-3 font-mono text-xs">{it.sku}</td>
                      <td className="py-2 pr-3 font-medium">{it.name}</td>
                      <td className="py-2 pr-3 text-right">{it.availableQty}</td>
                      <td className="py-2 pr-3 text-right">{it.minStock}</td>
                      <td className="py-2 pr-3 text-right">{it.incomingQty}</td>
                      <td className="py-2 pr-3 text-right">{it.targetStock}</td>
                      <td className="py-2 pr-3 text-right">
                        <input type="number" className="w-20 h-8 rounded border px-2 text-right"
                          value={editable[it.productId] || 0}
                          onChange={(e) => setEditable({ ...editable, [it.productId]: Number(e.target.value) })} />
                      </td>
                      <td className="py-2 pr-3 text-right">{fmtMoney(it.lastCost)}</td>
                      <td className="py-2 pr-3"><Button size="sm" onClick={() => createPOForItem(it)}>Create PO</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}
