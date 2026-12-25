"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useAppStore } from "@/store/app";
import { db } from "@/lib/db";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface Result { type: string; id: string; label: string; sub?: string; href: string; }

export function GlobalSearch() {
  const { searchOpen, setSearchOpen } = useAppStore();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const router = useRouter();

  useEffect(() => {
    if (!searchOpen) setQ("");
  }, [searchOpen]);

  useEffect(() => {
    if (!q.trim()) { setResults([]); return; }
    const term = q.toLowerCase();
    (async () => {
      const [products, warehouses, suppliers, pos] = await Promise.all([
        db.products.toArray(), db.warehouses.toArray(), db.suppliers.toArray(), db.purchaseOrders.toArray(),
      ]);
      const r: Result[] = [];
      products.forEach((p) => {
        if (p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || (p.barcode || "").toLowerCase().includes(term)) {
          r.push({ type: "Product", id: p.id, label: p.name, sub: p.sku, href: `/products?highlight=${p.id}` });
        }
      });
      warehouses.forEach((w) => {
        if (w.name.toLowerCase().includes(term) || w.code.toLowerCase().includes(term)) {
          r.push({ type: "Warehouse", id: w.id, label: w.name, sub: w.code, href: `/warehouses?highlight=${w.id}` });
        }
      });
      suppliers.forEach((s) => {
        if (s.name.toLowerCase().includes(term) || s.code.toLowerCase().includes(term)) {
          r.push({ type: "Supplier", id: s.id, label: s.name, sub: s.code, href: `/suppliers?highlight=${s.id}` });
        }
      });
      pos.forEach((po) => {
        if (po.number.toLowerCase().includes(term)) {
          r.push({ type: "PO", id: po.id, label: po.number, sub: po.status, href: `/procurement?highlight=${po.id}` });
        }
      });
      setResults(r.slice(0, 20));
    })();
  }, [q]);

  const go = (r: Result) => {
    setSearchOpen(false);
    router.push(r.href);
  };

  return (
    <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} title="Global Search">
      <div className="space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-3 text-graphite-400" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, warehouses, suppliers, POs..." className="pl-9" />
        </div>
        <div className="max-h-80 overflow-auto">
          {!q && <p className="text-sm text-graphite-500 py-6 text-center">Start typing...</p>}
          {q && results.length === 0 && <p className="text-sm text-graphite-500 py-6 text-center">No results</p>}
          {results.map((r) => (
            <button key={r.type + r.id} onClick={() => go(r)}
              className="w-full text-left flex items-center justify-between px-3 py-2 hover:bg-graphite-100 dark:hover:bg-graphite-800 rounded-md">
              <div>
                <div className="text-sm font-medium">{r.label}</div>
                <div className="text-xs text-graphite-500">{r.type} · {r.sub}</div>
              </div>
              <span className="text-xs text-graphite-400">→</span>
            </button>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
