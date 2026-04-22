'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import ExcelDropZone from '@/components/ExcelDropZone';
import Modal from '@/components/Modal';
import { parseExcelFile } from '@/lib/excel-utils';
import { Order, Product, OrderItem } from '@/types';
import { Plus, Trash2, FileSpreadsheet, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  '대기': 'badge-gray', '입고중': 'badge-blue', '검수완료': 'badge-green', '출고완료': 'badge-gray'
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showExcel, setShowExcel] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [excelRows, setExcelRows] = useState<Record<string, string>[]>([]);
  const [form, setForm] = useState({
    order_date: new Date().toISOString().split('T')[0],
    delivery_date: '',
    customer_name: '',
    notes: '',
    items: [{ product_id: '', quantity: '' }],
  });

  const fetchAll = async () => {
    const [ordRes, prodRes] = await Promise.all([fetch('/api/orders'), fetch('/api/products?active=true')]);
    if (ordRes.ok) setOrders(await ordRes.json());
    if (prodRes.ok) setProducts(await prodRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleAddItem = () => setForm(f => ({ ...f, items: [...f.items, { product_id: '', quantity: '' }] }));
  const handleRemoveItem = (i: number) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));

  const handleSubmit = async () => {
    if (!form.customer_name || !form.delivery_date) return;
    const validItems = form.items.filter(i => i.product_id && i.quantity);
    if (validItems.length === 0) return;

    const items = validItems.map(i => {
      const product = products.find(p => p.id === parseInt(i.product_id));
      return {
        product_id: parseInt(i.product_id),
        product_name: product?.name ?? '',
        meat_type_code: product?.meat_type_code ?? '',
        cut_name: product?.cut_name ?? '',
        quantity: parseFloat(i.quantity),
        status: '대기',
        notes: '',
      };
    });

    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, status: '대기', items }),
    });
    setShowAdd(false);
    setForm({ order_date: new Date().toISOString().split('T')[0], delivery_date: '', customer_name: '', notes: '', items: [{ product_id: '', quantity: '' }] });
    fetchAll();
  };

  const handleExcelImport = async () => {
    for (const row of excelRows) {
      const product = products.find(p =>
        p.code === row['부위코드'] ||
        (p.meat_type_code === row['종류코드'] && p.cut_name === row['부위명'])
      );
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_date: row['주문일자'] ?? new Date().toISOString().split('T')[0],
          delivery_date: row['납품일자'] ?? '',
          customer_name: row['납품처명'] ?? '',
          notes: row['비고'] ?? '',
          status: '대기',
          items: product ? [{
            product_id: product.id,
            product_name: product.name,
            meat_type_code: product.meat_type_code,
            cut_name: product.cut_name,
            quantity: parseFloat(row['주문량(kg)'] ?? '0'),
            status: '대기',
            notes: '',
          }] : [],
        }),
      });
    }
    setShowExcel(false);
    setExcelRows([]);
    fetchAll();
  };

  const totalKg = (items: OrderItem[]) => items.reduce((s, i) => s + i.quantity, 0);

  return (
    <AppLayout>
      <Header
        title="주문 관리"
        subtitle="납품처별 주문을 등록하고 관리합니다"
        actions={
          <div className="flex gap-2">
            <button onClick={() => setShowExcel(true)} className="btn-secondary">
              <FileSpreadsheet size={15} />엑셀 등록
            </button>
            <button onClick={() => setShowAdd(true)} className="btn-primary">
              <Plus size={15} />주문 등록
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6">
        <div className="card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>주문일</th><th>납품일</th><th>납품처</th><th>주문 내역</th>
                <th>총량(kg)</th><th>상태</th><th>상세</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">불러오는 중...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">등록된 주문이 없습니다</td></tr>
              ) : (
                orders.map(order => (
                  <>
                    <tr key={order.id} className="cursor-pointer" onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}>
                      <td className="text-slate-600">{order.order_date}</td>
                      <td className="text-slate-600">{order.delivery_date}</td>
                      <td className="font-semibold text-slate-800">{order.customer_name}</td>
                      <td className="text-slate-600 text-xs">{(order.items ?? []).map(i => i.cut_name).join(', ')}</td>
                      <td className="font-medium">{totalKg(order.items ?? []).toFixed(1)}kg</td>
                      <td><span className={STATUS_COLORS[order.status] ?? 'badge-gray'}>{order.status}</span></td>
                      <td>{expandedId === order.id ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}</td>
                    </tr>
                    {expandedId === order.id && (
                      <tr key={`${order.id}-detail`}>
                        <td colSpan={7} className="bg-slate-50 p-0">
                          <div className="px-6 py-3">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="text-slate-500">
                                  <th className="text-left py-1 font-medium">품목</th>
                                  <th className="text-left py-1 font-medium">종류</th>
                                  <th className="text-right py-1 font-medium">주문량</th>
                                  <th className="text-right py-1 font-medium">스캔량</th>
                                  <th className="text-left py-1 font-medium">상태</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(order.items ?? []).map(item => (
                                  <tr key={item.id}>
                                    <td className="py-1 font-medium text-slate-800">{item.product_name}</td>
                                    <td className="py-1 text-slate-500">{item.cut_name}</td>
                                    <td className="py-1 text-right">{item.quantity}kg</td>
                                    <td className="py-1 text-right">{item.scanned_quantity ? `${item.scanned_quantity}kg` : '-'}</td>
                                    <td className="py-1"><span className={STATUS_COLORS[item.status] ?? 'badge-gray'}>{item.status}</span></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {order.notes && <p className="text-xs text-slate-500 mt-2">비고: {order.notes}</p>}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 주문 등록 모달 */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="주문 등록" size="lg"
        footer={
          <>
            <button onClick={() => setShowAdd(false)} className="btn-secondary">취소</button>
            <button onClick={handleSubmit} className="btn-primary">등록</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">주문일자</label>
              <input type="date" className="input" value={form.order_date} onChange={e => setForm(f => ({ ...f, order_date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">납품일자 *</label>
              <input type="date" className="input" value={form.delivery_date} onChange={e => setForm(f => ({ ...f, delivery_date: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">납품처명 *</label>
            <input type="text" className="input" placeholder="예) ○○초등학교" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-700">주문 품목</label>
              <button onClick={handleAddItem} className="btn-ghost text-xs py-1">
                <Plus size={12} />품목 추가
              </button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, i) => (
                <div key={i} className="flex gap-2">
                  <select className="select flex-1" value={item.product_id} onChange={e => setForm(f => ({ ...f, items: f.items.map((it, idx) => idx === i ? { ...it, product_id: e.target.value } : it) }))}>
                    <option value="">품목 선택</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input type="number" className="input w-28" placeholder="kg" value={item.quantity} onChange={e => setForm(f => ({ ...f, items: f.items.map((it, idx) => idx === i ? { ...it, quantity: e.target.value } : it) }))} />
                  {form.items.length > 1 && (
                    <button onClick={() => handleRemoveItem(i)} className="p-2 text-slate-400 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">비고</label>
            <input type="text" className="input" placeholder="참고사항" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
        </div>
      </Modal>

      {/* 엑셀 등록 모달 */}
      <Modal open={showExcel} onClose={() => { setShowExcel(false); setExcelRows([]); }} title="주문 엑셀 등록" size="lg"
        footer={
          <>
            <button onClick={() => { setShowExcel(false); setExcelRows([]); }} className="btn-secondary">취소</button>
            <button onClick={handleExcelImport} disabled={excelRows.length === 0} className="btn-primary disabled:opacity-50">
              {excelRows.length}건 등록
            </button>
          </>
        }
      >
        <ExcelDropZone
          onFileParsed={setExcelRows}
          parseFile={parseExcelFile}
          templateHeaders={['주문일자', '납품일자', '납품처명', '종류코드', '부위코드', '주문량(kg)', '비고']}
          templateSample={{ '주문일자': '2026-04-22', '납품일자': '2026-04-23', '납품처명': '○○초등학교', '종류코드': 'BEEF_COLD', '부위코드': 'BEEF-SIRL', '주문량(kg)': '12', '비고': '급식용' }}
          templateFilename="order_template"
          hint="주문일자, 납품일자 형식: YYYY-MM-DD"
        />
        {excelRows.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table">
              <thead><tr>{Object.keys(excelRows[0]).map(k => <th key={k}>{k}</th>)}</tr></thead>
              <tbody>{excelRows.slice(0, 5).map((row, i) => <tr key={i}>{Object.values(row).map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
            {excelRows.length > 5 && <p className="text-xs text-slate-400 mt-1">... 외 {excelRows.length - 5}건</p>}
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
