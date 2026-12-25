import { db, uid } from "@/lib/db";
import { Product, ProductVariant } from "@/types";
import { logActivity } from "./activity";

export const productService = {
  async list(): Promise<Product[]> {
    return db.products.orderBy("createdAt").reverse().toArray();
  },
  async active(): Promise<Product[]> {
    return db.products.where("status").equals("active").toArray();
  },
  async get(id: string) {
    return db.products.get(id);
  },
  async create(input: Omit<Product, "id" | "createdAt" | "updatedAt">): Promise<Product> {
    const dup = await db.products.where("sku").equals(input.sku).first();
    if (dup) throw new Error("SKU already exists");
    const now = Date.now();
    const p: Product = { ...input, id: uid("prd"), createdAt: now, updatedAt: now };
    await db.products.add(p);
    await logActivity("product", p.id, "create", `Product ${p.sku} created`);
    return p;
  },
  async update(id: string, patch: Partial<Product>) {
    if (patch.sku) {
      const dup = await db.products.where("sku").equals(patch.sku).first();
      if (dup && dup.id !== id) throw new Error("SKU already exists");
    }
    await db.products.update(id, { ...patch, updatedAt: Date.now() });
  },
  async archive(id: string) {
    await db.products.update(id, { status: "archived", updatedAt: Date.now() });
  },
  async duplicate(id: string): Promise<Product> {
    const src = await db.products.get(id);
    if (!src) throw new Error("Not found");
    const sku = `${src.sku}-COPY-${Date.now().toString(36)}`;
    return this.create({ ...src, sku, name: `${src.name} (copy)` });
  },
  async variants(productId: string) {
    return db.variants.where("productId").equals(productId).toArray();
  },
  async createVariant(input: Omit<ProductVariant, "id" | "createdAt">): Promise<ProductVariant> {
    const dup = await db.variants.where("sku").equals(input.sku).first();
    if (dup) throw new Error("Variant SKU already exists");
    const v: ProductVariant = { ...input, id: uid("var"), createdAt: Date.now() };
    await db.variants.add(v);
    return v;
  },
};
