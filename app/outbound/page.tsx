'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import ExcelDropZone from '@/components/ExcelDropZone';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import { parseExcelFile } from '@/lib/excel-utils';
import { OutboundRecord, Product } from '@/types';
import { Plus, FileSpreadsheet, CheckCircle2, Clock, Truck } from 'lucide-react';

export default function OutboundPage() {
  const [records, setRecords] = useState<OutboundRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showExcel, setShowExcel] = useState(false);
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [parsedRecords, setParsedRecords] = useState<Omit<OutboundRecord, 'id' | 'created_at'>[]>([]);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [form, setForm] = useState({
    product_id: '', outbound_date: new Date().toISOString().split('T')[0],
    customer_name: '', quantity: '', unit_price: '', notes: '',
  });

  const fetchAll = async () => {
    const [outRes, prodRes] = await Promise.all([fetch('/api/outbound'), fetch('/api/products?active=true')]);
    if (outRes.ok) setRecords(await outRes.json());
    if (prodRes.ok) setProducts(await prodRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleExcelParsed = (rows: Record<string, string>[]) => {
    setPreviewRows(rows);
    const parsed = rows.map(row => {
      const product = products.find(p =>
        p.code === row['부위코드'] ||
        (p.meat_type_code === row['종류코드'] && p.cut_name === row['부위명'])
      );
      return {
        order_item_id: null,
        product_id: product?.id ?? 0,
        product_name: product?.name ?? row['품목명'] ?? '',
        meat_type_code: product?.meat_type_code ?? row['종류코드'] ?? '',
        cut_name: product?.cut_name ?? row['부위명'] ?? '',
        outbound_date: row['출하일자'] ?? new Date().toISOString().split('T')[0],
        customer_name: row['납품처명'] ?? '',
        quantity: parseFloat(row['출하량(kg)'] ?? '0'),
        unit_price: parseFloat(row['단가'] ?? '0'),
        notes: row['비고'] ?? '',
        is_confirmed: false,
      };
    });
    setParsedRecords(parsed);
  };

  const handleExcelConfirm = async () => {
    const res = await fetch('/api/outbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: parsedRecords }),
    });
    if (res.ok) {
      setShowExcel(false);
      setPreviewRows([]);
      setParsedRecords([]);
      setAlert({ type: 'success', msg: `${parsedRecords.length}건의 출하 데이터가 등록되었습니다. (미리보기 확인 후 확정 필요)` });
      fetchAll();
    }
  };

  const handleConfirm = async (id: number) => {
    await fetch(`/api/outbound/${id}`, { method: 'POST' });
    setAlert({ type: 'success', msg: '출하가 확정되었습니다. 재고에서 차감됩니다.' });
    fetchAll();
  };

  const handleManualSubmit = async () => {
    if (!form.product_id || !form.quantity || !form.customer_name) return;
    const product = products.find(p => p.id === parseInt(form.product_id));
    await fetch('/api/outbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_id: parseInt(form.product_id),
        product_name: product?.name ?? '',
        meat_type_code: product?.meat_type_code ?? '',
        cut_name: product?.cut_name ?? '',
        outbound_date: form.outbound_date,
        customer_name: form.customer_name,
        quantity: parseFloat(form.quantity),
        unit_price: parseFloat(form.unit_price || '0'),
        notes: form.notes,
        is_confirmed: false,
      }),
    });
    setShowAdd(false);
    setForm({ product_id: '', outbound_date: new Date().toISOString().split('T')[0], customer_name: '', quantity: '', unit_price: '', notes: '' });
    fetchAll();
  };

  const totalConfirmed = records.filter(r => r.is_confirmed).reduce((s, r) => s + r.quantity, 0);
  const totalPending = records.filter(r => !r.is_confirmed).reduce((s, r) => s + r.quantity, 0);

  return (
    <AppLayout>
      <Header
        title="출하 관리"
        subtitle="납품처로 출하하고 재고를 차감합니다"
        actions={
          <div className="flex gap-2">
            <button onClick={() => setShowExcel(true)} className="btn-secondary">
              <FileSpreadsheet size={15} />엑셀 드롭
            </button>
            <button onClick={() => setShowAdd(true)} className="btn-primary">
              <Plus size={15} />출하 입력
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {alert && <AlertBanner type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

        {/* 요약 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center"><Truck size={20} className="text-emerald-600" /></div>
            <div><p className="text-xs text-slate-500">확정 출하량</p><p className="text-xl font-bold text-slate-800">{totalConfirmed.toFixed(1)}kg</p></div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center"><Clock size={20} className="text-amber-600" /></div>
            <div><p className="text-xs text-slate-500">확정 대기</p><p className="text-xl font-bold text-slate-800">{totalPending.toFixed(1)}kg</p></div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center"><CheckCircle2 size={20} className="text-blue-600" /></div>
            <div><p className="text-xs text-slate-500">총 출하 건수</p><p className="text-xl font-bold text-slate-800">{records.length}건</p></div>
          </div>
        </div>

        {/* 출하 목록 */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">출하 내역</h2>
            <div className="text-xs text-slate-500">
              ※ 출하(出荷)만 재고 차감 · 공장 내 출고(出庫)는 차감 없음
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>출하일</th><th>납품처</th><th>품목</th>
                  <th className="text-right">출하량</th><th className="text-right">단가</th>
                  <th>상태</th><th>비고</th><th>확정</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-10 text-slate-400">불러오는 중...</td></tr>
                ) : records.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-10 text-slate-400">출하 내역 없음</td></tr>
                ) : (
                  records.map(r => (
                    <tr key={r.id} className={!r.is_confirmed ? 'bg-amber-50/30' : ''}>
                      <td className="text-slate-500 text-xs">{r.outbound_date}</td>
                      <td className="font-medium text-slate-800">{r.customer_name}</td>
                      <td>
                        <div className="text-sm text-slate-800">{r.product_name}</div>
                        <div className="text-xs text-slate-400">{r.cut_name}</div>
                      </td>
                      <td className="text-right font-bold text-slate-800">{r.quantity}kg</td>
                      <td className="text-right text-slate-600">{r.unit_price > 0 ? `${r.unit_price.toLocaleString()}원` : '-'}</td>
                      <td>
                        {r.is_confirmed
                          ? <span className="badge-green"><CheckCircle2 size={11} />확정</span>
                          : <span className="badge-orange"><Clock size={11} />대기</span>}
                      </td>
                      <td className="text-xs text-slate-400">{r.notes || '-'}</td>
                      <td>
                        {!r.is_confirmed && (
                          <button
                            onClick={() => handleConfirm(r.id)}
                            className="btn-primary text-xs py-1 px-2"
                          >
                            확정
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 엑셀 드롭 모달 */}
      <Modal open={showExcel} onClose={() => { setShowExcel(false); setPreviewRows([]); setParsedRecords([]); }} title="출하 리스트 엑셀 등록" size="xl"
        footer={
          <>
            <button onClick={() => { setShowExcel(false); setPreviewRows([]); setParsedRecords([]); }} className="btn-secondary">취소</button>
            <button onClick={handleExcelConfirm} disabled={parsedRecords.length === 0} className="btn-primary disabled:opacity-50">
              {parsedRecords.length}건 등록 (미리보기 확인 후 확정)
            </button>
          </>
        }
      >
        <ExcelDropZone
          onFileParsed={handleExcelParsed}
          parseFile={parseExcelFile}
          templateHeaders={['출하일자', '납품처명', '종류코드', '부위코드', '출하량(kg)', '단가', '비고']}
          templateSample={{ '출하일자': '2026-04-22', '납품처명': '○○초등학교', '종류코드': 'BEEF_COLD', '부위코드': 'BEEF-SIRL', '출하량(kg)': '12', '단가': '75000', '비고': '급식납품' }}
          templateFilename="outbound_template"
          hint="출하 확정 후 재고 자동 차감"
        />
        {previewRows.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-medium text-slate-700 mb-2">미리보기 ({previewRows.length}건)</h3>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>{Object.keys(previewRows[0]).map(k => <th key={k}>{k}</th>)}</tr></thead>
                <tbody>{previewRows.map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* 수기 입력 모달 */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="출하 입력" size="md"
        footer={
          <>
            <button onClick={() => setShowAdd(false)} className="btn-secondary">취소</button>
            <button onClick={handleManualSubmit} className="btn-primary">등록</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">출하일자</label>
              <input type="date" className="input" value={form.outbound_date} onChange={e => setForm(f => ({ ...f, outbound_date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">납품처 *</label>
              <input type="text" className="input" placeholder="납품처명" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">품목 *</label>
            <select className="select" value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))}>
              <option value="">품목 선택</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">출하량 (kg) *</label>
              <input type="number" className="input" placeholder="0.0" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">단가 (원)</label>
              <input type="number" className="input" placeholder="0" value={form.unit_price} onChange={e => setForm(f => ({ ...f, unit_price: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">비고</label>
            <input type="text" className="input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
