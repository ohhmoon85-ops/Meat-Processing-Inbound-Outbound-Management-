// Shared types and utilities for API routes

export interface GatewayScanInput {
  barcode?: string;
  date?: string;
  raw_name?: string;
  raw_meat_name?: string;
  weight?: string | number;
  quantity?: string | number;
  supplier?: string;
  customer?: string;
}

export interface InboundScanInput {
  barcode?: string;
  product_id?: number;
  product_name?: string;
  raw_meat_name?: string;
  quantity?: string | number;
  scanned_at?: string;
  meat_type_code?: string;
  cut_name?: string;
  supplier?: string;
  order_item_id?: number | null;
  customer_name?: string;
}

export interface OutboundInput {
  product_id?: number;
  product_name?: string;
  meat_type_code?: string;
  cut_name?: string;
  outbound_date?: string;
  customer_name?: string;
  quantity?: string | number;
  unit_price?: string | number;
  notes?: string;
  order_item_id?: number | null;
}

export interface ProductRow {
  id: number;
  name: string;
  meat_type_code: string;
  cut_name: string;
}

export interface BarcodeRow {
  barcode: string;
  product_id: number;
  product_name: string;
  meat_type_code: string;
  cut_name: string;
}

export function buildOutboundRow(r: OutboundInput, productMap: Record<number, ProductRow> = {}) {
  const product = r.product_id != null ? productMap[r.product_id] : undefined;
  return {
    order_item_id: r.order_item_id ?? null,
    product_id: r.product_id ?? 0,
    product_name: product?.name ?? r.product_name ?? '',
    meat_type_code: product?.meat_type_code ?? r.meat_type_code ?? '',
    cut_name: product?.cut_name ?? r.cut_name ?? '',
    outbound_date: r.outbound_date ?? new Date().toISOString().split('T')[0],
    customer_name: r.customer_name ?? '',
    quantity: safeFloat(r.quantity),
    unit_price: safeFloat(r.unit_price),
    notes: r.notes ?? '',
    is_confirmed: false,
  };
}

export function safeFloat(value: unknown): number {
  const n = parseFloat(String(value ?? ''));
  return isNaN(n) ? 0 : n;
}

export function validateFloat(
  value: unknown,
  fieldName: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const n = parseFloat(String(value ?? ''));
  if (isNaN(n) || !isFinite(n)) {
    return { ok: false, error: `${fieldName}이(가) 올바른 숫자가 아닙니다` };
  }
  return { ok: true, value: n };
}
