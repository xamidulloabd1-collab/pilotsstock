import { format } from "date-fns";
export const fmtNum = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n || 0);
export const fmtMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n || 0);
export const fmtDate = (t?: number) => (t ? format(new Date(t), "yyyy-MM-dd") : "—");
export const fmtDateTime = (t?: number) => (t ? format(new Date(t), "yyyy-MM-dd HH:mm") : "—");
