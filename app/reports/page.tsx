'use client';
import { useEffect, useState, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { exportToExcel } from '@/lib/excel-utils';
import { Download, TrendingDown, Package, Truck, AlertTriangle } from 'lucide-react';

interface SummaryRow { date?: string; month?: string; inbound: number; outbound: number; loss: number; }
interface LossRow    { name: string; rate: number; count: number; total: number; }
interface SupplierRow { supplier: string; total: number; short: number; over: number; match: number; }

export default function ReportsPage() {
  const [tab, setTab]       = useState<'summary' | 'loss' | 'supplier'>('summary');
  const [period, setPeriod] = useState<'daily' | 'monthly'>('daily');

  const [summaryData,  setSummaryData]  = useState<SummaryRow[]>([]);
  const [lossData,     setLossData]     = useState<LossRow[]>([]);
  const [supplierData, setSupplierData] = useState<SupplierRow[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);

  const fetchSummary = useCallback(async (p: string) => {
    const res = await fetch(`/api/reports?type=summary&period=${p}`);
    if (res.ok) setSummaryData(await res.json());
    else setError('입출하 집계 데이터 로드 실패');
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      fetchSummary(period),
      fetch('/api/reports?type=loss').then(r => r.ok ? r.json() : []).then(setLossData).catch(() => setError('로스 데이터 로드 실패')),
      fetch('/api/reports?type=supplier').then(r => r.ok ? r.json() : []).then(setSupplierData).catch(() => setError('공급업체 데이터 로드 실패')),
    ]).finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { fetchSummary(period); }, [period, fetchSummary]);

  const xKey = period === 'daily' ? 'date' : 'month';

  const handleExport = () => {
    if (tab === 'summary') {
      exportToExcel(
        summaryData.map(d => ({
          날짜: d.date ?? d.month ?? '',
          '입고량(kg)': d.inbound,
          '출하량(kg)': d.outbound,
          '로스량(kg)': d.loss,
        })),
        `입출하집계_${period === 'daily' ? '일별' : '월별'}`,
        '입출하집계',
      );
    } else if (tab === 'loss') {
      exportToExcel(
        lossData.map(d => ({
          부위: d.name,
          '평균로스율(%)': d.rate.toFixed(1),
          '작업건수(건)': d.count,
          '총로스량(kg)': d.total,
        })),
        '로스율분석',
        '로스율분석',
      );
    } else {
      exportToExcel(
        supplierData.map(d => ({
          공급업체: d.supplier,
          '총납품(건)': d.total,
          '부족(건)': d.short,
          '과다(건)': d.over,
          '정상(건)': d.match,
          '이상률(%)': d.total ? (((d.short + d.over) / d.total) * 100).toFixed(0) : '0',
        })),
        '공급업체이상현황',
        '공급업체',
      );
    }
  };

  return (
    <AppLayout>
      <Header
        title="보고서"
        subtitle="입출하 집계, 로스 분석, 공급업체 이상 현황"
        actions={
          <button onClick={handleExport} className="btn-secondary" disabled={loading}>
            <Download size={15} />엑셀 다운로드
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
        )}

        {/* 탭 */}
        <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
          {([
            { key: 'summary',  label: '입출하 집계',      icon: Package },
            { key: 'loss',     label: '로스율 분석',      icon: TrendingDown },
            { key: 'supplier', label: '공급업체 이상 현황', icon: AlertTriangle },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${tab === key ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-400 text-sm">데이터 로드 중...</div>
        ) : (
          <>
            {/* 입출하 집계 */}
            {tab === 'summary' && (
              <div className="space-y-5">
                <div className="flex gap-2">
                  <button onClick={() => setPeriod('daily')}  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${period === 'daily'   ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>일별</button>
                  <button onClick={() => setPeriod('monthly')} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${period === 'monthly' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>월별</button>
                </div>

                {/* 요약 카드 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: '총 입고량', value: summaryData.reduce((s, d) => s + d.inbound,  0).toFixed(1), unit: 'kg', color: 'text-blue-600',   icon: Package   },
                    { label: '총 출하량', value: summaryData.reduce((s, d) => s + d.outbound, 0).toFixed(1), unit: 'kg', color: 'text-emerald-600', icon: Truck     },
                    { label: '총 로스량', value: summaryData.reduce((s, d) => s + d.loss,     0).toFixed(1), unit: 'kg', color: 'text-amber-600',   icon: TrendingDown },
                  ].map(({ label, value, unit, color, icon: Icon }) => (
                    <div key={label} className="card p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon size={16} className={color} />
                        <p className="text-xs text-slate-500">{label}</p>
                      </div>
                      <p className={`text-2xl font-bold ${color}`}>{value}<span className="text-sm font-normal text-slate-500 ml-1">{unit}</span></p>
                    </div>
                  ))}
                </div>

                <div className="card p-5">
                  <h2 className="text-sm font-bold text-slate-800 mb-4">{period === 'daily' ? '일별' : '월별'} 입출하 현황</h2>
                  {summaryData.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-10">데이터 없음</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={summaryData} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="kg" />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [`${v.toFixed(1)}kg`]} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="inbound"  name="입고" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="outbound" name="출하" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="loss"     name="로스" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            )}

            {/* 로스율 분석 */}
            {tab === 'loss' && (
              <div className="space-y-5">
                <div className="card p-5">
                  <h2 className="text-sm font-bold text-slate-800 mb-4">부위별 평균 로스율</h2>
                  {lossData.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-10">로스 기록 없음</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={Math.max(200, lossData.length * 40)}>
                      <BarChart data={lossData} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 40 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [`${v.toFixed(1)}%`]} />
                        <Bar dataKey="rate" name="로스율" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {lossData.length > 0 && (
                  <div className="card overflow-hidden">
                    <div className="p-4 border-b border-slate-100">
                      <h2 className="text-sm font-bold text-slate-800">부위별 로스 상세</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="data-table">
                        <thead>
                          <tr><th>부위</th><th className="text-right">평균 로스율</th><th className="text-right">작업 건수</th><th className="text-right">총 로스량</th></tr>
                        </thead>
                        <tbody>
                          {lossData.map((d, i) => (
                            <tr key={i}>
                              <td className="font-medium text-slate-800">{d.name}</td>
                              <td className="text-right">
                                <span className={`font-bold ${d.rate > 8 ? 'text-red-600' : d.rate > 6 ? 'text-amber-600' : 'text-slate-800'}`}>{d.rate}%</span>
                              </td>
                              <td className="text-right text-slate-600">{d.count}건</td>
                              <td className="text-right text-slate-600">{d.total}kg</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 공급업체 이상 */}
            {tab === 'supplier' && (
              <div className="space-y-4">
                {supplierData.length === 0 ? (
                  <div className="card p-12 text-center text-slate-400 text-sm">입고 스캔 데이터 없음</div>
                ) : (
                  <>
                    <div className="card overflow-hidden">
                      <div className="p-4 border-b border-slate-100">
                        <h2 className="text-sm font-bold text-slate-800">공급업체별 검수 이상 현황</h2>
                        <p className="text-xs text-slate-400 mt-1">밀어넣기(과다) 및 덜넣기(부족) 패턴 분석</p>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="data-table">
                          <thead>
                            <tr><th>공급업체</th><th className="text-right">총 납품</th><th className="text-right text-red-600">부족</th><th className="text-right text-orange-600">과다</th><th className="text-right text-green-600">정상</th><th className="text-right">이상률</th></tr>
                          </thead>
                          <tbody>
                            {supplierData.map((d, i) => {
                              const abnormalRate = d.total > 0 ? ((d.short + d.over) / d.total * 100) : 0;
                              return (
                                <tr key={i}>
                                  <td className="font-medium text-slate-800">{d.supplier}</td>
                                  <td className="text-right text-slate-600">{d.total}건</td>
                                  <td className="text-right font-bold text-red-600">{d.short}건</td>
                                  <td className="text-right font-bold text-orange-600">{d.over}건</td>
                                  <td className="text-right font-bold text-green-600">{d.match}건</td>
                                  <td className="text-right">
                                    <span className={`font-bold ${abnormalRate > 20 ? 'text-red-600' : abnormalRate > 10 ? 'text-amber-600' : 'text-slate-600'}`}>
                                      {abnormalRate.toFixed(0)}%
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="card p-5">
                      <h2 className="text-sm font-bold text-slate-800 mb-4">공급업체별 이상 건수</h2>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={supplierData} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="supplier" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          <Bar dataKey="short" name="부족" fill="#ef4444" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="over"  name="과다" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="match" name="정상" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
