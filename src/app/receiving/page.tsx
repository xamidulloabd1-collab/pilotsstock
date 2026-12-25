"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { receivingService } from "@/lib/services/receiving";
import { PurchaseOrder, PurchaseOrderLine, Product, Warehouse, GoodsReceipt } from "@/types";
import { fmtDateTime } from "@/lib/utils/format";

export default function ReceivingPage() {
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [selectedPO, setSelectedPO] = useState<string>("");
  const [poLines, setPoLines] = useState<PurchaseOrderLine[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [receipts, setReceipts] = useState<GoodsReceipt[]>([]);
  const [received, setReceived] = useState<Record<string, number>>({});
  const [damaged, setDamaged] = useState<Record<string, number>>({});
  const [rejected, setRejected] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");

  const load = async () => {
    const [poList, prods, whs, rcs] = await Promise.all([
      db.purchaseOrders.toArray(), db.products.toArray(), db.warehouses.toArray(), db.receipts.orderBy("receivedAt").reverse().toArray(),
    ]);
    setPos(poList.filter((p) => ["confirmed", "partially_received"].includes(p.status)));
    setProducts(prods); setWarehouses(whs); setReceipts(rcs);
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selectedPO) { setPoLines([]); return; }
    (async () => {
      const lines = await db.poLines.where("poId").equals(selectedPO).toArray();
      setPoLines(lines);
      const r: Record<string, number> = {}, d: Record<string, number> = {}, rj: Record<string, number> = {};
      for (const l of lines) { r[l.id] = 0; d[l.id] = 0; rj[l.id] = 0; }
      setReceived(r); setDamaged(d); setRejected(rj);
    })();
  }, [selectedPO]);

  const pm = new Map(products.map((p) => [p.id, p]));
  const wm = new Map(warehouses.map((w) => [w.id, w]));

  const confirm = async () => {
    const po = pos.find((p) => p.id === selectedPO);
    if (!po) return;
    const lines = poLines
      .map((l) => ({
        poLineId: l.id, productId: l.productId, variantId: l.variantId,
        receivedQty: received[l.id] || 0, damagedQty: damaged[l.id] || 0,
        rejectedQty: rejected[l.id] || 0, unitCost: l.unitCost,
      }))
      .filter((l) => l.receivedQty > 0);
    if (!lines.length) { alert("Enter at least one received quantity"); return; }
    try {
      await receivingService.receive({
        poId: selectedPO, warehouseId: po.destinationWarehouseId, notes, lines, operatorLabel: "receiver",
      });
      setSelectedPO(""); setNotes(""); load();
    } catch (e: any) { alert(e.message); }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Goods Receiving</h1>

        <Card>
          <CardHeader><CardTitle>Select Purchase Order</CardTitle></CardHeader>
          <CardBody>
            <Select value={selectedPO} onChange={(e) => setSelectedPO(e.target.value)}>
              <option value="">Select confirmed PO...</option>
              {pos.map((po) => (
                <option key={po.id} value={po.id}>{po.number} — {wm.get(po.destinationWarehouseId)?.name}</option>
              ))}
            </Select>
          </CardBody>
        </Card>

        {selectedPO && (
          <Card>
            <CardHeader><CardTitle>Receive Lines</CardTitle></CardHeader>
            <CardBody>
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3 text-right">Ordered</th>
                      <th className="py-2 pr-3 text-right">Already Received</th>
                      <th className="py-2 pr-3 text-right">Remaining</th>
                      <th className="py-2 pr-3">Received</th>
                      <th className="py-2 pr-3">Damaged</th>
                      <th className="py-2 pr-3">Rejected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {poLines.map((l) => {
                      const remaining = l.quantity - (l.receivedQty || 0);
                      return (
                        <tr key={l.id} className="border-b">
                          <td className="py-2 pr-3">{pm.get(l.productId)?.name}</td>
                          <td className="py-2 pr-3 text-right">{l.quantity}</td>
                          <td className="py-2 pr-3 text-right">{l.receivedQty || 0}</td>
                          <td className="py-2 pr-3 text-right font-medium">{remaining}</td>
                          <td className="py-2 pr-3"><Input type="number" className="w-24 h-8" value={received[l.id] || 0} onChange={(e) => setReceived({ ...received, [l.id]: Number(e.target.value) })} /></td>
                          <td className="py-2 pr-3"><Input type="number" className="w-20 h-8" value={damaged[l.id] || 0} onChange={(e) => setDamaged({ ...damaged, [l.id]: Number(e.target.value) })} /></td>
                          <td className="py-2 pr-3"><Input type="number" className="w-20 h-8" value={rejected[l.id] || 0} onChange={(e) => setRejected({ ...rejected, [l.id]: Number(e.target.value) })} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <label className="text-xs font-medium">Notes</label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional receiving notes" />
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={confirm}>Confirm Receiving</Button>
              </div>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader><CardTitle>Receiving History</CardTitle></CardHeader>
          <CardBody>
            {receipts.length === 0 && <p className="text-sm text-graphite-500">No receipts yet</p>}
            <div className="space-y-2">
              {receipts.slice(0, 20).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-sm border-b pb-2">
                  <div>
                    <div className="font-medium">Receipt #{r.id.slice(-6)}</div>
                    <div className="text-xs text-graphite-500">{wm.get(r.warehouseId)?.name} · {fmtDateTime(r.receivedAt)}</div>
                  </div>
                  <Badge variant="healthy">Posted</Badge>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}
