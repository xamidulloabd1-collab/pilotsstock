"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { productService } from "@/lib/services/products";
import { Product } from "@/types";
import { Plus, Copy, Pencil, Archive, Download, Upload, Search } from "lucide-react";
import { fmtMoney } from "@/lib/utils/format";
import { toCSV, downloadCSV, parseCSV } from "@/lib/export/csv";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [err, setErr] = useState("");

  const load = async () => setProducts(await productService.list());
  useEffect(() => { load(); }, []);

  const categories = Array.from(new Set(products.map((p) => p.category)));

  const filtered = products.filter((p) => {
    if (cat && p.category !== cat) return false;
    if (q && !p.name.toLowerCase().includes(q.toLowerCase()) && !p.sku.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const emptyForm = {
    sku: "", name: "", barcode: "", description: "", category: "Electronics",
    brand: "", uom: "pcs", costPrice: 0, sellingPrice: 0, minStock: 0, reorderQty: 0, status: "active" as Product["status"],
  };
  const [form, setForm] = useState(emptyForm);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setErr(""); setOpen(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku, name: p.name, barcode: p.barcode || "", description: p.description || "",
      category: p.category, brand: p.brand || "", uom: p.uom,
      costPrice: p.costPrice, sellingPrice: p.sellingPrice, minStock: p.minStock,
      reorderQty: p.reorderQty, status: p.status,
    });
    setErr(""); setOpen(true);
  };

  const submit = async () => {
    setErr("");
    if (!form.sku.trim() || !form.name.trim()) { setErr("SKU and Name are required"); return; }
    if (form.costPrice < 0 || form.sellingPrice < 0) { setErr("Prices must be >= 0"); return; }
    try {
      if (editing) await productService.update(editing.id, form);
      else await productService.create(form);
      setOpen(false);
      load();
    } catch (e: any) { setErr(e.message); }
  };

  const exportCSV = () => {
    const csv = toCSV(filtered.map((p) => ({
      sku: p.sku, name: p.name, category: p.category, brand: p.brand || "",
      uom: p.uom, costPrice: p.costPrice, sellingPrice: p.sellingPrice,
      minStock: p.minStock, reorderQty: p.reorderQty, status: p.status,
    })));
    downloadCSV("products.csv", csv);
  };

  const importCSV = async (file: File) => {
    const text = await file.text();
    const rows = parseCSV(text);
    let ok = 0, fail = 0;
    for (const r of rows) {
      try {
        await productService.create({
          sku: r.sku, name: r.name, category: r.category || "General",
          brand: r.brand || "", uom: r.uom || "pcs",
          costPrice: Number(r.costPrice) || 0, sellingPrice: Number(r.sellingPrice) || 0,
          minStock: Number(r.minStock) || 0, reorderQty: Number(r.reorderQty) || 0,
          status: "active",
        });
        ok++;
      } catch { fail++; }
    }
    alert(`Imported: ${ok}, Failed: ${fail}`);
    load();
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-bold">Product Catalog</h1>
            <p className="text-sm text-graphite-500">{products.length} products</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV}><Download size={16} /> Export CSV</Button>
            <label className="inline-flex">
              <input type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && importCSV(e.target.files[0])} />
              <span className="inline-flex items-center gap-2 h-8 px-3 text-sm rounded-md border border-graphite-300 dark:border-graphite-700 cursor-pointer hover:bg-graphite-50">
                <Upload size={16} /> Import CSV
              </span>
            </label>
            <Button onClick={openCreate}><Plus size={16} /> New Product</Button>
          </div>
        </div>

        <Card>
          <CardBody>
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-3 text-graphite-400" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by SKU or name..." className="pl-9" />
              </div>
              <Select value={cat} onChange={(e) => setCat(e.target.value)} className="w-48">
                <option value="">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>

            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-graphite-200 dark:border-graphite-800 text-left">
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Cost</th>
                    <th className="py-2 pr-3">Price</th>
                    <th className="py-2 pr-3">Min Stock</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={8} className="py-8 text-center text-graphite-500">No products found</td></tr>
                  )}
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b border-graphite-100 dark:border-graphite-800 hover:bg-graphite-50 dark:hover:bg-graphite-800/50">
                      <td className="py-2 pr-3 font-mono text-xs">{p.sku}</td>
                      <td className="py-2 pr-3 font-medium">{p.name}</td>
                      <td className="py-2 pr-3">{p.category}</td>
                      <td className="py-2 pr-3">{fmtMoney(p.costPrice)}</td>
                      <td className="py-2 pr-3">{fmtMoney(p.sellingPrice)}</td>
                      <td className="py-2 pr-3">{p.minStock}</td>
                      <td className="py-2 pr-3">
                        <Badge variant={p.status === "active" ? "healthy" : "neutral"}>{p.status}</Badge>
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEdit(p)}><Pencil size={14} /></Button>
                          <Button size="sm" variant="ghost" onClick={() => productService.duplicate(p.id).then(load)}><Copy size={14} /></Button>
                          {p.status === "active" && (
                            <Button size="sm" variant="ghost" onClick={() => productService.archive(p.id).then(load)}><Archive size={14} /></Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        <Dialog open={open} onClose={() => setOpen(false)} title={editing ? "Edit Product" : "New Product"} size="lg">
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">SKU *</label>
              <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Category</label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Brand</label>
              <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Barcode</label>
              <Input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">UOM</label>
              <Input value={form.uom} onChange={(e) => setForm({ ...form, uom: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium">Cost Price</label>
              <Input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-medium">Selling Price</label>
              <Input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-medium">Min Stock</label>
              <Input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-medium">Reorder Qty</label>
              <Input type="number" value={form.reorderQty} onChange={(e) => setForm({ ...form, reorderQty: Number(e.target.value) })} />
            </div>
            <div className="md:col-span-2">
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
