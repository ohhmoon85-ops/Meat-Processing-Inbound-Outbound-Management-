import {
  Product, InventoryItem, Order, OrderItem, InboundScan,
  InboundFile, LossRecord, OutboundRecord, Alert, StockAdjustment,
  SupplierBarcode, StorageType, OrderStatus, MatchStatus, AlertStatus,
} from '@/types';

// ─── 초기 데모 데이터 ─────────────────────────────────────────
const PRODUCTS: Product[] = [
  // 한우냉장
  { id: 1, meat_type_id: 1, cut_id: 1, code: 'BEEF-TEND', name: '한우 안심', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '안심', unit: 'kg', default_loss_rate: 8.0, min_stock: 10, max_stock: 100, is_active: true },
  { id: 2, meat_type_id: 1, cut_id: 2, code: 'BEEF-SIRL', name: '한우 등심', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '등심', unit: 'kg', default_loss_rate: 6.0, min_stock: 15, max_stock: 120, is_active: true },
  { id: 3, meat_type_id: 1, cut_id: 3, code: 'BEEF-STRIP', name: '한우 채끝', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '채끝', unit: 'kg', default_loss_rate: 5.0, min_stock: 10, max_stock: 80, is_active: true },
  { id: 4, meat_type_id: 1, cut_id: 4, code: 'BEEF-BRIS', name: '한우 양지', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '양지', unit: 'kg', default_loss_rate: 7.0, min_stock: 20, max_stock: 150, is_active: true },
  { id: 5, meat_type_id: 1, cut_id: 5, code: 'BEEF-FLEG', name: '한우 앞다리', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '앞다리', unit: 'kg', default_loss_rate: 9.0, min_stock: 15, max_stock: 120, is_active: true },
  { id: 6, meat_type_id: 1, cut_id: 6, code: 'BEEF-RIBS', name: '한우 갈비', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '갈비', unit: 'kg', default_loss_rate: 12.0, min_stock: 10, max_stock: 100, is_active: true },
  { id: 7, meat_type_id: 1, cut_id: 7, code: 'BEEF-SHNK', name: '한우 사태', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '사태', unit: 'kg', default_loss_rate: 5.0, min_stock: 10, max_stock: 80, is_active: true },
  { id: 8, meat_type_id: 1, cut_id: 8, code: 'BEEF-NECK', name: '한우 목심', meat_type_code: 'BEEF_COLD', meat_type_name: '한우냉장', cut_name: '목심', unit: 'kg', default_loss_rate: 6.0, min_stock: 10, max_stock: 80, is_active: true },
  // 돼지냉장
  { id: 9, meat_type_id: 2, cut_id: 9, code: 'PORK-BELL', name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', meat_type_name: '돼지냉장', cut_name: '삼겹살', unit: 'kg', default_loss_rate: 5.0, min_stock: 30, max_stock: 200, is_active: true },
  { id: 10, meat_type_id: 2, cut_id: 10, code: 'PORK-NECK', name: '돼지 목살', meat_type_code: 'PORK_COLD', meat_type_name: '돼지냉장', cut_name: '목살', unit: 'kg', default_loss_rate: 4.0, min_stock: 20, max_stock: 150, is_active: true },
  { id: 11, meat_type_id: 2, cut_id: 11, code: 'PORK-FLEG', name: '돼지 앞다리', meat_type_code: 'PORK_COLD', meat_type_name: '돼지냉장', cut_name: '앞다리', unit: 'kg', default_loss_rate: 8.0, min_stock: 20, max_stock: 150, is_active: true },
  { id: 12, meat_type_id: 2, cut_id: 12, code: 'PORK-BLEG', name: '돼지 뒷다리', meat_type_code: 'PORK_COLD', meat_type_name: '돼지냉장', cut_name: '뒷다리', unit: 'kg', default_loss_rate: 7.0, min_stock: 20, max_stock: 150, is_active: true },
  { id: 13, meat_type_id: 2, cut_id: 13, code: 'PORK-RIBS', name: '돼지 갈비', meat_type_code: 'PORK_COLD', meat_type_name: '돼지냉장', cut_name: '갈비', unit: 'kg', default_loss_rate: 10.0, min_stock: 15, max_stock: 100, is_active: true },
  { id: 14, meat_type_id: 2, cut_id: 14, code: 'PORK-SIRL', name: '돼지 등심', meat_type_code: 'PORK_COLD', meat_type_name: '돼지냉장', cut_name: '등심', unit: 'kg', default_loss_rate: 5.0, min_stock: 15, max_stock: 100, is_active: true },
  // 냉동
  { id: 15, meat_type_id: 3, cut_id: 2, code: 'FROZ-SIRL', name: '냉동 등심', meat_type_code: 'FROZEN', meat_type_name: '냉동', cut_name: '등심', unit: 'kg', default_loss_rate: 3.0, min_stock: 20, max_stock: 200, is_active: true },
  { id: 16, meat_type_id: 3, cut_id: 9, code: 'FROZ-BELL', name: '냉동 삼겹살', meat_type_code: 'FROZEN', meat_type_name: '냉동', cut_name: '삼겹살', unit: 'kg', default_loss_rate: 3.0, min_stock: 30, max_stock: 300, is_active: true },
  // 완제품
  { id: 17, meat_type_id: 4, cut_id: 2, code: 'DONE-SIRL', name: '완제품 등심(소분)', meat_type_code: 'FINISHED', meat_type_name: '완제품', cut_name: '등심', unit: 'kg', default_loss_rate: 0, min_stock: 10, max_stock: 80, is_active: true },
  { id: 18, meat_type_id: 4, cut_id: 9, code: 'DONE-BELL', name: '완제품 삼겹살(소분)', meat_type_code: 'FINISHED', meat_type_name: '완제품', cut_name: '삼겹살', unit: 'kg', default_loss_rate: 0, min_stock: 20, max_stock: 150, is_active: true },
];

const INVENTORY: InventoryItem[] = PRODUCTS.map((p, i) => ({
  id: p.id,
  product_id: p.id,
  product_name: p.name,
  meat_type_code: p.meat_type_code,
  meat_type_name: p.meat_type_name,
  cut_name: p.cut_name,
  storage_type: p.meat_type_code,
  init_quantity: [45.5, 80, 30, 120, 60, 25, 40, 35, 180, 95, 70, 85, 45, 60, 150, 250, 35, 75][i] ?? 50,
  quantity: [45.5, 80, 30, 120, 6, 25, 40, 35, 180, 8, 70, 85, 45, 60, 150, 250, 35, 75][i] ?? 50,
  min_stock: p.min_stock,
  max_stock: p.max_stock,
  updated_at: new Date().toISOString(),
}));

const ORDERS: Order[] = [
  {
    id: 1, order_date: '2026-04-20', delivery_date: '2026-04-22',
    customer_name: '○○초등학교', status: '검수완료', notes: '급식용',
    created_at: '2026-04-20T09:00:00Z', total_quantity: 45,
  },
  {
    id: 2, order_date: '2026-04-21', delivery_date: '2026-04-22',
    customer_name: '△△중학교', status: '입고중', notes: '',
    created_at: '2026-04-21T10:00:00Z', total_quantity: 62,
  },
  {
    id: 3, order_date: '2026-04-22', delivery_date: '2026-04-23',
    customer_name: '□□고등학교', status: '대기', notes: '납품일 엄수',
    created_at: '2026-04-22T08:00:00Z', total_quantity: 38,
  },
  {
    id: 4, order_date: '2026-04-22', delivery_date: '2026-04-24',
    customer_name: '☆☆유치원', status: '대기', notes: '',
    created_at: '2026-04-22T11:00:00Z', total_quantity: 20,
  },
];

const ORDER_ITEMS: OrderItem[] = [
  { id: 1, order_id: 1, product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심', quantity: 20, scanned_quantity: 20, status: '검수완료', notes: '' },
  { id: 2, order_id: 1, product_id: 1, product_name: '한우 안심', meat_type_code: 'BEEF_COLD', cut_name: '안심', quantity: 15, scanned_quantity: 16.2, status: '검수완료', notes: '' },
  { id: 3, order_id: 1, product_id: 9, product_name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', cut_name: '삼겹살', quantity: 10, scanned_quantity: 8.5, status: '검수완료', notes: '' },
  { id: 4, order_id: 2, product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심', quantity: 30, scanned_quantity: 30, status: '입고중', notes: '' },
  { id: 5, order_id: 2, product_id: 10, product_name: '돼지 목살', meat_type_code: 'PORK_COLD', cut_name: '목살', quantity: 32, scanned_quantity: 0, status: '대기', notes: '' },
  { id: 6, order_id: 3, product_id: 4, product_name: '한우 양지', meat_type_code: 'BEEF_COLD', cut_name: '양지', quantity: 18, scanned_quantity: 0, status: '대기', notes: '' },
  { id: 7, order_id: 3, product_id: 9, product_name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', cut_name: '삼겹살', quantity: 20, scanned_quantity: 0, status: '대기', notes: '' },
  { id: 8, order_id: 4, product_id: 1, product_name: '한우 안심', meat_type_code: 'BEEF_COLD', cut_name: '안심', quantity: 10, scanned_quantity: 0, status: '대기', notes: '' },
  { id: 9, order_id: 4, product_id: 14, product_name: '돼지 등심', meat_type_code: 'PORK_COLD', cut_name: '등심', quantity: 10, scanned_quantity: 0, status: '대기', notes: '' },
];

const INBOUND_FILES: InboundFile[] = [
  { id: 1, filename: 'scan_20260420_001.txt', received_at: '2026-04-20T08:30:00Z', parsed_count: 5, status: '완료' },
  { id: 2, filename: 'scan_20260421_001.txt', received_at: '2026-04-21T09:15:00Z', parsed_count: 4, status: '완료' },
  { id: 3, filename: 'scan_20260422_001.txt', received_at: '2026-04-22T08:45:00Z', parsed_count: 3, status: '완료' },
];

const INBOUND_SCANS: InboundScan[] = [
  { id: 1, file_id: 1, scanned_at: '2026-04-20', raw_meat_name: '한우[등심]', product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심', quantity: 20, barcode: '002189156431', supplier: '고령축산물공판장', order_item_id: 1, customer_name: '○○초등학교', match_status: 'MATCH', is_edited: false },
  { id: 2, file_id: 1, scanned_at: '2026-04-20', raw_meat_name: '한우[안심]', product_id: 1, product_name: '한우 안심', meat_type_code: 'BEEF_COLD', cut_name: '안심', quantity: 16.2, barcode: '002189156432', supplier: '고령축산물공판장', order_item_id: 2, customer_name: '○○초등학교', match_status: 'OVER', is_edited: false },
  { id: 3, file_id: 1, scanned_at: '2026-04-20', raw_meat_name: '돼지[삼겹살]', product_id: 9, product_name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', cut_name: '삼겹살', quantity: 8.5, barcode: 'L12603113019030', supplier: '하나육가공', order_item_id: 3, customer_name: '○○초등학교', match_status: 'SHORT', is_edited: false },
  { id: 4, file_id: 2, scanned_at: '2026-04-21', raw_meat_name: '한우[등심]', product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심', quantity: 30, barcode: '002189156431', supplier: '고령축산물공판장', order_item_id: 4, customer_name: '△△중학교', match_status: 'MATCH', is_edited: false },
  { id: 5, file_id: 2, scanned_at: '2026-04-21', raw_meat_name: '한우[양지]', product_id: 4, product_name: '한우 양지', meat_type_code: 'BEEF_COLD', cut_name: '양지', quantity: 25, barcode: '002189156440', supplier: '고령축산물공판장', order_item_id: null, customer_name: '', match_status: 'PENDING', is_edited: false },
  { id: 6, file_id: 3, scanned_at: '2026-04-22', raw_meat_name: '돼지[목살]', product_id: 10, product_name: '돼지 목살', meat_type_code: 'PORK_COLD', cut_name: '목살', quantity: 15, barcode: 'L12603113019055', supplier: '하나육가공', order_item_id: null, customer_name: '', match_status: 'PENDING', is_edited: false },
  { id: 7, file_id: 3, scanned_at: '2026-04-22', raw_meat_name: '한우[갈비]', product_id: 6, product_name: '한우 갈비', meat_type_code: 'BEEF_COLD', cut_name: '갈비', quantity: 10, barcode: '999999999999', supplier: '미확인업체', order_item_id: null, customer_name: '', match_status: 'UNREGISTERED', is_edited: false },
];

const LOSS_RECORDS: LossRecord[] = [
  { id: 1, product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심', work_date: '2026-04-20', input_quantity: 20, loss_quantity: 1.2, loss_rate: 6.0, loss_reason: '지방·뼈 제거', notes: '', is_edited: false, created_at: '2026-04-20T14:00:00Z' },
  { id: 2, product_id: 1, product_name: '한우 안심', meat_type_code: 'BEEF_COLD', cut_name: '안심', work_date: '2026-04-20', input_quantity: 16.2, loss_quantity: 1.3, loss_rate: 8.0, loss_reason: '지방·뼈 제거', notes: '', is_edited: false, created_at: '2026-04-20T14:30:00Z' },
  { id: 3, product_id: 9, product_name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', cut_name: '삼겹살', work_date: '2026-04-21', input_quantity: 30, loss_quantity: 1.5, loss_rate: 5.0, loss_reason: '지방·뼈 제거', notes: '두꺼운 지방층', is_edited: true, created_at: '2026-04-21T15:00:00Z' },
];

const OUTBOUND_RECORDS: OutboundRecord[] = [
  { id: 1, order_item_id: 1, product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심', outbound_date: '2026-04-22', customer_name: '○○초등학교', quantity: 18.8, unit_price: 75000, notes: '급식납품', is_confirmed: true, created_at: '2026-04-22T07:00:00Z' },
  { id: 2, order_item_id: 2, product_id: 1, product_name: '한우 안심', meat_type_code: 'BEEF_COLD', cut_name: '안심', outbound_date: '2026-04-22', customer_name: '○○초등학교', quantity: 14.9, unit_price: 85000, notes: '', is_confirmed: true, created_at: '2026-04-22T07:10:00Z' },
  { id: 3, order_item_id: 3, product_id: 9, product_name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', cut_name: '삼겹살', outbound_date: '2026-04-22', customer_name: '○○초등학교', quantity: 8.5, unit_price: 28000, notes: '', is_confirmed: true, created_at: '2026-04-22T07:15:00Z' },
];

const ALERTS: Alert[] = [
  { id: 1, alert_type: '검수부족', level: '오류', message: '○○초등학교 주문 - 돼지 삼겹살: 주문량 10kg, 스캔량 8.5kg (부족 1.5kg)', reference_id: 3, reference_type: 'inbound_scan', status: '확인', created_at: '2026-04-20T08:35:00Z' },
  { id: 2, alert_type: '검수과다', level: '경고', message: '○○초등학교 주문 - 한우 안심: 주문량 15kg, 스캔량 16.2kg (과다 1.2kg)', reference_id: 2, reference_type: 'inbound_scan', status: '확인', created_at: '2026-04-20T08:33:00Z' },
  { id: 3, alert_type: '재고부족', level: '경고', message: '한우 앞다리: 현재고 6kg, 최소재고 15kg (부족)', reference_id: 5, reference_type: 'inventory', status: '미처리', created_at: '2026-04-22T06:00:00Z' },
  { id: 4, alert_type: '재고부족', level: '경고', message: '돼지 목살: 현재고 8kg, 최소재고 20kg (부족)', reference_id: 10, reference_type: 'inventory', status: '미처리', created_at: '2026-04-22T06:00:00Z' },
  { id: 5, alert_type: '미등록바코드', level: '경고', message: '미등록 바코드 스캔: 999999999999 (미확인업체)', reference_id: 7, reference_type: 'inbound_scan', status: '미처리', created_at: '2026-04-22T08:46:00Z' },
];

const SUPPLIER_BARCODES: SupplierBarcode[] = [
  { id: 1, supplier_name: '고령축산물공판장', barcode: '002189156431', product_id: 2, product_name: '한우 등심', meat_type_code: 'BEEF_COLD', cut_name: '등심' },
  { id: 2, supplier_name: '고령축산물공판장', barcode: '002189156432', product_id: 1, product_name: '한우 안심', meat_type_code: 'BEEF_COLD', cut_name: '안심' },
  { id: 3, supplier_name: '고령축산물공판장', barcode: '002189156440', product_id: 4, product_name: '한우 양지', meat_type_code: 'BEEF_COLD', cut_name: '양지' },
  { id: 4, supplier_name: '하나육가공', barcode: 'L12603113019030', product_id: 9, product_name: '돼지 삼겹살', meat_type_code: 'PORK_COLD', cut_name: '삼겹살' },
  { id: 5, supplier_name: '하나육가공', barcode: 'L12603113019055', product_id: 10, product_name: '돼지 목살', meat_type_code: 'PORK_COLD', cut_name: '목살' },
];

// ─── 인메모리 스토어 ─────────────────────────────────────────
class DataStore {
  private products = [...PRODUCTS];
  private inventory = [...INVENTORY];
  private orders = [...ORDERS];
  private orderItems = [...ORDER_ITEMS];
  private inboundFiles = [...INBOUND_FILES];
  private inboundScans = [...INBOUND_SCANS];
  private lossRecords = [...LOSS_RECORDS];
  private outboundRecords = [...OUTBOUND_RECORDS];
  private alerts = [...ALERTS];
  private supplierBarcodes = [...SUPPLIER_BARCODES];
  private nextId = { orders: 5, orderItems: 10, inboundFiles: 4, inboundScans: 8, lossRecords: 4, outboundRecords: 4, alerts: 6, products: 19, supplierBarcodes: 6 };

  // Products
  getProducts(activeOnly = false) {
    return activeOnly ? this.products.filter(p => p.is_active) : [...this.products];
  }
  getProduct(id: number) { return this.products.find(p => p.id === id); }
  addProduct(data: Omit<Product, 'id'>) {
    const p = { ...data, id: this.nextId.products++ };
    this.products.push(p);
    this.inventory.push({
      id: p.id, product_id: p.id, product_name: p.name,
      meat_type_code: p.meat_type_code, meat_type_name: p.meat_type_name,
      cut_name: p.cut_name, storage_type: p.meat_type_code,
      init_quantity: 0, quantity: 0,
      min_stock: p.min_stock, max_stock: p.max_stock,
      updated_at: new Date().toISOString(),
    });
    return p;
  }
  updateProduct(id: number, data: Partial<Product>) {
    const idx = this.products.findIndex(p => p.id === id);
    if (idx >= 0) this.products[idx] = { ...this.products[idx], ...data };
    return this.products[idx];
  }

  // Supplier Barcodes
  getSupplierBarcodes() { return [...this.supplierBarcodes]; }
  addSupplierBarcode(data: Omit<SupplierBarcode, 'id'>) {
    const b = { ...data, id: this.nextId.supplierBarcodes++ };
    this.supplierBarcodes.push(b);
    return b;
  }
  lookupBarcode(barcode: string) {
    return this.supplierBarcodes.find(b => b.barcode === barcode);
  }

  // Inventory
  getInventory(storageType?: StorageType) {
    return storageType
      ? this.inventory.filter(i => i.storage_type === storageType)
      : [...this.inventory];
  }
  updateInventory(id: number, quantity: number) {
    const idx = this.inventory.findIndex(i => i.id === id);
    if (idx >= 0) {
      this.inventory[idx].quantity = quantity;
      this.inventory[idx].updated_at = new Date().toISOString();
      this.checkStockAlerts(this.inventory[idx]);
    }
    return this.inventory[idx];
  }
  updateInventoryThresholds(id: number, minStock: number, maxStock: number) {
    const idx = this.inventory.findIndex(i => i.id === id);
    if (idx >= 0) {
      this.inventory[idx].min_stock = minStock;
      this.inventory[idx].max_stock = maxStock;
      this.inventory[idx].updated_at = new Date().toISOString();
    }
    return this.inventory[idx];
  }
  private checkStockAlerts(item: InventoryItem) {
    if (item.quantity <= item.min_stock) {
      this.addAlert({
        alert_type: '재고부족', level: '경고',
        message: `${item.product_name}: 현재고 ${item.quantity}kg, 최소재고 ${item.min_stock}kg (부족)`,
        reference_id: item.id, reference_type: 'inventory', status: '미처리',
        created_at: new Date().toISOString(),
      });
    }
    if (item.max_stock > 0 && item.quantity >= item.max_stock) {
      this.addAlert({
        alert_type: '재고과다', level: '정보' as any,
        message: `${item.product_name}: 현재고 ${item.quantity}kg, 최대재고 ${item.max_stock}kg (과다)`,
        reference_id: item.id, reference_type: 'inventory', status: '미처리',
        created_at: new Date().toISOString(),
      });
    }
  }

  // Orders
  getOrders() {
    return this.orders.map(o => ({
      ...o,
      items: this.orderItems.filter(i => i.order_id === o.id),
    }));
  }
  getOrder(id: number) {
    const order = this.orders.find(o => o.id === id);
    if (!order) return null;
    return { ...order, items: this.orderItems.filter(i => i.order_id === id) };
  }
  addOrder(data: Omit<Order, 'id' | 'created_at'>, items: Omit<OrderItem, 'id' | 'order_id'>[]) {
    const order = { ...data, id: this.nextId.orders++, created_at: new Date().toISOString() };
    this.orders.push(order);
    items.forEach(item => {
      this.orderItems.push({ ...item, id: this.nextId.orderItems++, order_id: order.id });
    });
    return order;
  }
  updateOrderStatus(id: number, status: OrderStatus) {
    const idx = this.orders.findIndex(o => o.id === id);
    if (idx >= 0) this.orders[idx].status = status;
  }
  deleteOrder(id: number) {
    this.orders = this.orders.filter(o => o.id !== id);
    this.orderItems = this.orderItems.filter(i => i.order_id !== id);
  }

  // Inbound
  getInboundFiles() { return [...this.inboundFiles].reverse(); }
  getInboundScans(fileId?: number) {
    return fileId
      ? this.inboundScans.filter(s => s.file_id === fileId)
      : [...this.inboundScans];
  }
  addInboundFile(filename: string) {
    const f = { id: this.nextId.inboundFiles++, filename, received_at: new Date().toISOString(), parsed_count: 0, status: '처리중' };
    this.inboundFiles.push(f);
    return f;
  }
  addInboundScan(data: Omit<InboundScan, 'id'>) {
    const s = { ...data, id: this.nextId.inboundScans++ };
    this.inboundScans.push(s);
    const inv = this.inventory.find(i => i.product_id === data.product_id);
    if (inv && data.product_id) {
      inv.quantity += data.quantity;
      inv.updated_at = new Date().toISOString();
    }
    return s;
  }
  updateInboundScan(id: number, data: Partial<InboundScan>) {
    const idx = this.inboundScans.findIndex(s => s.id === id);
    if (idx >= 0) this.inboundScans[idx] = { ...this.inboundScans[idx], ...data, is_edited: true };
    return this.inboundScans[idx];
  }

  // Loss
  getLossRecords() { return [...this.lossRecords].reverse(); }
  addLossRecord(data: Omit<LossRecord, 'id' | 'created_at'>) {
    const r = { ...data, id: this.nextId.lossRecords++, created_at: new Date().toISOString() };
    this.lossRecords.push(r);
    const inv = this.inventory.find(i => i.product_id === data.product_id);
    if (inv) {
      inv.quantity = Math.max(0, inv.quantity - data.loss_quantity);
      inv.updated_at = new Date().toISOString();
    }
    return r;
  }
  updateLossRecord(id: number, data: Partial<LossRecord>) {
    const idx = this.lossRecords.findIndex(r => r.id === id);
    if (idx >= 0) this.lossRecords[idx] = { ...this.lossRecords[idx], ...data, is_edited: true };
    return this.lossRecords[idx];
  }

  // Outbound
  getOutboundRecords() { return [...this.outboundRecords].reverse(); }
  addOutboundRecord(data: Omit<OutboundRecord, 'id' | 'created_at'>) {
    const r = { ...data, id: this.nextId.outboundRecords++, created_at: new Date().toISOString() };
    this.outboundRecords.push(r);
    if (data.is_confirmed) {
      const inv = this.inventory.find(i => i.product_id === data.product_id);
      if (inv) {
        inv.quantity = Math.max(0, inv.quantity - data.quantity);
        inv.updated_at = new Date().toISOString();
        this.checkStockAlerts(inv);
      }
    }
    return r;
  }
  confirmOutbound(id: number) {
    const idx = this.outboundRecords.findIndex(r => r.id === id);
    if (idx >= 0 && !this.outboundRecords[idx].is_confirmed) {
      this.outboundRecords[idx].is_confirmed = true;
      const r = this.outboundRecords[idx];
      const inv = this.inventory.find(i => i.product_id === r.product_id);
      if (inv) {
        inv.quantity = Math.max(0, inv.quantity - r.quantity);
        inv.updated_at = new Date().toISOString();
        this.checkStockAlerts(inv);
      }
    }
  }

  // Alerts
  getAlerts(status?: AlertStatus) {
    return status
      ? this.alerts.filter(a => a.status === status).reverse()
      : [...this.alerts].reverse();
  }
  addAlert(data: Omit<Alert, 'id'>) {
    const a = { ...data, id: this.nextId.alerts++ };
    this.alerts.push(a);
    return a;
  }
  updateAlertStatus(id: number, status: AlertStatus) {
    const idx = this.alerts.findIndex(a => a.id === id);
    if (idx >= 0) {
      this.alerts[idx].status = status;
      if (status === '확인' || status === '무시') {
        this.alerts[idx].handled_at = new Date().toISOString();
      }
    }
  }
  getUnhandledAlertCount() {
    return this.alerts.filter(a => a.status === '미처리').length;
  }

  // Dashboard KPI
  getDashboardKPI() {
    const today = new Date().toISOString().split('T')[0];
    const todayScans = this.inboundScans.filter(s => s.scanned_at === today);
    const todayOutbound = this.outboundRecords.filter(r => r.outbound_date === today && r.is_confirmed);
    const todayLoss = this.lossRecords.filter(r => r.work_date === today);
    const lowStock = this.inventory.filter(i => i.quantity <= i.min_stock);
    const highStock = this.inventory.filter(i => i.max_stock > 0 && i.quantity >= i.max_stock);
    return {
      today_inbound_kg: todayScans.reduce((s, i) => s + i.quantity, 0),
      today_outbound_kg: todayOutbound.reduce((s, r) => s + r.quantity, 0),
      today_loss_kg: todayLoss.reduce((s, r) => s + r.loss_quantity, 0),
      alert_count: this.getUnhandledAlertCount(),
      low_stock_count: lowStock.length,
      high_stock_count: highStock.length,
    };
  }

  getWeeklyTrend(): { date: string; inbound: number; outbound: number; loss: number }[] {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const date = d.toISOString().split('T')[0];
      days.push({
        date: `${d.getMonth() + 1}/${d.getDate()}`,
        inbound: this.inboundScans.filter(s => s.scanned_at === date).reduce((s, i) => s + i.quantity, 0),
        outbound: this.outboundRecords.filter(r => r.outbound_date === date && r.is_confirmed).reduce((s, r) => s + r.quantity, 0),
        loss: this.lossRecords.filter(r => r.work_date === date).reduce((s, r) => s + r.loss_quantity, 0),
      });
    }
    return days;
  }
}

export const store = new DataStore();
export type { AlertStatus };
