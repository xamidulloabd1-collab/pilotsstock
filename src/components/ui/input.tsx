"use client";
import { cn } from "@/lib/utils/cn";
import { InputHTMLAttributes, forwardRef, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => (
    <input ref={ref} className={cn(
      "h-10 w-full rounded-md border border-graphite-300 dark:border-graphite-700 bg-white dark:bg-graphite-900 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500",
      className
    )} {...p} />
  )
);
Input.displayName = "Input";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...p }, ref) => (
    <select ref={ref} className={cn(
      "h-10 w-full rounded-md border border-graphite-300 dark:border-graphite-700 bg-white dark:bg-graphite-900 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500",
      className
    )} {...p} />
  )
);
Select.displayName = "Select";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...p }, ref) => (
    <textarea ref={ref} className={cn(
      "w-full rounded-md border border-graphite-300 dark:border-graphite-700 bg-white dark:bg-graphite-900 p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500",
      className
    )} {...p} />
  )
);
Textarea.displayName = "Textarea";
