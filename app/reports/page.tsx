'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, LineChart, Line,
} from 'recharts';
import { Download, TrendingDown, Package, Truck, AlertTriangle } from 'lucide-react';

export default function ReportsPage() {
  const [tab, setTab] = useState<'summary' | 'loss' | 'supplier'>('summary');
  const [period, setPeriod] = useState<'daily' | 'monthly'>('daily');

  const dailyData = [
    { date: '04/16', inbound: 120, outbound: 95, loss: 8 },
    { date: '04/17', inbound: 85, outbound: 110, loss: 6 },
    { date: '04/18', inbound: 145, outbound: 88, loss: 9 },
    { date: '04/19', inbound: 0, outbound: 0, loss: 0 },
    { date: '04/20', inbound: 98, outbound: 76, loss: 7 },
    { date: '04/21', inbound: 112, outbound: 103, loss: 8 },
    { date: '04/22', inbound: 43, outbound: 42, loss: 3 },
  ];

  const monthlyData = [
    { month: '1월', inbound: 2840, outbound: 2650, loss: 195 },
    { month: '2월', inbound: 3120, outbound: 2980, loss: 212 },
    { month: '3월', inbound: 3560, outbound: 3410, loss: 238 },
    { month: '4월', inbound: 1850, outbound: 1720, loss: 124 },
  ];

  const lossData = [
    { name: '안심', rate: 8.2, count: 12, total: 18.4 },
    { name: '등심', rate: 6.1, count: 18, total: 28.6 },
    { name: '채끝', rate: 5.3, count: 8, total: 12.8 },
    { name: '양지', rate: 7.4, count: 15, total: 31.2 },
    { name: '삼겹살', rate: 5.0, count: 22, total: 42.5 },
    { name: '목살', rate: 4.2, count: 16, total: 28.8 },
  ];

  const supplierData = [
    { supplier: '고령축산물공판장', total: 15, short: 2, over: 1, match: 12 },
    { supplier: '하나육가공', total: 12, short: 1, over: 3, match: 8 },
    { supplier: '○○축산', total: 8, short: 0, over: 0, match: 8 },
  ];

  const chartData = period === 'daily' ? dailyData : monthlyData;
  const xKey = period === 'daily' ? 'date' : 'month';

  const handleExport = () => {
    alert('엑셀 다운로드 기능은 Supabase 연동 후 사용 가능합니다.');
  };

  return (
    <AppLayout>
      <Header
        title="보고서"
        subtitle="입출하 집계, 로스 분석, 공급업체 이상 현황"
        actions={
          <button onClick={handleExport} className="btn-secondary">
            <Download size={15} />엑셀 다운로드
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {/* 보고서 탭 */}
        <div className="flex gap-1 border-b border-slate-200">
          {([
            { key: 'summary', label: '입출하 집계', icon: Package },
            { key: 'loss', label: '로스율 분석', icon: TrendingDown },
            { key: 'supplier', label: '공급업체 이상 현황', icon: AlertTriangle },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === key ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>

        {/* 입출하 집계 */}
        {tab === 'summary' && (
          <div className="space-y-5">
            <div className="flex gap-2">
              <button onClick={() => setPeriod('daily')} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${period === 'daily' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>일별</button>
              <button onClick={() => setPeriod('monthly')} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${period === 'monthly' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>월별</button>
            </div>

            {/* 요약 카드 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: '총 입고량', value: chartData.reduce((s, d) => s + d.inbound, 0).toFixed(1), unit: 'kg', color: 'text-blue-600', icon: Package },
                { label: '총 출하량', value: chartData.reduce((s, d) => s + d.outbound, 0).toFixed(1), unit: 'kg', color: 'text-emerald-600', icon: Truck },
                { label: '총 로스량', value: chartData.reduce((s, d) => s + d.loss, 0).toFixed(1), unit: 'kg', color: 'text-amber-600', icon: TrendingDown },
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
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="kg" />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [`${v}kg`]} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="inbound" name="입고" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="outbound" name="출하" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="loss" name="로스" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 로스율 분석 */}
        {tab === 'loss' && (
          <div className="space-y-5">
            <div className="card p-5">
              <h2 className="text-sm font-bold text-slate-800 mb-4">부위별 평균 로스율</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={lossData} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [`${v.toFixed(1)}%`]} />
                  <Bar dataKey="rate" name="로스율" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800">부위별 로스 상세</h2>
              </div>
              <table className="data-table">
                <thead>
                  <tr><th>부위</th><th className="text-right">평균 로스율</th><th className="text-right">작업 건수</th><th className="text-right">총 로스량</th></tr>
                </thead>
                <tbody>
                  {lossData.map((d, i) => (
                    <tr key={i}>
                      <td className="font-medium text-slate-800">{d.name}</td>
                      <td className="text-right">
                        <span className={`font-bold ${d.rate > 8 ? 'text-red-600' : d.rate > 6 ? 'text-amber-600' : 'text-slate-800'}`}>
                          {d.rate}%
                        </span>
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

        {/* 공급업체 이상 */}
        {tab === 'supplier' && (
          <div className="space-y-4">
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800">공급업체별 검수 이상 현황</h2>
                <p className="text-xs text-slate-400 mt-1">밀어넣기(과다) 및 덜넣기(부족) 패턴 분석</p>
              </div>
              <table className="data-table">
                <thead>
                  <tr><th>공급업체</th><th className="text-right">총 납품</th><th className="text-right text-red-600">부족</th><th className="text-right text-orange-600">과다</th><th className="text-right text-green-600">정상</th><th className="text-right">이상률</th></tr>
                </thead>
                <tbody>
                  {supplierData.map((d, i) => {
                    const abnormalRate = ((d.short + d.over) / d.total * 100);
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
                  <Bar dataKey="over" name="과다" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="match" name="정상" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
