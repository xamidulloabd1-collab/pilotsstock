export type ID = string;

export interface Organization {
  id: ID;
  name: string;
  createdAt: number;
}

export interface Warehouse {
  id: ID;
  code: string;
  name: string;
  address?: string;
  description?: string;
  managerLabel?: string;
  contact?: string;
  capacity?: number;
  status: "active" | "archived";
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface WarehouseZone {
  id: ID;
  warehouseId: ID;
  code: string;
  name: string;
  createdAt: number;
}

export interface StorageLocation {
  id: ID;
  zoneId: ID;
  warehouseId: ID;
  aisle?: string;
  rack?: string;
  shelf?: string;
  bin?: string;
  code: string;
  createdAt: number;
}

export interface Product {
  id: ID;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  category: string;
  brand?: string;
  uom: string;
  costPrice: number;
  sellingPrice: number;
  minStock: number;
  reorderQty: number;
  imageUrl?: string;
  status: "active" | "archived";
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface ProductVariant {
  id: ID;
  productId: ID;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  createdAt: number;
}

export interface Supplier {
  id: ID;
  code: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  categories?: string[];
  notes?: string;
  leadTimeDays?: number;
  status: "active" | "archived";
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface StockBalance {
  id: ID;
  productId: ID;
  variantId?: ID;
  warehouseId: ID;
  locationId?: ID;
  physicalQty: number;
  reservedQty: number;
  incomingQty: number;
  updatedAt: number;
}

export type MovementType =
  | "opening_balance"
  | "goods_received"
  | "goods_issued"
  | "transfer_out"
  | "transfer_in"
  | "customer_return"
  | "supplier_return"
  | "adjustment"
  | "reservation"
  | "reservation_release"
  | "reservation_fulfill";

export interface StockTransaction {
  id: ID;
  productId: ID;
  variantId?: ID;
  warehouseId: ID;
  locationId?: ID;
  quantity: number; // signed
  movementType: MovementType;
  dateTime: number;
  referenceDoc?: string;
  reason?: string;
  operatorLabel: string;
  relatedTxId?: ID;
  isDemo?: boolean;
}

export interface StockReservation {
  id: ID;
  productId: ID;
  variantId?: ID;
  warehouseId: ID;
  quantity: number;
  reference?: string;
  reason?: string;
  expiresAt?: number;
  status: "active" | "released" | "fulfilled" | "expired" | "cancelled";
  createdAt: number;
  updatedAt: number;
  txId?: ID;
}

export type TransferStatus =
  | "draft" | "requested" | "approved" | "in_transit"
  | "partially_received" | "completed" | "cancelled";

export interface WarehouseTransfer {
  id: ID;
  reference: string;
  sourceWarehouseId: ID;
  destWarehouseId: ID;
  status: TransferStatus;
  notes?: string;
  requestedDate: number;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface TransferLine {
  id: ID;
  transferId: ID;
  productId: ID;
  variantId?: ID;
  requestedQty: number;
  approvedQty: number;
  dispatchedQty: number;
  receivedQty: number;
}

export type POStatus =
  | "draft" | "submitted" | "confirmed"
  | "partially_received" | "received" | "cancelled";

export interface PurchaseOrder {
  id: ID;
  number: string;
  supplierId: ID;
  destinationWarehouseId: ID;
  orderDate: number;
  expectedDate?: number;
  taxLabel?: string;
  notes?: string;
  status: POStatus;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface PurchaseOrderLine {
  id: ID;
  poId: ID;
  productId: ID;
  variantId?: ID;
  quantity: number;
  unitCost: number;
  receivedQty: number;
}

export interface GoodsReceipt {
  id: ID;
  poId: ID;
  warehouseId: ID;
  receivedAt: number;
  notes?: string;
  createdAt: number;
  isDemo?: boolean;
}

export interface GoodsReceiptLine {
  id: ID;
  receiptId: ID;
  poLineId: ID;
  productId: ID;
  variantId?: ID;
  receivedQty: number;
  damagedQty: number;
  rejectedQty: number;
  locationId?: ID;
  unitCost: number;
}

export interface InventoryAudit {
  id: ID;
  warehouseId: ID;
  status: "draft" | "counting" | "review" | "approved" | "posted";
  notes?: string;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface InventoryAuditLine {
  id: ID;
  auditId: ID;
  productId: ID;
  variantId?: ID;
  expectedQty: number;
  countedQty: number | null;
  reason?: string;
  postedTxId?: ID;
}

export interface PurchaseLot {
  id: ID;
  productId: ID;
  variantId?: ID;
  warehouseId: ID;
  receiptLineId?: ID;
  qtyRemaining: number;
  unitCost: number;
  receivedAt: number;
}

export interface ActivityLog {
  id: ID;
  entity: string;
  entityId: ID;
  action: string;
  message: string;
  at: number;
}

export interface Settings {
  language: "uz" | "ru" | "en";
  theme: "light" | "dark";
  valuationMethod: "weighted_average" | "fifo";
  activeWarehouseId?: ID;
  onboardingDone: boolean;
}
