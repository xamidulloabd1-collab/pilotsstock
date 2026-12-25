"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { procurementService } from "@/lib/services/procurement";
import { db } from "@/lib/db";
import { Supplier, Warehouse, Product, PurchaseOrder } from "@/types";
import { Plus, Copy } from "lucide-react";
import { fmtMoney } from "@/lib/utils/format";

export default function ProcurementPage() {
  const [list, setList] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    number: "", supplierId: "", destinationWarehouseId: "", expectedDate: "",
    productId: "", quantity: 0, unitCost: 0, notes: "",
  });

  const load = async () => {
    setList(await procurementService.list());
    setSuppliers(await db.suppliers.where("status").equals("active").toArray());
    setWarehouses(await db.warehouses.where("status").equals("active").toArray());
    setProducts(await db.products.where("status").equals("active").toArray());
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    setErr("");
    if (!form.supplierId || !form.destinationWarehouseId || !form.productId || form.quantity <= 0) {
      setErr("Fill all fields correctly"); return;
    }
    try {
      await procurementService.create({
        number: form.number || `PO-${Date.now().toString().slice(-6)}`,
        supplierId: form.supplierId,
        destinationWarehouseId: form.destinationWarehouseId,
        expectedDate: form.expectedDate ? new Date(form.expectedDate).getTime() : undefined,
        notes: form.notes,
        lines: [{ productId: form.productId, quantity: form.quantity, unitCost: form.unitCost }],
      });
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  };

  const sm = new Map(suppliers.map((s) => [s.id, s]));
  const wm = new Map(warehouses.map((w) => [w.id, w]));

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Procurement — Purchase Orders</h1>
          <Button onClick={() => { setForm({ number: "", supplierId: "", destinationWarehouseId: "", expectedDate: "", productId: "", quantity: 0, unitCost: 0, notes: "" }); setErr(""); setOpen(true); }}>
            <Plus size={16} /> New PO
          </Button>
        </div>

        <Card>
          <CardBody>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 pr-3">PO Number</th>
                    <th className="py-2 pr-3">Supplier</th>
                    <th className="py-2 pr-3">Warehouse</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-graphite-500">No purchase orders</td></tr>}
                  {list.map((po) => (
                    <tr key={po.id} className="border-b">
                      <td className="py-2 pr-3 font-mono text-xs">{po.number}</td>
                      <td className="py-2 pr-3">{sm.get(po.supplierId)?.name}</td>
                      <td className="py-2 pr-3">{wm.get(po.destinationWarehouseId)?.name}</td>
                      <td className="py-2 pr-3"><Badge>{po.status.replace("_", " ")}</Badge></td>
                      <td className="py-2 pr-3">
                        <div className="flex gap-1">
                          {po.status === "draft" && <Button size="sm" onClick={() => procurementService.submit(po.id).then(load)}>Submit</Button>}
                          {po.status === "submitted" && <Button size="sm" onClick={() => procurementService.confirm(po.id).then(load)}>Confirm</Button>}
                          <Button size="sm" variant="ghost" onClick={() => procurementService.duplicate(po.id).then(load)}><Copy size={14} /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        <Dialog open={open} onClose={() => setOpen(false)} title="New Purchase Order">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium">PO Number (auto if empty)</label>
              <Input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Supplier</label>
              <Select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
                <option value="">Select...</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Destination Warehouse</label>
              <Select value={form.destinationWarehouseId} onChange={(e) => setForm({ ...form, destinationWarehouseId: e.target.value })}>
                <option value="">Select...</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Product</label>
              <Select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
                <option value="">Select...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Quantity</label>
                <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
              </div>
              <div>
                <label className="text-xs font-medium">Unit Cost</label>
                <Input type="number" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: Number(e.target.value) })} />
              </div>
            </div>
            <div className="text-sm text-graphite-500">Total: {fmtMoney(form.quantity * form.unitCost)}</div>
            <div>
              <label className="text-xs font-medium">Expected Date</label>
              <Input type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Notes</label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          {err && <div className="mt-3 text-sm text-signal">{err}</div>}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={create}>Create PO</Button>
          </div>
        </Dialog>
      </div>
    </AppShell>
  );
}
