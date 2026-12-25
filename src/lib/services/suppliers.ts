import { db, uid } from "@/lib/db";
import { Supplier } from "@/types";
import { logActivity } from "./activity";

export const supplierService = {
  async list(): Promise<Supplier[]> {
    return db.suppliers.orderBy("createdAt").reverse().toArray();
  },
  async active(): Promise<Supplier[]> {
    return db.suppliers.where("status").equals("active").toArray();
  },
  async get(id: string) { return db.suppliers.get(id); },
  async create(input: Omit<Supplier, "id" | "createdAt" | "updatedAt">): Promise<Supplier> {
    const dup = await db.suppliers.where("code").equals(input.code).first();
    if (dup) throw new Error("Supplier code already exists");
    const now = Date.now();
    const s: Supplier = { ...input, id: uid("sup"), createdAt: now, updatedAt: now };
    await db.suppliers.add(s);
    await logActivity("supplier", s.id, "create", `Supplier ${s.code} created`);
    return s;
  },
  async update(id: string, patch: Partial<Supplier>) {
    await db.suppliers.update(id, { ...patch, updatedAt: Date.now() });
  },
  async archive(id: string) {
    await db.suppliers.update(id, { status: "archived", updatedAt: Date.now() });
  },
};
