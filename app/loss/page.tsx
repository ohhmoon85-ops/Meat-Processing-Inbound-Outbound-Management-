'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import { LossRecord, Product, LossReason } from '@/types';
import { Plus, Edit2, Save, X, Scissors } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const LOSS_REASONS: LossReason[] = ['지방·뼈 제거', '수분 증발', '불량 제거', '기타'];

export default function LossPage() {
  const [records, setRecords] = useState<LossRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [form, setForm] = useState({
    product_id: '', work_date: new Date().toISOString().split('T')[0],
    input_quantity: '', loss_quantity: '', loss_reason: '지방·뼈 제거', notes: '',
  });
  const [editForm, setEditForm] = useState<Partial<LossRecord>>({});

  const fetchAll = async () => {
    const [lossRes, prodRes] = await Promise.all([fetch('/api/loss'), fetch('/api/products?active=true')]);
    if (lossRes.ok) setRecords(await lossRes.json());
    if (prodRes.ok) setProducts(await prodRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleProductChange = (productId: string) => {
    const product = products.find(p => p.id === parseInt(productId));
    setForm(f => ({
      ...f,
      product_id: productId,
      loss_quantity: f.input_quantity && product
        ? (parseFloat(f.input_quantity) * product.default_loss_rate / 100).toFixed(1)
        : f.loss_quantity,
    }));
  };

  const handleInputQtyChange = (qty: string) => {
    const product = products.find(p => p.id === parseInt(form.product_id));
    setForm(f => ({
      ...f,
      input_quantity: qty,
      loss_quantity: product && qty
        ? (parseFloat(qty) * product.default_loss_rate / 100).toFixed(1)
        : f.loss_quantity,
    }));
  };

  const handleSubmit = async () => {
    if (!form.product_id || !form.input_quantity || !form.loss_quantity) return;
    const res = await fetch('/api/loss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowAdd(false);
      setForm({ product_id: '', work_date: new Date().toISOString().split('T')[0], input_quantity: '', loss_quantity: '', loss_reason: '지방·뼈 제거', notes: '' });
      setAlert({ type: 'success', msg: '로스 기록이 등록되었습니다.' });
      fetchAll();
    }
  };

  const handleSaveEdit = async (id: number) => {
    await fetch('/api/loss', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...editForm }),
    });
    setEditingId(null);
    fetchAll();
  };

  // 월별 통계용 데이터
  const monthlyStats = products.slice(0, 5).map(p => ({
    name: p.cut_name,
    실제로스율: records.filter(r => r.product_id === p.id).length > 0
      ? (records.filter(r => r.product_id === p.id).reduce((s, r) => s + r.loss_rate, 0) / records.filter(r => r.product_id === p.id).length)
      : 0,
    기본로스율: p.default_loss_rate,
  })).filter(d => d.실제로스율 > 0 || d.기본로스율 > 0);

  const totalLoss = records.reduce((s, r) => s + r.loss_quantity, 0);
  const avgLossRate = records.length > 0 ? records.reduce((s, r) => s + r.loss_rate, 0) / records.length : 0;

  return (
    <AppLayout>
      <Header
        title="로스 관리"
        subtitle="소분·가공 작업 중 발생하는 중량 감소를 관리합니다"
        actions={
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus size={15} />로스 입력
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {alert && <AlertBanner type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

        {/* 요약 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4">
            <p className="text-xs text-slate-500 mb-1">총 로스량</p>
            <p className="text-2xl font-bold text-slate-800">{totalLoss.toFixed(1)}<span className="text-sm text-slate-500 ml-1">kg</span></p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500 mb-1">평균 로스율</p>
            <p className="text-2xl font-bold text-amber-600">{avgLossRate.toFixed(1)}<span className="text-sm text-slate-500 ml-1">%</span></p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500 mb-1">총 작업 건수</p>
            <p className="text-2xl font-bold text-slate-800">{records.length}<span className="text-sm text-slate-500 ml-1">건</span></p>
          </div>
        </div>

        {/* 로스율 차트 */}
        {monthlyStats.length > 0 && (
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-800 mb-4">부위별 로스율 비교 (실제 vs 기본값)</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyStats} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="실제로스율" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="기본로스율" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* 로스 이력 */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-800">로스 이력</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>작업일</th><th>품목</th><th className="text-right">투입량</th>
                  <th className="text-right">로스량</th><th className="text-right">로스율</th>
                  <th>사유</th><th>비고</th><th>수정</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-10 text-slate-400">불러오는 중...</td></tr>
                ) : records.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-10 text-slate-400">로스 기록 없음</td></tr>
                ) : (
                  records.map(r => (
                    <tr key={r.id}>
                      <td className="text-slate-500 text-xs">{r.work_date}</td>
                      <td>
                        <div className="font-medium text-slate-800">{r.product_name}</div>
                        {r.is_edited && <span className="text-[10px] text-slate-400">수정됨</span>}
                      </td>
                      <td className="text-right">{editingId === r.id ? (
                        <input type="number" className="input w-20 text-right py-1 text-xs" value={editForm.input_quantity ?? r.input_quantity} onChange={e => setEditForm(f => ({ ...f, input_quantity: parseFloat(e.target.value) }))} />
                      ) : `${r.input_quantity}kg`}</td>
                      <td className="text-right text-amber-600 font-medium">{editingId === r.id ? (
                        <input type="number" className="input w-20 text-right py-1 text-xs" value={editForm.loss_quantity ?? r.loss_quantity} onChange={e => setEditForm(f => ({ ...f, loss_quantity: parseFloat(e.target.value) }))} />
                      ) : `${r.loss_quantity}kg`}</td>
                      <td className="text-right font-bold text-amber-600">{r.loss_rate.toFixed(1)}%</td>
                      <td className="text-xs">{r.loss_reason}</td>
                      <td className="text-xs text-slate-400">{r.notes || '-'}</td>
                      <td>
                        {editingId === r.id ? (
                          <div className="flex gap-1">
                            <button onClick={() => handleSaveEdit(r.id)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Save size={13} /></button>
                            <button onClick={() => setEditingId(null)} className="p-1 text-slate-400 hover:bg-slate-50 rounded"><X size={13} /></button>
                          </div>
                        ) : (
                          <button onClick={() => { setEditingId(r.id); setEditForm({ input_quantity: r.input_quantity, loss_quantity: r.loss_quantity }); }} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={13} /></button>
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

      {/* 로스 입력 모달 */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="로스 입력" size="md"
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
              <label className="block text-xs font-medium text-slate-700 mb-1">작업일</label>
              <input type="date" className="input" value={form.work_date} onChange={e => setForm(f => ({ ...f, work_date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">품목 *</label>
              <select className="select" value={form.product_id} onChange={e => handleProductChange(e.target.value)}>
                <option value="">품목 선택</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>

          {form.product_id && (
            <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-700">
              기본 로스율: {products.find(p => p.id === parseInt(form.product_id))?.default_loss_rate ?? 0}%
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">투입량 (kg) *</label>
              <input type="number" className="input" placeholder="0.0" value={form.input_quantity} onChange={e => handleInputQtyChange(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                로스량 (kg) * <span className="text-xs text-slate-400">자동계산 · 수정가능</span>
              </label>
              <input type="number" className="input" placeholder="0.0" value={form.loss_quantity} onChange={e => setForm(f => ({ ...f, loss_quantity: e.target.value }))} />
            </div>
          </div>

          {form.input_quantity && form.loss_quantity && (
            <div className="bg-amber-50 rounded-lg p-3 text-xs text-amber-700">
              실제 로스율: {((parseFloat(form.loss_quantity) / parseFloat(form.input_quantity)) * 100).toFixed(1)}%
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">로스 사유</label>
            <select className="select" value={form.loss_reason} onChange={e => setForm(f => ({ ...f, loss_reason: e.target.value }))}>
              {LOSS_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">비고</label>
            <input type="text" className="input" placeholder="추가 설명" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
