"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { valuationService } from "@/lib/services/valuation";
import { analyticsService } from "@/lib/services/analytics";
import { db } from "@/lib/db";
import { fmtMoney } from "@/lib/utils/format";
import { downloadCSV, toCSV } from "@/lib/export/csv";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["#2c6b4c", "#5fa27c", "#f59e0b", "#64748b", "#dc2626", "#3d8560", "#9333ea", "#0891b2"];

export default function AnalyticsPage() {
  const [valuation, setValuation] = useState<any>(null);
  const [movements, setMovements] = useState<any[]>([]);
  const [byCategory, setByCategory] = useState<any[]>([]);
  const [fastSlow, setFastSlow] = useState<any>({ fast: [], slow: [] });
  const [warehouses, setWarehouses] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      setValuation(await valuationService.weightedAverage());
      setMovements(await analyticsService.movementsInOut(30));
      const c = await analyticsService.stockByCategory();
      setByCategory(c.map((x: any) => ({ name: x.category, value: x.qty })));
      setFastSlow(await analyticsService.fastSlowMoving(30));
      setWarehouses(await db.warehouses.toArray());
    })();
  }, []);

  const exportValuation = async () => {
    const balances = await db.balances.toArray();
    const products = await db.products.toArray();
    const pm = new Map(products.map((p) => [p.id, p]));
    downloadCSV("valuation.csv", toCSV(balances.map((b) => {
      const p = pm.get(b.productId);
      return {
        sku: p?.sku, name: p?.name, qty: b.physicalQty,
        unitCost: p?.costPrice, value: (p?.costPrice || 0) * b.physicalQty,
      };
    })));
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Analytics & Reports</h1>
            <p className="text-sm text-graphite-500">Weighted average valuation — based on local data</p>
          </div>
          <Button variant="outline" size="sm" onClick={exportValuation}>Export Valuation</Button>
        </div>

        {valuation && (
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardHeader><CardTitle>Total Inventory Value</CardTitle></CardHeader>
              <CardBody><div className="text-3xl font-bold">{fmtMoney(valuation.total)}</div></CardBody>
            </Card>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Movements (30 days)</CardTitle></CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={movements}>
                  <XAxis dataKey="date" fontSize={10} />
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
            <CardHeader><CardTitle>Stock by Category</CardTitle></CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={byCategory} dataKey="value" nameKey="name" outerRadius={90} label>
                    {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Fast-Moving (30 days)</CardTitle></CardHeader>
            <CardBody>
              {fastSlow.fast.length === 0 && <p className="text-sm text-graphite-500">No usage data</p>}
              {fastSlow.fast.map((f: any) => (
                <div key={f.productId} className="flex justify-between text-sm py-1 border-b">
                  <span>{f.name}</span><span className="text-forest-600">{f.usageQty}</span>
                </div>
              ))}
            </CardBody>
          </Card>
          <Card>
            <CardHeader><CardTitle>Slow-Moving (30 days)</CardTitle></CardHeader>
            <CardBody>
              {fastSlow.slow.length === 0 && <p className="text-sm text-graphite-500">No usage data</p>}
              {fastSlow.slow.map((f: any) => (
                <div key={f.productId} className="flex justify-between text-sm py-1 border-b">
                  <span>{f.name}</span><span className="text-graphite-500">{f.usageQty}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
