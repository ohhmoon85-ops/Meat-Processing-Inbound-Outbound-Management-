export type StorageType = 'BEEF_COLD' | 'PORK_COLD' | 'FROZEN' | 'FINISHED';
export type MatchStatus = 'MATCH' | 'OVER' | 'SHORT' | 'UNREGISTERED' | 'PENDING';
export type OrderStatus = '대기' | '입고중' | '검수완료' | '출고완료';
export type AlertLevel = '오류' | '경고' | '정보';
export type AlertType = '검수부족' | '검수과다' | '재고부족' | '재고과다' | '미등록바코드' | '감시중단';
export type AlertStatus = '미처리' | '확인' | '무시' | '처리중';
export type LossReason = '지방·뼈 제거' | '수분 증발' | '불량 제거' | '기타';

export interface MeatType {
  id: number;
  code: StorageType;
  name: string;
  is_active: boolean;
}

export interface Cut {
  id: number;
  meat_type_id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface Product {
  id: number;
  meat_type_id: number;
  cut_id: number;
  code: string;
  name: string;
  meat_type_code: StorageType;
  meat_type_name: string;
  cut_name: string;
  unit: string;
  default_loss_rate: number;
  min_stock: number;
  max_stock: number;
  is_active: boolean;
}

export interface SupplierBarcode {
  id: number;
  supplier_name: string;
  barcode: string;
  product_id: number;
  product_name?: string;
  meat_type_code?: string;
  cut_name?: string;
}

export interface InventoryItem {
  id: number;
  product_id: number;
  product_name: string;
  meat_type_code: StorageType;
  meat_type_name: string;
  cut_name: string;
  storage_type: StorageType;
  init_quantity: number;
  quantity: number;
  min_stock: number;
  max_stock: number;
  updated_at: string;
}

export interface Order {
  id: number;
  order_date: string;
  delivery_date: string;
  customer_name: string;
  status: OrderStatus;
  notes: string;
  created_at: string;
  items?: OrderItem[];
  total_quantity?: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  meat_type_code: string;
  cut_name: string;
  quantity: number;
  scanned_quantity?: number;
  status: OrderStatus;
  notes: string;
}

export interface InboundFile {
  id: number;
  filename: string;
  received_at: string;
  parsed_count: number;
  status: string;
}

export interface InboundScan {
  id: number;
  file_id: number;
  scanned_at: string;
  raw_meat_name: string;
  product_id: number | null;
  product_name?: string;
  meat_type_code?: string;
  cut_name?: string;
  quantity: number;
  barcode: string;
  supplier: string;
  order_item_id: number | null;
  customer_name?: string;
  match_status: MatchStatus;
  is_edited: boolean;
}

export interface LossRecord {
  id: number;
  product_id: number;
  product_name: string;
  meat_type_code: string;
  cut_name: string;
  inbound_scan_id?: number;
  work_date: string;
  input_quantity: number;
  loss_quantity: number;
  loss_rate: number;
  loss_reason: LossReason | string;
  notes: string;
  is_edited: boolean;
  created_at: string;
}

export interface OutboundRecord {
  id: number;
  order_item_id: number | null;
  product_id: number;
  product_name: string;
  meat_type_code: string;
  cut_name: string;
  outbound_date: string;
  customer_name: string;
  quantity: number;
  unit_price: number;
  notes: string;
  is_confirmed: boolean;
  created_at: string;
}

export interface Alert {
  id: number;
  alert_type: AlertType;
  level: AlertLevel;
  message: string;
  reference_id?: number;
  reference_type?: string;
  status: AlertStatus;
  created_at: string;
  handled_at?: string;
}

export interface StockAdjustment {
  id: number;
  product_id: number;
  product_name: string;
  before_quantity: number;
  after_quantity: number;
  reason: string;
  adjusted_by: string;
  created_at: string;
}

export interface DashboardKPI {
  today_inbound_kg: number;
  today_outbound_kg: number;
  today_loss_kg: number;
  alert_count: number;
  low_stock_count: number;
  high_stock_count: number;
}

export interface WeeklyTrend {
  date: string;
  inbound: number;
  outbound: number;
  loss: number;
}

export const STORAGE_TYPE_LABELS: Record<StorageType, string> = {
  BEEF_COLD: '한우냉장',
  PORK_COLD: '돼지냉장',
  FROZEN: '냉동',
  FINISHED: '완제품',
};

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  MATCH: '정상',
  OVER: '과다',
  SHORT: '부족',
  UNREGISTERED: '미등록',
  PENDING: '대기',
};
