'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Header from '@/components/layout/Header';
import { Alert, AlertStatus } from '@/types';
import { AlertTriangle, XCircle, Info, CheckCircle2, Clock, X } from 'lucide-react';

const LEVEL_CONFIG: Record<string, { icon: React.ElementType; bg: string; border: string; text: string }> = {
  오류: { icon: XCircle, bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' },
  경고: { icon: AlertTriangle, bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700' },
  정보: { icon: Info, bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700' },
};

const TYPE_LABELS: Record<string, string> = {
  검수부족: '검수 부족', 검수과다: '검수 과다', 재고부족: '재고 부족',
  재고과다: '재고 과다', 미등록바코드: '미등록 바코드', 감시중단: '감시 중단',
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | AlertStatus>('ALL');

  const fetchAlerts = async () => {
    setFetchError(null);
    try {
      const res = await fetch('/api/alerts');
      if (res.ok) setAlerts(await res.json());
      else setFetchError('알림 데이터를 불러오지 못했습니다.');
    } catch {
      setFetchError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAlerts(); }, []);

  const handleStatusChange = async (id: number, status: AlertStatus) => {
    await fetch(`/api/alerts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchAlerts();
  };

  const handleMarkAllRead = async () => {
    const unhandled = alerts.filter(a => a.status === '미처리');
    await Promise.all(unhandled.map(a =>
      fetch(`/api/alerts/${a.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: '확인' }),
      })
    ));
    fetchAlerts();
  };

  const filtered = filter === 'ALL' ? alerts : alerts.filter(a => a.status === filter);
  const unhandledCount = alerts.filter(a => a.status === '미처리').length;
  const errorCount = alerts.filter(a => a.level === '오류').length;
  const warningCount = alerts.filter(a => a.level === '경고').length;

  return (
    <AppLayout>
      <Header
        title="알림 내역"
        subtitle="모든 경보 및 알림을 관리합니다"
        alertCount={unhandledCount}
        onRefresh={fetchAlerts}
        actions={
          unhandledCount > 0 && (
            <button onClick={handleMarkAllRead} className="btn-secondary">
              <CheckCircle2 size={15} />전체 확인
            </button>
          )
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {fetchError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{fetchError}</div>
        )}
        {/* 요약 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-4">
            <p className="text-xs text-slate-500 mb-1">미처리</p>
            <p className="text-2xl font-bold text-slate-800">{unhandledCount}건</p>
          </div>
          <div className="card p-4 border-l-4 border-red-400">
            <p className="text-xs text-slate-500 mb-1">오류 (빨간)</p>
            <p className="text-2xl font-bold text-red-600">{errorCount}건</p>
          </div>
          <div className="card p-4 border-l-4 border-orange-400">
            <p className="text-xs text-slate-500 mb-1">경고 (주황)</p>
            <p className="text-2xl font-bold text-orange-600">{warningCount}건</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500 mb-1">전체</p>
            <p className="text-2xl font-bold text-slate-800">{alerts.length}건</p>
          </div>
        </div>

        {/* 필터 */}
        <div className="flex gap-2">
          {(['ALL', '미처리', '확인', '무시', '처리중'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'}`}
            >
              {f === 'ALL' ? '전체' : f}
              <span className="ml-1">({f === 'ALL' ? alerts.length : alerts.filter(a => a.status === f).length})</span>
            </button>
          ))}
        </div>

        {/* 알림 목록 */}
        <div className="space-y-2">
          {loading ? (
            <div className="card p-8 text-center text-slate-400">불러오는 중...</div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <CheckCircle2 size={40} className="text-green-400 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">알림 없음</p>
            </div>
          ) : (
            filtered.map(alert => {
              const cfg = LEVEL_CONFIG[alert.level] ?? LEVEL_CONFIG['정보'];
              const Icon = cfg.icon;
              return (
                <div key={alert.id} className={`card p-4 border ${cfg.border} ${alert.status !== '미처리' ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-4">
                    <div className={`w-9 h-9 ${cfg.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <Icon size={16} className={cfg.text} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold ${cfg.text}`}>{alert.level}</span>
                        <span className="badge-gray text-xs">{TYPE_LABELS[alert.alert_type] ?? alert.alert_type}</span>
                        {alert.status === '미처리' && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock size={11} />미처리
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-800">{alert.message}</p>
                      <p className="text-xs text-slate-400 mt-1">{new Date(alert.created_at).toLocaleString('ko-KR')}</p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {alert.status === '미처리' && (
                        <>
                          <button onClick={() => handleStatusChange(alert.id, '처리중')} className="btn-secondary text-xs py-1">처리중</button>
                          <button onClick={() => handleStatusChange(alert.id, '확인')} className="btn-primary text-xs py-1">
                            <CheckCircle2 size={12} />확인
                          </button>
                          <button onClick={() => handleStatusChange(alert.id, '무시')} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
                            <X size={14} />
                          </button>
                        </>
                      )}
                      {alert.status !== '미처리' && (
                        <span className={`badge text-xs ${alert.status === '확인' ? 'badge-green' : alert.status === '처리중' ? 'badge-blue' : 'badge-gray'}`}>
                          {alert.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppLayout>
  );
}
