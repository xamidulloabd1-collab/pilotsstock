"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { inventoryService } from "@/lib/services/inventory";
import { analyticsService } from "@/lib/services/analytics";
import { db } from "@/lib/db";
import { fmtMoney, fmtNum, fmtDateTime } from "@/lib/utils/format";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { StockTransaction, StockBalance, Product } from "@/types";

const COLORS = ["#2c6b4c", "#5fa27c", "#f59e0b", "#64748b", "#dc2626", "#3d8560"];

export default function OverviewPage() {
  const [summary, setSummary] = useState<any>(null);
  const [movements, setMovements] = useState<any[]>([]);
  const [byWh, setByWh] = useState<any[]>([]);
  const [byCat, setByCat] = useState<any[]>([]);
  const [recent, setRecent] = useState<StockTransaction[]>([]);
  const [fast, setFast] = useState<any[]>([]);
  const [critical, setCritical] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const s = await inventoryService.summary();
      setSummary(s);
      const m = await analyticsService.movementsInOut(14);
      setMovements(m);
      const w = await analyticsService.stockByWarehouse();
      setByWh(w);
      const c = await analyticsService.stockByCategory();
      setByCat(c);
      const tx = await db.transactions.orderBy("dateTime").reverse().limit(10).toArray();
      setRecent(tx);
      const f = await analyticsService.fastSlowMoving(30);
      setFast(f.fast);

      // Critical stock
      const products = await db.products.toArray();
      const balances = await db.balances.toArray();
      const pm = new Map(products.map((p) => [p.id, p]));
      const crit = balances
        .map((b) => ({ b, p: pm.get(b.productId) }))
        .filter((x) => x.p && (x.b.physicalQty - x.b.reservedQty) <= x.p.minStock)
        .slice(0, 8)
        .map((x) => ({ id: x.b.id, name: x.p!.name, sku: x.p!.sku, avail: x.b.physicalQty - x.b.reservedQty, min: x.p!.minStock }));
      setCritical(crit);
    })();
  }, []);

  if (!summary) return <AppShell><div>Loading...</div></AppShell>;

  const stats = [
    { label: "Total Products", value: fmtNum(summary.totalProducts) },
    { label: "Stock Units", value: fmtNum(summary.totalStockUnits) },
    { label: "Valuation", value: fmtMoney(summary.valuation) },
    { label: "Active Warehouses", value: fmtNum(summary.activeWarehouses) },
    { label: "Pending POs", value: fmtNum(summary.pendingPOs) },
    { label: "Pending Transfers", value: fmtNum(summary.pendingTransfers) },
    { label: "Low Stock", value: fmtNum(summary.lowStock) },
    { label: "Out of Stock", value: fmtNum(summary.outOfStock) },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Operations Overview</h1>
          <p className="text-sm text-graphite-500">Real-time inventory command center</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <Card key={s.label}>
              <CardBody>
                <div className="text-xs uppercase tracking-wide text-graphite-500">{s.label}</div>
                <div className="mt-1 text-2xl font-bold">{s.value}</div>
              </CardBody>
            </Card>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Incoming vs Outgoing (14 days)</CardTitle></CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={movements}>
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="inQty" fill="#2c6b4c" name="In" />
                  <Bar dataKey="outQty" fill="#f59e0b" name="Out" />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Stock by Warehouse</CardTitle></CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={byWh} layout="vertical">
                  <XAxis type="number" fontSize={11} />
                  <YAxis type="category" dataKey="name" width={100} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="qty" fill="#3d8560" />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Stock by Category</CardTitle></CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={byCat} dataKey="qty" nameKey="category" outerRadius={90} label>
                    {byCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Fast-Moving Products</CardTitle></CardHeader>
            <CardBody>
              <div className="space-y-2">
                {fast.length === 0 && <p className="text-sm text-graphite-500">No movement data</p>}
                {fast.map((f) => (
                  <div key={f.productId} className="flex items-center justify-between text-sm">
                    <span className="truncate">{f.name} <span className="text-graphite-500">({f.sku})</span></span>
                    <Badge>{f.usageQty} used</Badge>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Critical Stock Alerts</CardTitle></CardHeader>
            <CardBody>
              {critical.length === 0 && <p className="text-sm text-graphite-500">All stock healthy ✓</p>}
              <div className="space-y-2">
                {critical.map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-sm border-b border-graphite-100 dark:border-graphite-800 pb-2">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-graphite-500">{c.sku}</div>
                    </div>
                    <div className="text-right">
                      <Badge variant="critical">{c.avail} / {c.min}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recent Stock Movements</CardTitle></CardHeader>
            <CardBody>
              <div className="space-y-2 max-h-72 overflow-auto">
                {recent.length === 0 && <p className="text-sm text-graphite-500">No transactions</p>}
                {recent.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-sm border-b border-graphite-100 dark:border-graphite-800 pb-2">
                    <div>
                      <div className="font-medium">{t.movementType.replace(/_/g, " ")}</div>
                      <div className="text-xs text-graphite-500">{fmtDateTime(t.dateTime)}</div>
                    </div>
                    <div className={t.quantity > 0 ? "text-forest-600 font-medium" : "text-signal font-medium"}>
                      {t.quantity > 0 ? "+" : ""}{t.quantity}
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
