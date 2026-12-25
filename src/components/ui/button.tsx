"use client";
import { cn } from "@/lib/utils/cn";
import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500 disabled:opacity-50 disabled:cursor-not-allowed",
          size === "sm" && "h-8 px-3 text-sm",
          size === "md" && "h-10 px-4 text-sm",
          size === "lg" && "h-12 px-6 text-base",
          variant === "primary" && "bg-forest-700 text-white hover:bg-forest-800",
          variant === "secondary" && "bg-graphite-100 dark:bg-graphite-800 text-graphite-900 dark:text-graphite-100 hover:bg-graphite-200 dark:hover:bg-graphite-700",
          variant === "ghost" && "hover:bg-graphite-100 dark:hover:bg-graphite-800",
          variant === "danger" && "bg-signal text-white hover:bg-red-700",
          variant === "outline" && "border border-graphite-300 dark:border-graphite-700 hover:bg-graphite-50 dark:hover:bg-graphite-800",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
