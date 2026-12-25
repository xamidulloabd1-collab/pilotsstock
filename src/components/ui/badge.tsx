import { cn } from "@/lib/utils/cn";
import { HTMLAttributes } from "react";

type Variant = "healthy" | "low" | "critical" | "out" | "incoming" | "reserved" | "neutral" | "info" | "warn";
export function Badge({ className, variant = "neutral", ...p }: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
      variant === "healthy" && "bg-forest-100 text-forest-800 dark:bg-forest-900/40 dark:text-forest-200",
      variant === "low" && "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
      variant === "critical" && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
      variant === "out" && "bg-graphite-200 text-graphite-900 dark:bg-graphite-800 dark:text-graphite-100",
      variant === "incoming" && "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
      variant === "reserved" && "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
      variant === "info" && "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
      variant === "warn" && "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
      variant === "neutral" && "bg-graphite-100 text-graphite-700 dark:bg-graphite-800 dark:text-graphite-200",
      className
    )} {...p} />
  );
}
