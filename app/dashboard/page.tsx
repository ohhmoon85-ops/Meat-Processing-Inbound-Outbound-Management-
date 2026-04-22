'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import StockCard from '@/components/StockCard';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Package, Bell, ArrowUpRight,
  ArrowDownRight, AlertTriangle, CheckCircle2, Clock, Truck,
} from 'lucide-react';
import { InventoryItem, Alert, InboundScan, OutboundRecord, STORAGE_TYPE_LABELS, StorageType } from '@/types';
import Link from 'next/link';

interface DashboardData {
  kpi: { today_inbound_kg: number; today_outbound_kg: number; today_loss_kg: number; alert_count: number; low_stock_count: number; high_stock_count: number };
  weekly: { date: string; inbound: number; outbound: number; loss: number }[];
  inventory: InventoryItem[];
  recentScans: InboundScan[];
  recentOutbound: OutboundRecord[];
  alerts: Alert[];
}

const PIE_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6'];
const STOCK_TABS: { key: StorageType | 'ALL'; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'BEEF_COLD', label: '한우냉장' },
  { key: 'PORK_COLD', label: '돼지냉장' },
  { key: 'FROZEN', label: '냉동' },
  { key: 'FINISHED', label: '완제품' },
];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<StorageType | 'ALL'>('ALL');

  const fetchData = async () => {
    try {
      const res = await fetch('/api/dashboard');
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredInventory = data?.inventory.filter(
    i => activeTab === 'ALL' || i.storage_type === activeTab
  ) ?? [];

  const pieData = Object.entries(STORAGE_TYPE_LABELS).map(([key, label]) => ({
    name: label,
    value: data?.inventory.filter(i => i.storage_type === key).reduce((s, i) => s + i.quantity, 0) ?? 0,
  })).filter(d => d.value > 0);

  if (loading) {
    return (
      <AppLayout>
        <Header title="대시보드" subtitle="오늘의 현황을 한눈에 확인하세요" />
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  const kpi = data?.kpi;

  return (
    <AppLayout>
      <Header
        title="대시보드"
        subtitle={`${new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })} 현황`}
        alertCount={kpi?.alert_count}
        onRefresh={fetchData}
      />

      <div className="p-4 sm:p-6 space-y-6">
        {/* KPI 카드 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="오늘 입고량"
            value={kpi?.today_inbound_kg.toFixed(1) ?? '0.0'}
            unit="kg"
            icon={<ArrowDownRight size={20} />}
            color="blue"
            trend="+12% 어제 대비"
            positive
          />
          <KPICard
            title="오늘 출하량"
            value={kpi?.today_outbound_kg.toFixed(1) ?? '0.0'}
            unit="kg"
            icon={<Truck size={20} />}
            color="emerald"
            trend="정상 출하"
            positive
          />
          <KPICard
            title="오늘 로스량"
            value={kpi?.today_loss_kg.toFixed(1) ?? '0.0'}
            unit="kg"
            icon={<TrendingDown size={20} />}
            color="amber"
            trend="평균 대비 -2%"
            positive={false}
          />
          <KPICard
            title="미처리 알림"
            value={String(kpi?.alert_count ?? 0)}
            unit="건"
            icon={<Bell size={20} />}
            color={kpi && kpi.alert_count > 0 ? 'red' : 'slate'}
            trend={kpi && kpi.alert_count > 0 ? `재고부족 ${kpi.low_stock_count}건` : '이상 없음'}
            positive={kpi?.alert_count === 0}
          />
        </div>

        {/* 차트 + 사이드패널 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 주간 추이 차트 */}
          <div className="lg:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-800">주간 입출하 추이</h2>
              <span className="text-xs text-slate-400">최근 7일</span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data?.weekly ?? []} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="colorInbound" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorOutbound" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                  formatter={(v: number) => [`${v.toFixed(1)}kg`]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="inbound" name="입고" stroke="#3b82f6" fill="url(#colorInbound)" strokeWidth={2} />
                <Area type="monotone" dataKey="outbound" name="출하" stroke="#10b981" fill="url(#colorOutbound)" strokeWidth={2} />
                <Area type="monotone" dataKey="loss" name="로스" stroke="#f59e0b" fill="url(#colorInbound)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* 재고 비율 도넛 + 알림 */}
          <div className="space-y-4">
            <div className="card p-5">
              <h2 className="text-base font-bold text-slate-800 mb-3">창고별 재고 비율</h2>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v.toFixed(1)}kg`]} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2">
                {pieData.map((d, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-xs text-slate-600">{d.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 미처리 알림 */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-800">미처리 알림</h2>
                <Link href="/alerts" className="text-xs text-blue-600 hover:underline">전체보기</Link>
              </div>
              <div className="space-y-2">
                {(data?.alerts ?? []).length === 0 ? (
                  <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                    <CheckCircle2 size={16} className="text-green-500" />
                    이상 없음
                  </div>
                ) : (
                  (data?.alerts ?? []).slice(0, 3).map(alert => (
                    <div key={alert.id} className={`flex items-start gap-2 p-2 rounded-lg text-xs ${alert.level === '오류' ? 'bg-red-50' : 'bg-orange-50'}`}>
                      <AlertTriangle size={12} className={`mt-0.5 flex-shrink-0 ${alert.level === '오류' ? 'text-red-500' : 'text-orange-500'}`} />
                      <span className={alert.level === '오류' ? 'text-red-700' : 'text-orange-700'}>{alert.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 재고 현황 */}
        <div className="card">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">부위별 재고 현황</h2>
            <div className="flex items-center gap-2">
              {kpi && kpi.low_stock_count > 0 && (
                <span className="badge-red">{kpi.low_stock_count}개 부족</span>
              )}
              {kpi && kpi.high_stock_count > 0 && (
                <span className="badge-blue">{kpi.high_stock_count}개 과다</span>
              )}
              <Link href="/inventory" className="btn-secondary text-xs py-1.5">재고 관리</Link>
            </div>
          </div>

          {/* 창고 탭 */}
          <div className="px-5 pt-4 flex gap-1 border-b border-slate-100">
            {STOCK_TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-t-lg transition-colors -mb-px border border-b-0 ${
                  activeTab === tab.key
                    ? 'bg-white border-slate-200 text-blue-600'
                    : 'bg-slate-50 border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredInventory.map(item => (
                <StockCard key={item.id} item={item} />
              ))}
              {filteredInventory.length === 0 && (
                <p className="col-span-full text-center text-sm text-slate-400 py-8">해당 창고 재고 없음</p>
              )}
            </div>
          </div>
        </div>

        {/* 최근 이벤트 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">최근 입고 스캔</h2>
              <Link href="/inbound" className="text-xs text-blue-600 hover:underline">전체보기</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentScans ?? []).slice(0, 5).map(scan => (
                <div key={scan.id} className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                      <Package size={14} className="text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{scan.product_name || scan.raw_meat_name}</p>
                      <p className="text-xs text-slate-400">{scan.supplier} · {scan.scanned_at}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">{scan.quantity}kg</p>
                    <span className={`text-[10px] ${
                      scan.match_status === 'MATCH' ? 'text-green-600' :
                      scan.match_status === 'OVER' ? 'text-orange-600' :
                      scan.match_status === 'SHORT' ? 'text-red-600' : 'text-slate-400'
                    }`}>
                      {scan.match_status === 'MATCH' ? '정상' : scan.match_status === 'OVER' ? '과다' : scan.match_status === 'SHORT' ? '부족' : scan.match_status}
                    </span>
                  </div>
                </div>
              ))}
              {(data?.recentScans ?? []).length === 0 && (
                <p className="text-center text-sm text-slate-400 py-6">스캔 데이터 없음</p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">최근 출하 내역</h2>
              <Link href="/outbound" className="text-xs text-blue-600 hover:underline">전체보기</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentOutbound ?? []).map(ob => (
                <div key={ob.id} className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                      <Truck size={14} className="text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{ob.customer_name}</p>
                      <p className="text-xs text-slate-400">{ob.product_name} · {ob.outbound_date}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">{ob.quantity}kg</p>
                    <p className="text-xs text-slate-400">{ob.is_confirmed ? '확정' : '대기'}</p>
                  </div>
                </div>
              ))}
              {(data?.recentOutbound ?? []).length === 0 && (
                <p className="text-center text-sm text-slate-400 py-6">출하 내역 없음</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function KPICard({ title, value, unit, icon, color, trend, positive }: {
  title: string; value: string; unit: string; icon: React.ReactNode;
  color: string; trend: string; positive: boolean;
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500',
    red: 'bg-red-500', slate: 'bg-slate-400',
  };
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        <div className={`w-9 h-9 ${colors[color] ?? 'bg-slate-400'} rounded-xl flex items-center justify-center text-white`}>
          {icon}
        </div>
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-3xl font-bold text-slate-900">{value}</span>
        <span className="text-sm text-slate-500">{unit}</span>
      </div>
      <p className={`text-xs font-medium ${positive ? 'text-emerald-600' : 'text-slate-500'}`}>
        {trend}
      </p>
    </div>
  );
}
