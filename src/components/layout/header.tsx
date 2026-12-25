"use client";
import { useEffect, useState } from "react";
import { Search, Bell, Plus, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { useAppStore } from "@/store/app";
import { db } from "@/lib/db";
import { Warehouse } from "@/types";
import { useLiveQuery } from "dexie-react-hooks";

export function Header() {
  const { activeWarehouseId, setActiveWarehouse, setSearchOpen } = useAppStore();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  useEffect(() => {
    (async () => {
      const list = await db.warehouses.where("status").equals("active").toArray();
      setWarehouses(list);
    })();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-graphite-200 dark:border-graphite-800 bg-white/80 dark:bg-graphite-900/80 backdrop-blur px-4">
      <div className="flex-1 max-w-xs">
        <Select
          value={activeWarehouseId || ""}
          onChange={(e) => setActiveWarehouse(e.target.value || undefined)}
          aria-label="Active warehouse"
        >
          <option value="">All warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
          ))}
        </Select>
      </div>
      <button
        onClick={() => setSearchOpen(true)}
        className="flex-1 max-w-md flex items-center gap-2 h-10 rounded-md border border-graphite-300 dark:border-graphite-700 px-3 text-sm text-graphite-500 hover:bg-graphite-50 dark:hover:bg-graphite-800"
      >
        <Search size={16} /> Global search... <kbd className="ml-auto rounded bg-graphite-100 dark:bg-graphite-800 px-1.5 py-0.5 text-xs">Ctrl K</kbd>
      </button>
      <Button variant="primary" size="sm" onClick={() => window.location.href = "/products"}>
        <Plus size={16} /> Quick Action
      </Button>
      <Button variant="ghost" size="sm" aria-label="Notifications"><Bell size={18} /></Button>
      <Button variant="ghost" size="sm" aria-label="Profile"><User size={18} /></Button>
    </header>
  );
}
