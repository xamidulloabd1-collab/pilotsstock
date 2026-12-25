"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { inventoryService, StockStatus } from "@/lib/services/inventory";
import { stockLedgerService } from "@/lib/services/ledger";
import { StockBalance, Product, Warehouse } from "@/types";
import { fmtNum } from "@/lib/utils/format";
import { downloadCSV, toCSV } from "@/lib/export/csv";
import { Download } from "lucide-react";

interface Row {
  balance: StockBalance;
  product?: Product;
  warehouse?: Warehouse;
  available: number;
  status: StockStatus;
}

export default function InventoryPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [wh, setWh] = useState("");
  const [status, setStatus] = useState("");
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  const load = async () => {
    const [balances, products, whs] = await Promise.all([
      db.balances.toArray(), db.products.toArray(), db.warehouses.toArray(),
    ]);
    const pm = new Map(products.map((p) => [p.id, p]));
    const wm = new Map(whs.map((w) => [w.id, w]));
    setWarehouses(whs);
    const rs: Row[] = balances.map((b) => {
      const p = pm.get(b.productId);
      const available = inventoryService.available(b);
      const st = p ? inventoryService.statusFor(b, p.minStock) : "healthy";
      return { balance: b, product: p, warehouse: wm.get(b.warehouseId), available, status: st };
    });
    setRows(rs);
  };
  useEffect(() => { load(); }, []);

  const filtered = rows.filter((r) => {
    if (wh && r.balance.warehouseId !== wh) return false;
    if (status && r.status !== status) return false;
    if (q && !(r.product?.name || "").toLowerCase().includes(q.toLowerCase()) && !(r.product?.sku || "").toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const exportCSV = () => {
    const csv = toCSV(filtered.map((r) => ({
      sku: r.product?.sku, name: r.product?.name, warehouse: r.warehouse?.name,
      physical: r.balance.physicalQty, reserved: r.balance.reservedQty,
      available: r.available, incoming: r.balance.incomingQty, status: r.status,
    })));
    downloadCSV("inventory.csv", csv);
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Inventory</h1>
            <p className="text-sm text-graphite-500">Available = Physical − Reserved</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV}><Download size={16} /> Export</Button>
          </div>
        </div>

        <Card>
          <CardBody>
            <div className="flex gap-2 mb-4 flex-wrap">
              <Input className="flex-1 min-w-[200px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product..." />
              <Select value={wh} onChange={(e) => setWh(e.target.value)} className="w-48">
                <option value="">All warehouses</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
              <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
                <option value="">All statuses</option>
                <option value="healthy">Healthy</option>
                <option value="low">Low</option>
                <option value="critical">Critical</option>
                <option value="out">Out</option>
                <option value="incoming">Incoming</option>
                <option value="reserved">Reserved</option>
              </Select>
            </div>

            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Warehouse</th>
                    <th className="py-2 pr-3 text-right">Physical</th>
                    <th className="py-2 pr-3 text-right">Reserved</th>
                    <th className="py-2 pr-3 text-right">Available</th>
                    <th className="py-2 pr-3 text-right">Incoming</th>
                    <th className="py-2 pr-3 text-right">Min</th>
                    <th className="py-2 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && <tr><td colSpan={9} className="py-8 text-center text-graphite-500">No inventory records</td></tr>}
                  {filtered.map((r) => (
                    <tr key={r.balance.id} className="border-b hover:bg-graphite-50 dark:hover:bg-graphite-800/50">
                      <td className="py-2 pr-3 font-medium">{r.product?.name || "—"}</td>
                      <td className="py-2 pr-3 font-mono text-xs">{r.product?.sku}</td>
                      <td className="py-2 pr-3">{r.warehouse?.name}</td>
                      <td className="py-2 pr-3 text-right font-medium">{fmtNum(r.balance.physicalQty)}</td>
                      <td className="py-2 pr-3 text-right">{fmtNum(r.balance.reservedQty)}</td>
                      <td className="py-2 pr-3 text-right font-semibold">{fmtNum(r.available)}</td>
                      <td className="py-2 pr-3 text-right text-blue-600">{fmtNum(r.balance.incomingQty)}</td>
                      <td className="py-2 pr-3 text-right">{r.product?.minStock}</td>
                      <td className="py-2 pr-3">
                        <Badge variant={r.status as any}>{r.status}</Badge>
                      </td>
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
