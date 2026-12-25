"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { StockTransaction, Product, Warehouse } from "@/types";
import { fmtDateTime } from "@/lib/utils/format";
import { downloadCSV, toCSV } from "@/lib/export/csv";
import { Download } from "lucide-react";

export default function MovementsPage() {
  const [txs, setTxs] = useState<StockTransaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [fProd, setFProd] = useState("");
  const [fWh, setFWh] = useState("");
  const [fType, setFType] = useState("");

  useEffect(() => {
    (async () => {
      setTxs(await db.transactions.orderBy("dateTime").reverse().toArray());
      setProducts(await db.products.toArray());
      setWarehouses(await db.warehouses.toArray());
    })();
  }, []);

  const pm = new Map(products.map((p) => [p.id, p]));
  const wm = new Map(warehouses.map((w) => [w.id, w]));

  const filtered = txs.filter((t) => {
    if (fProd && t.productId !== fProd) return false;
    if (fWh && t.warehouseId !== fWh) return false;
    if (fType && t.movementType !== fType) return false;
    return true;
  });

  const exportCSV = () => {
    downloadCSV("movements.csv", toCSV(filtered.map((t) => ({
      id: t.id, product: pm.get(t.productId)?.name, sku: pm.get(t.productId)?.sku,
      warehouse: wm.get(t.warehouseId)?.name, quantity: t.quantity,
      type: t.movementType, date: fmtDateTime(t.dateTime), reason: t.reason || "",
      reference: t.referenceDoc || "", operator: t.operatorLabel,
    }))));
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Stock Movements</h1>
            <p className="text-sm text-graphite-500">Immutable ledger of all transactions</p>
          </div>
          <Button variant="outline" size="sm" onClick={exportCSV}><Download size={16} /> Export</Button>
        </div>

        <Card>
          <CardBody>
            <div className="flex gap-2 mb-4 flex-wrap">
              <Select value={fProd} onChange={(e) => setFProd(e.target.value)} className="w-56">
                <option value="">All products</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
              </Select>
              <Select value={fWh} onChange={(e) => setFWh(e.target.value)} className="w-48">
                <option value="">All warehouses</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
              <Select value={fType} onChange={(e) => setFType(e.target.value)} className="w-56">
                <option value="">All types</option>
                <option value="opening_balance">Opening Balance</option>
                <option value="goods_received">Goods Received</option>
                <option value="goods_issued">Goods Issued</option>
                <option value="transfer_out">Transfer Out</option>
                <option value="transfer_in">Transfer In</option>
                <option value="adjustment">Adjustment</option>
                <option value="reservation">Reservation</option>
                <option value="reservation_release">Reservation Release</option>
                <option value="reservation_fulfill">Reservation Fulfill</option>
              </Select>
            </div>

            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">Warehouse</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3 text-right">Qty</th>
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Operator</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-graphite-500">No transactions</td></tr>}
                  {filtered.slice(0, 500).map((t) => (
                    <tr key={t.id} className="border-b hover:bg-graphite-50 dark:hover:bg-graphite-800/50">
                      <td className="py-2 pr-3 text-xs">{fmtDateTime(t.dateTime)}</td>
                      <td className="py-2 pr-3">{pm.get(t.productId)?.name || "—"}</td>
                      <td className="py-2 pr-3">{wm.get(t.warehouseId)?.name || "—"}</td>
                      <td className="py-2 pr-3"><Badge>{t.movementType.replace(/_/g, " ")}</Badge></td>
                      <td className={`py-2 pr-3 text-right font-medium ${t.quantity >= 0 ? "text-forest-600" : "text-signal"}`}>
                        {t.quantity > 0 ? "+" : ""}{t.quantity}
                      </td>
                      <td className="py-2 pr-3 text-xs">{t.referenceDoc || "—"}</td>
                      <td className="py-2 pr-3 text-xs">{t.operatorLabel}</td>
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
