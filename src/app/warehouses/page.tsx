"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { warehouseService } from "@/lib/services/warehouses";
import { Warehouse } from "@/types";
import { Plus, Pencil, Archive, Warehouse as WIcon } from "lucide-react";

export default function WarehousesPage() {
  const [list, setList] = useState<Warehouse[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [err, setErr] = useState("");
  const empty = { code: "", name: "", address: "", description: "", managerLabel: "", contact: "", capacity: 0, status: "active" as Warehouse["status"] };
  const [form, setForm] = useState(empty);

  const load = async () => setList(await warehouseService.list());
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setErr(""); setOpen(true); };
  const openEdit = (w: Warehouse) => {
    setEditing(w);
    setForm({
      code: w.code, name: w.name, address: w.address || "", description: w.description || "",
      managerLabel: w.managerLabel || "", contact: w.contact || "",
      capacity: w.capacity || 0, status: w.status,
    });
    setErr(""); setOpen(true);
  };

  const submit = async () => {
    setErr("");
    if (!form.code || !form.name) { setErr("Code and Name required"); return; }
    try {
      if (editing) await warehouseService.update(editing.id, form);
      else await warehouseService.create(form);
      setOpen(false);
      load();
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Warehouses</h1>
            <p className="text-sm text-graphite-500">{list.length} locations</p>
          </div>
          <Button onClick={openCreate}><Plus size={16} /> New Warehouse</Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.length === 0 && (
            <Card className="md:col-span-3">
              <CardBody className="text-center py-12 text-graphite-500">
                <WIcon size={48} className="mx-auto mb-2 opacity-40" />
                <p>No warehouses yet. Create your first warehouse.</p>
              </CardBody>
            </Card>
          )}
          {list.map((w) => (
            <Card key={w.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-mono text-graphite-500">{w.code}</div>
                    <CardTitle>{w.name}</CardTitle>
                  </div>
                  <Badge variant={w.status === "active" ? "healthy" : "neutral"}>{w.status}</Badge>
                </div>
              </CardHeader>
              <CardBody>
                <div className="space-y-1 text-sm text-graphite-600 dark:text-graphite-300">
                  {w.address && <div>📍 {w.address}</div>}
                  {w.managerLabel && <div>👤 {w.managerLabel}</div>}
                  {w.contact && <div>📞 {w.contact}</div>}
                  {!!w.capacity && <div>📦 Capacity: {w.capacity}</div>}
                </div>
                <div className="mt-3 flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(w)}><Pencil size={14} /></Button>
                  {w.status === "active" && (
                    <Button size="sm" variant="ghost" onClick={() => warehouseService.archive(w.id).then(load)}><Archive size={14} /></Button>
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>

        <Dialog open={open} onClose={() => setOpen(false)} title={editing ? "Edit Warehouse" : "New Warehouse"}>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium">Code *</label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Address</label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Manager</label>
              <Input value={form.managerLabel} onChange={(e) => setForm({ ...form, managerLabel: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Contact</label>
              <Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Capacity</label>
              <Input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-medium">Description</label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
          </div>
          {err && <div className="mt-3 text-sm text-signal">{err}</div>}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit}>{editing ? "Update" : "Create"}</Button>
          </div>
        </Dialog>
      </div>
    </AppShell>
  );
}
