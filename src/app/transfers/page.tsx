"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { transferService } from "@/lib/services/transfers";
import { db } from "@/lib/db";
import { Warehouse, Product, WarehouseTransfer } from "@/types";
import { Plus } from "lucide-react";

export default function TransfersPage() {
  const [list, setList] = useState<WarehouseTransfer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    reference: "", sourceWarehouseId: "", destWarehouseId: "", notes: "",
    productId: "", qty: 0,
  });

  const load = async () => {
    setList(await transferService.list());
    setWarehouses(await db.warehouses.where("status").equals("active").toArray());
    setProducts(await db.products.where("status").equals("active").toArray());
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    setErr("");
    if (!form.sourceWarehouseId || !form.destWarehouseId || !form.productId || form.qty <= 0) {
      setErr("Fill all fields correctly"); return;
    }
    try {
      await transferService.create({
        reference: form.reference || `TRF-${Date.now().toString().slice(-6)}`,
        sourceWarehouseId: form.sourceWarehouseId,
        destWarehouseId: form.destWarehouseId,
        notes: form.notes,
        lines: [{ productId: form.productId, qty: form.qty }],
      });
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  };

  const approve = async (t: WarehouseTransfer) => {
    const lines = await transferService.lines(t.id);
    await transferService.approve(t.id, lines.map((l) => ({ lineId: l.id, approvedQty: l.requestedQty })));
    load();
  };

  const dispatch = async (t: WarehouseTransfer) => {
    try { await transferService.dispatch(t.id); load(); } catch (e: any) { alert(e.message); }
  };

  const receive = async (t: WarehouseTransfer) => {
    const lines = await transferService.lines(t.id);
    await transferService.receive(t.id, lines.map((l) => ({ lineId: l.id, qty: l.dispatchedQty - l.receivedQty })));
    load();
  };

  const wm = new Map(warehouses.map((w) => [w.id, w]));

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Warehouse Transfers</h1>
          <Button onClick={() => { setForm({ reference: "", sourceWarehouseId: "", destWarehouseId: "", notes: "", productId: "", qty: 0 }); setErr(""); setOpen(true); }}>
            <Plus size={16} /> New Transfer
          </Button>
        </div>

        <Card>
          <CardBody>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Source</th>
                    <th className="py-2 pr-3">Destination</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-graphite-500">No transfers</td></tr>}
                  {list.map((t) => (
                    <tr key={t.id} className="border-b">
                      <td className="py-2 pr-3 font-mono text-xs">{t.reference}</td>
                      <td className="py-2 pr-3">{wm.get(t.sourceWarehouseId)?.name}</td>
                      <td className="py-2 pr-3">{wm.get(t.destWarehouseId)?.name}</td>
                      <td className="py-2 pr-3"><Badge>{t.status.replace("_", " ")}</Badge></td>
                      <td className="py-2 pr-3">
                        <div className="flex gap-1">
                          {t.status === "requested" && <Button size="sm" onClick={() => approve(t)}>Approve</Button>}
                          {t.status === "approved" && <Button size="sm" onClick={() => dispatch(t)}>Dispatch</Button>}
                          {["in_transit", "partially_received"].includes(t.status) && <Button size="sm" onClick={() => receive(t)}>Receive</Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        <Dialog open={open} onClose={() => setOpen(false)} title="New Transfer">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium">Reference (optional)</label>
              <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Auto-generated if empty" />
            </div>
            <div>
              <label className="text-xs font-medium">Source Warehouse</label>
              <Select value={form.sourceWarehouseId} onChange={(e) => setForm({ ...form, sourceWarehouseId: e.target.value })}>
                <option value="">Select...</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Destination Warehouse</label>
              <Select value={form.destWarehouseId} onChange={(e) => setForm({ ...form, destWarehouseId: e.target.value })}>
                <option value="">Select...</option>
                {warehouses.filter((w) => w.id !== form.sourceWarehouseId).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Product</label>
              <Select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
                <option value="">Select...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Quantity</label>
              <Input type="number" value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-medium">Notes</label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          {err && <div className="mt-3 text-sm text-signal">{err}</div>}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={create}>Create Transfer</Button>
          </div>
        </Dialog>
      </div>
    </AppShell>
  );
}
