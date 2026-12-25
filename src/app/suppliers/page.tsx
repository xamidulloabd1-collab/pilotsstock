"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { supplierService } from "@/lib/services/suppliers";
import { Supplier } from "@/types";
import { Plus, Pencil, Archive } from "lucide-react";

export default function SuppliersPage() {
  const [list, setList] = useState<Supplier[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [err, setErr] = useState("");
  const empty = { code: "", name: "", contactPerson: "", phone: "", email: "", address: "", status: "active" as Supplier["status"], leadTimeDays: 7 };
  const [form, setForm] = useState(empty);

  const load = async () => setList(await supplierService.list());
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setErr(""); setOpen(true); };
  const openEdit = (s: Supplier) => {
    setEditing(s);
    setForm({
      code: s.code, name: s.name, contactPerson: s.contactPerson || "", phone: s.phone || "",
      email: s.email || "", address: s.address || "", status: s.status, leadTimeDays: s.leadTimeDays || 7,
    });
    setErr(""); setOpen(true);
  };

  const submit = async () => {
    setErr("");
    if (!form.code || !form.name) { setErr("Code and Name required"); return; }
    try {
      if (editing) await supplierService.update(editing.id, form);
      else await supplierService.create(form);
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Suppliers</h1>
          <Button onClick={openCreate}><Plus size={16} /> New Supplier</Button>
        </div>

        <Card>
          <CardBody>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Lead Time</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-graphite-500">No suppliers</td></tr>}
                {list.map((s) => (
                  <tr key={s.id} className="border-b">
                    <td className="py-2 pr-3 font-mono text-xs">{s.code}</td>
                    <td className="py-2 pr-3 font-medium">{s.name}</td>
                    <td className="py-2 pr-3">{s.contactPerson || "—"}</td>
                    <td className="py-2 pr-3 text-xs">{s.email || "—"}</td>
                    <td className="py-2 pr-3">{s.leadTimeDays || 0}d</td>
                    <td className="py-2 pr-3"><Badge variant={s.status === "active" ? "healthy" : "neutral"}>{s.status}</Badge></td>
                    <td className="py-2 pr-3">
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(s)}><Pencil size={14} /></Button>
                        {s.status === "active" && <Button size="sm" variant="ghost" onClick={() => supplierService.archive(s.id).then(load)}><Archive size={14} /></Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>

        <Dialog open={open} onClose={() => setOpen(false)} title={editing ? "Edit Supplier" : "New Supplier"}>
          <div className="space-y-3">
            <div><label className="text-xs font-medium">Code *</label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
            <div><label className="text-xs font-medium">Name *</label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="text-xs font-medium">Contact Person</label><Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs font-medium">Phone</label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="text-xs font-medium">Email</label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            </div>
            <div><label className="text-xs font-medium">Address</label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div><label className="text-xs font-medium">Lead Time (days)</label><Input type="number" value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: Number(e.target.value) })} /></div>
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
