import Dexie, { Table } from "dexie";
import {
  Organization, Warehouse, WarehouseZone, StorageLocation,
  Product, ProductVariant, Supplier, StockBalance, StockTransaction,
  StockReservation, WarehouseTransfer, TransferLine, PurchaseOrder,
  PurchaseOrderLine, GoodsReceipt, GoodsReceiptLine, InventoryAudit,
  InventoryAuditLine, PurchaseLot, ActivityLog, Settings,
} from "@/types";

export class StockPilotDB extends Dexie {
  orgs!: Table<Organization, string>;
  warehouses!: Table<Warehouse, string>;
  zones!: Table<WarehouseZone, string>;
  locations!: Table<StorageLocation, string>;
  products!: Table<Product, string>;
  variants!: Table<ProductVariant, string>;
  suppliers!: Table<Supplier, string>;
  balances!: Table<StockBalance, string>;
  transactions!: Table<StockTransaction, string>;
  reservations!: Table<StockReservation, string>;
  transfers!: Table<WarehouseTransfer, string>;
  transferLines!: Table<TransferLine, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  poLines!: Table<PurchaseOrderLine, string>;
  receipts!: Table<GoodsReceipt, string>;
  receiptLines!: Table<GoodsReceiptLine, string>;
  audits!: Table<InventoryAudit, string>;
  auditLines!: Table<InventoryAuditLine, string>;
  lots!: Table<PurchaseLot, string>;
  activity!: Table<ActivityLog, string>;
  settings!: Table<Settings & { id: string }, string>;

  constructor() {
    super("stockpilot_db");
    this.version(1).stores({
      orgs: "id",
      warehouses: "id, code, status",
      zones: "id, warehouseId",
      locations: "id, warehouseId, zoneId",
      products: "id, sku, category, status",
      variants: "id, productId, sku",
      suppliers: "id, code, status",
      balances: "id, productId, warehouseId, [productId+warehouseId]",
      transactions: "id, productId, warehouseId, movementType, dateTime",
      reservations: "id, productId, warehouseId, status",
      transfers: "id, status, sourceWarehouseId, destWarehouseId",
      transferLines: "id, transferId, productId",
      purchaseOrders: "id, supplierId, status",
      poLines: "id, poId, productId",
      receipts: "id, poId, warehouseId",
      receiptLines: "id, receiptId, poLineId",
      audits: "id, warehouseId, status",
      auditLines: "id, auditId, productId",
      lots: "id, productId, warehouseId",
      activity: "id, entity, entityId, at",
      settings: "id",
    });
  }
}

export const db = new StockPilotDB();

export const uid = (prefix = "id"): string =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
