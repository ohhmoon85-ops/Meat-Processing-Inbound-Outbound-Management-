'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import { InboundScan, Order } from '@/types';
import { AlertTriangle, CheckCircle2, XCircle, TrendingUp } from 'lucide-react';

interface InspectionRow {
  product_name: string;
  cut_name: string;
  customer_name: string;
  order_qty: number;
  scanned_qty: number;
  diff: number;
  status: 'MATCH' | 'OVER' | 'SHORT';
}

export default function InspectionPage() {
  const [rows, setRows] = useState<InspectionRow[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [scans, setScans] = useState<InboundScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'SHORT' | 'OVER' | 'MATCH'>('ALL');
  const OVER_THRESHOLD = 15;

  useEffect(() => {
    const fetchData = async () => {
      const [ordRes, inRes] = await Promise.all([fetch('/api/orders'), fetch('/api/inbound')]);
      if (ordRes.ok && inRes.ok) {
        const ordData: Order[] = await ordRes.json();
        const inData = await inRes.json();
        setOrders(ordData);
        setScans(inData.scans);

        const inspectionRows: InspectionRow[] = [];
        for (const order of ordData) {
          for (const item of order.items ?? []) {
            const matched = inData.scans.filter((s: InboundScan) => s.order_item_id === item.id);
            const scannedQty = matched.reduce((s: number, sc: InboundScan) => s + sc.quantity, 0);
            const diff = scannedQty - item.quantity;
            let status: 'MATCH' | 'OVER' | 'SHORT';
            if (scannedQty < item.quantity) status = 'SHORT';
            else if (diff > OVER_THRESHOLD) status = 'OVER';
            else status = 'MATCH';

            if (matched.length > 0 || item.status !== '대기') {
              inspectionRows.push({
                product_name: item.product_name,
                cut_name: item.cut_name,
                customer_name: order.customer_name,
                order_qty: item.quantity,
                scanned_qty: scannedQty,
                diff,
                status,
              });
            }
          }
        }
        setRows(inspectionRows);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = filter === 'ALL' ? rows : rows.filter(r => r.status === filter);
  const shortCount = rows.filter(r => r.status === 'SHORT').length;
  const overCount = rows.filter(r => r.status === 'OVER').length;
  const matchCount = rows.filter(r => r.status === 'MATCH').length;

  return (
    <AppLayout>
      <Header title="검수 현황" subtitle="주문량 vs 실제 입고량 자동 대조" />
      <div className="p-4 sm:p-6 space-y-5">

        {/* 검수 요약 카드 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4 border-l-4 border-green-400">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={24} className="text-green-500" />
              <div>
                <p className="text-xs text-slate-500">정상</p>
                <p className="text-2xl font-bold text-green-700">{matchCount}건</p>
              </div>
            </div>
          </div>
          <div className="card p-4 border-l-4 border-red-400">
            <div className="flex items-center gap-3">
              <XCircle size={24} className="text-red-500" />
              <div>
                <p className="text-xs text-slate-500">부족 경보</p>
                <p className="text-2xl font-bold text-red-700">{shortCount}건</p>
              </div>
            </div>
            {shortCount > 0 && <p className="text-xs text-red-600 mt-1">즉시 확인 필요 — 1g이라도 부족 시 경보</p>}
          </div>
          <div className="card p-4 border-l-4 border-orange-400">
            <div className="flex items-center gap-3">
              <TrendingUp size={24} className="text-orange-500" />
              <div>
                <p className="text-xs text-slate-500">과다 경보</p>
                <p className="text-2xl font-bold text-orange-700">{overCount}건</p>
              </div>
            </div>
            {overCount > 0 && <p className="text-xs text-orange-600 mt-1">공급업체 밀어넣기 의심</p>}
          </div>
        </div>

        {/* 필터 */}
        <div className="flex gap-2">
          {(['ALL', 'SHORT', 'OVER', 'MATCH'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'}`}
            >
              {f === 'ALL' ? '전체' : f === 'SHORT' ? '부족' : f === 'OVER' ? '과다' : '정상'}
              {f !== 'ALL' && <span className="ml-1">({f === 'SHORT' ? shortCount : f === 'OVER' ? overCount : matchCount})</span>}
            </button>
          ))}
        </div>

        {/* 검수 테이블 */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>납품처</th><th>품목</th><th className="text-right">주문량</th>
                  <th className="text-right">스캔량</th><th className="text-right">차이</th>
                  <th>검수 결과</th><th>비고</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-400">불러오는 중...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-400">검수 데이터 없음</td></tr>
                ) : (
                  filtered.map((row, i) => (
                    <tr key={i} className={
                      row.status === 'SHORT' ? 'bg-red-50/60' :
                      row.status === 'OVER' ? 'bg-orange-50/60' : ''
                    }>
                      <td className="font-medium text-slate-800">{row.customer_name}</td>
                      <td>
                        <div className="text-sm text-slate-800">{row.product_name}</div>
                        <div className="text-xs text-slate-400">{row.cut_name}</div>
                      </td>
                      <td className="text-right font-medium">{row.order_qty.toFixed(1)}kg</td>
                      <td className="text-right font-medium">
                        {row.scanned_qty > 0 ? `${row.scanned_qty.toFixed(1)}kg` : '-'}
                      </td>
                      <td className={`text-right font-bold ${row.diff < 0 ? 'text-red-600' : row.diff > OVER_THRESHOLD ? 'text-orange-600' : 'text-green-600'}`}>
                        {row.scanned_qty > 0 ? `${row.diff >= 0 ? '+' : ''}${row.diff.toFixed(1)}kg` : '-'}
                      </td>
                      <td>
                        {row.status === 'MATCH' && <span className="badge-green"><CheckCircle2 size={11} />정상</span>}
                        {row.status === 'SHORT' && <span className="badge-red"><XCircle size={11} />부족 경보</span>}
                        {row.status === 'OVER' && <span className="badge-orange"><AlertTriangle size={11} />과다 경보</span>}
                      </td>
                      <td className="text-xs text-slate-500">
                        {row.status === 'SHORT' && `${Math.abs(row.diff).toFixed(1)}kg 부족`}
                        {row.status === 'OVER' && `${row.diff.toFixed(1)}kg 초과 (${Math.floor(row.diff / 15)}박스↑)`}
                        {row.status === 'MATCH' && '정상 범위'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 알림 기준 안내 */}
        <div className="card p-4 bg-slate-50">
          <h3 className="text-xs font-bold text-slate-700 mb-2">검수 알림 기준</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500 mt-1 flex-shrink-0" />
              <span><strong>부족 경보:</strong> 스캔량 &lt; 주문량 (1g이라도 부족 시 즉시 발령)</span>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-orange-500 mt-1 flex-shrink-0" />
              <span><strong>과다 경보:</strong> 스캔량 &gt; 주문량 + 15kg (1박스 기준)</span>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 mt-1 flex-shrink-0" />
              <span><strong>정상 범위:</strong> 주문량 ≤ 스캔량 ≤ 주문량 + 15kg</span>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
