"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Boxes, Package, Warehouse, ArrowLeftRight,
  Repeat, ShoppingCart, Truck, Inbox, ClipboardCheck, RefreshCw,
  BarChart3, Settings as SettingsIcon,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useAppStore } from "@/store/app";
import { useT } from "@/locales";

const items = [
  { href: "/overview", key: "overview", icon: LayoutDashboard },
  { href: "/inventory", key: "inventory", icon: Boxes },
  { href: "/products", key: "products", icon: Package },
  { href: "/warehouses", key: "warehouses", icon: Warehouse },
  { href: "/movements", key: "movements", icon: ArrowLeftRight },
  { href: "/transfers", key: "transfers", icon: Repeat },
  { href: "/procurement", key: "procurement", icon: ShoppingCart },
  { href: "/suppliers", key: "suppliers", icon: Truck },
  { href: "/receiving", key: "receiving", icon: Inbox },
  { href: "/audit", key: "audit", icon: ClipboardCheck },
  { href: "/reorder", key: "reorder", icon: RefreshCw },
  { href: "/analytics", key: "analytics", icon: BarChart3 },
  { href: "/settings", key: "settings", icon: SettingsIcon },
] as const;

export function Sidebar() {
  const path = usePathname();
  const { language, sidebarOpen } = useAppStore();
  const t = useT(language);
  return (
    <aside className={cn(
      "shrink-0 border-r border-graphite-200 dark:border-graphite-800 bg-white dark:bg-graphite-900",
      sidebarOpen ? "w-64" : "w-16"
    )}>
      <div className="flex h-16 items-center gap-2 border-b border-graphite-200 dark:border-graphite-800 px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-forest-700 text-white font-bold">SP</div>
        {sidebarOpen && <span className="font-bold tracking-tight">StockPilot</span>}
      </div>
      <nav className="p-2">
        {items.map(({ href, key, icon: Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <Link key={href} href={href} className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-forest-700 text-white"
                : "text-graphite-700 dark:text-graphite-300 hover:bg-graphite-100 dark:hover:bg-graphite-800"
            )}>
              <Icon size={18} />
              {sidebarOpen && <span>{(t.nav as any)[key]}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
