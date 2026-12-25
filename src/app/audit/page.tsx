"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { auditService } from "@/lib/services/audits";
import { db } from "@/lib/db";
import { Warehouse, InventoryAudit, InventoryAuditLine, Product } from "@/types";

export default function AuditPage() {
  const [audits, setAudits] = useState<InventoryAudit[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selWh, setSelWh] = useState("");
  const [current, setCurrent] = useState<InventoryAudit | null>(null);
  const [lines, setLines] = useState<InventoryAuditLine[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const load = async () => {
    setAudits(await auditService.list());
    setWarehouses(await db.warehouses.where("status").equals("active").toArray());
    setProducts(await db.products.toArray());
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!selWh) return;
    const a = await auditService.create(selWh);
    setCurrent(a); load();
    setLines(await auditService.lines(a.id));
  };

  const open = async (a: InventoryAudit) => {
    setCurrent(a);
    setLines(await auditService.lines(a.id));
  };

  const setCount = async (lineId: string, qty: number) => {
    await auditService.setCount(lineId, qty);
    setLines(lines.map((l) => l.id === lineId ? { ...l, countedQty: qty } : l));
  };

  const approve = async () => {
    if (!current) return;
    await auditService.approve(current.id);
    setCurrent({ ...current, status: "approved" });
    load();
  };

  const post = async () => {
    if (!current) return;
    try {
      await auditService.post(current.id);
      alert("Audit posted. Stock adjustments created.");
      setCurrent(null); load();
    } catch (e: any) { alert(e.message); }
  };

  const pm = new Map(products.map((p) => [p.id, p]));

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Inventory Audit</h1>

        <Card>
          <CardBody>
            <div className="flex gap-2">
              <Select value={selWh} onChange={(e) => setSelWh(e.target.value)}>
                <option value="">Select warehouse...</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
              <Button onClick={create}>Start New Audit</Button>
            </div>
          </CardBody>
        </Card>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <Card>
              <CardBody>
                <h3 className="font-semibold mb-2">Audits</h3>
                {audits.length === 0 && <p className="text-sm text-graphite-500">No audits</p>}
                <div className="space-y-1">
                  {audits.map((a) => (
                    <button key={a.id} onClick={() => open(a)}
                      className={`w-full text-left p-2 rounded hover:bg-graphite-100 ${current?.id === a.id ? "bg-forest-50 dark:bg-forest-900/30" : ""}`}>
                      <div className="text-sm font-medium">#{a.id.slice(-6)}</div>
                      <Badge>{a.status}</Badge>
                    </button>
                  ))}
                </div>
              </CardBody>
            </Card>
          </div>

          <div className="md:col-span-2">
            {current && (
              <Card>
                <CardBody>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">Audit #{current.id.slice(-6)} — {current.status}</h3>
                    <div className="flex gap-2">
                      {current.status === "counting" && <Button size="sm" onClick={approve}>Approve & Review</Button>}
                      {current.status === "approved" && <Button size="sm" onClick={post}>Post Adjustments</Button>}
                    </div>
                  </div>

                  <div className="overflow-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left">
                          <th className="py-2 pr-3">Product</th>
                          <th className="py-2 pr-3 text-right">Expected</th>
                          <th className="py-2 pr-3 text-right">Counted</th>
                          <th className="py-2 pr-3 text-right">Diff</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((l) => {
                          const diff = l.countedQty !== null ? l.countedQty - l.expectedQty : null;
                          return (
                            <tr key={l.id} className="border-b">
                              <td className="py-2 pr-3">{pm.get(l.productId)?.name || l.productId.slice(-6)}</td>
                              <td className="py-2 pr-3 text-right">{l.expectedQty}</td>
                              <td className="py-2 pr-3 text-right">
                                {current.status === "counting" ? (
                                  <Input type="number" className="w-20 h-8" value={l.countedQty ?? ""} onChange={(e) => setCount(l.id, Number(e.target.value))} />
                                ) : (
                                  l.countedQty ?? "—"
                                )}
                              </td>
                              <td className={`py-2 pr-3 text-right font-medium ${diff ? (diff > 0 ? "text-forest-600" : "text-signal") : ""}`}>
                                {diff !== null ? (diff > 0 ? "+" : "") + diff : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardBody>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
