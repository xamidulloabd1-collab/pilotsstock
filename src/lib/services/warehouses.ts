import { db, uid } from "@/lib/db";
import { Warehouse, WarehouseZone, StorageLocation } from "@/types";
import { logActivity } from "./activity";

export const warehouseService = {
  async list(): Promise<Warehouse[]> {
    return db.warehouses.orderBy("createdAt").reverse().toArray();
  },
  async active(): Promise<Warehouse[]> {
    return db.warehouses.where("status").equals("active").toArray();
  },
  async get(id: string) {
    return db.warehouses.get(id);
  },
  async create(input: Omit<Warehouse, "id" | "createdAt" | "updatedAt">): Promise<Warehouse> {
    const existing = await db.warehouses.where("code").equals(input.code).first();
    if (existing) throw new Error("Warehouse code already exists");
    const now = Date.now();
    const w: Warehouse = { ...input, id: uid("wh"), createdAt: now, updatedAt: now };
    await db.warehouses.add(w);
    await logActivity("warehouse", w.id, "create", `Warehouse ${w.code} created`);
    return w;
  },
  async update(id: string, patch: Partial<Warehouse>) {
    await db.warehouses.update(id, { ...patch, updatedAt: Date.now() });
  },
  async archive(id: string) {
    await db.warehouses.update(id, { status: "archived", updatedAt: Date.now() });
  },
  async remove(id: string) {
    await db.warehouses.delete(id);
  },
  async zones(warehouseId: string) {
    return db.zones.where("warehouseId").equals(warehouseId).toArray();
  },
  async createZone(warehouseId: string, code: string, name: string): Promise<WarehouseZone> {
    const z: WarehouseZone = { id: uid("zn"), warehouseId, code, name, createdAt: Date.now() };
    await db.zones.add(z);
    return z;
  },
  async locations(warehouseId: string) {
    return db.locations.where("warehouseId").equals(warehouseId).toArray();
  },
  async createLocation(input: Omit<StorageLocation, "id" | "createdAt">): Promise<StorageLocation> {
    const loc: StorageLocation = { ...input, id: uid("loc"), createdAt: Date.now() };
    await db.locations.add(loc);
    return loc;
  },
};
